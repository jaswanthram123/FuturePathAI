import os, re, httpx, time
from typing import Literal
from .model import Schema, Field, Decision
from .simulation import simulate

cities = "Hyderabad Bangalore Chennai Mumbai Pune Delhi Noida Gurugram Kolkata Ahmedabad Guntur Visakhapatnam Vijayawada".split()


class Query(Schema):
    text: str = Field(min_length=1, max_length=1800)
    decision: Decision | None = None
    consent: bool = False


class Intent(Schema):
    category: Literal[
        "Career", "Education", "Financial", "Relocation", "Business", "Custom"
    ]


class DeterministicFallbackProvider:
    def classify(self, s):
        for label, pattern in [
            ("Education", "degree|stud|tuition|college"),
            ("Business", "startup|business|revenue"),
            ("Career", "job|lpa|salary|offer"),
            ("Financial", "loan|buy|lease|emi"),
            ("Relocation", "move|rent|relocat"),
        ]:
            if re.search(pattern, s, re.I):
                return label
        return "Custom"


class OllamaProvider:
    def classify(self, s):
        for retry in range(2):
            try:
                r = httpx.post(
                    "http://127.0.0.1:11434/api/generate",
                    timeout=4,
                    json=dict(
                        model=os.environ["OLLAMA_MODEL"],
                        stream=False,
                        format=Intent.model_json_schema(),
                        prompt="Classify only the decision topic. Return JSON. Text: "
                        + s,
                        options={"num_predict": 60},
                    ),
                )
                return Intent.model_validate_json(
                    r.raise_for_status().json()["response"][:500]
                ).category
            except (httpx.HTTPError, ValueError, KeyError, TypeError):
                if retry == 0:
                    time.sleep(0.2)
        return None


def parse(q):
    s = q.text.replace(",", "").replace("Bengaluru", "Bangalore")
    llm = (
        OllamaProvider().classify(s)
        if q.consent and os.getenv("OLLAMA_MODEL")
        else None
    )
    amounts = [
        round(float(v) * (1e7 if unit.lower().startswith("cr") else 1e5))
        for v, unit in re.findall(r"(\d+(?:\.\d+)?)\s*(lpa|lakhs?|crores?)\b", s, re.I)
    ]
    names = list(
        dict.fromkeys(x.title() for x in re.findall("|".join(cities), s, re.I))
    )
    options = []
    for i, name in enumerate(names[:5]):
        rent = re.search(name + r"\s+rent[^\d.]{0,28}(\d+)", s, re.I)
        options.append(
            dict(
                name=name,
                ctc=amounts[i] if i < len(amounts) else None,
                rent=int(rent[1]) if rent else None,
            )
        )
    years = re.search(r"(\d+|five|three|one|ten)\s+years?", s, re.I)
    n = years[1].lower() if years else ""
    months = 12 * (
        int(n)
        if n.isdigit()
        else {"one": 1, "three": 3, "five": 5, "ten": 10}.get(n, 0)
    )
    return dict(
        category=llm or DeterministicFallbackProvider().classify(s),
        provider="Local Ollama topic + rules" if llm else "Rules only",
        options=options,
        amounts=amounts,
        months=months if 0 < months <= 120 else None,
        questions=[
            "Confirm the alternatives and monthly take-home after deductions.",
            "Enter actual housing, food, travel and other costs.",
            "Which priorities and minimum savings matter?",
        ],
    )


def explain(q):
    if not q.decision:
        return {
            "message": "Start with two alternatives, monthly take-home and expenses. Compare the amount left over, then check commute, stability and your minimum savings."
        }
    d = q.decision
    result = simulate(d)
    lines = [result["summary"]]
    for r in result["rows"]:
        if "risk" in q.text.lower():
            line = (
                f"Shortfall in {r['risk']:.1%} of modeled paths with supplied reserves."
            )
        elif "match" in q.text.lower() or "salary" in q.text.lower():
            line = f"Active monthly pay needed to match the first option’s month-one savings: INR {r['matchIncome']:,.0f}."
        elif "check" in q.text.lower():
            line = "Verify net pay, moving costs, loan terms and growth assumptions."
        else:
            line = f"Month one INR {r['savings']:,.0f} saved. Alignment {r['score']:.1f}/100. Largest contribution: {max(r['parts'], key=lambda p: p['points'])['label']}."
        lines.append(r["name"] + " • " + line)
    return {
        "message": "\n".join(lines)
        + "\nConditional estimates only. Change assumptions to test the ranking."
    }
