from .model import Decision, emi
import numpy as np
from scipy.special import ndtr
from functools import lru_cache


def shock(z, kind):
    u = ndtr(z)
    return {
        "normal": lambda: z,
        "fixed": lambda: z * 0,
        "uniform": lambda: (2 * u - 1) * np.sqrt(3),
        "triangular": lambda: (
            np.where(u < 0.5, np.sqrt(2 * u) - 1, 1 - np.sqrt(2 - 2 * u)) * np.sqrt(6)
        ),
        "lognormal": lambda: (
            (np.exp(0.35 * z - 0.35**2 / 2) - 1) / np.sqrt(np.expm1(0.35**2))
        ),
        "discrete": lambda: np.where(u < 0.2, -2.0, 0.5),
    }[kind]()


def path(o, d, g, c):
    loan = emi(o.loan, o.rate, o.term)
    year = np.arange(d.months) // 12
    pay = o.income * (1 + o.growth / 100) ** year * (np.arange(d.months) >= o.gap)
    costs = o.expenses() * (1 + o.inflation / 100) ** year
    extra = (np.arange(d.months) % 12 == 11) * o.bonus - (
        np.arange(d.months) < o.term
    ) * loan
    base = pay - costs + extra
    deterministic = base.cumsum() - o.upfront
    income = np.full(d.iterations, o.income, dtype=float)
    spend = np.full(d.iterations, o.expenses(), dtype=float)
    cash = np.full(d.iterations, -o.upfront, dtype=float)
    short = cash + o.reserves < 0
    series = []
    for i in range(d.months):
        y = i // 12
        if i and i % 12 == 0:
            income *= np.maximum(0, 1 + (o.growth + d.spread * g[y]) / 100)
            spend *= np.maximum(0, 1 + (o.inflation + d.spread * c[y]) / 100)
        cash += (income if i >= o.gap else 0) - spend + extra[i]
        short |= cash + o.reserves < 0
        if (i + 1) % 6 == 0 or i + 1 == d.months:
            lo, hi = np.percentile(cash, [10, 90])
            series.append(
                dict(
                    month=i + 1,
                    base=round(float(deterministic[i]), 2),
                    band=[round(lo, 2), round(hi, 2)],
                )
            )
    hist, edges = np.histogram(cash, bins=16)
    recovery = np.flatnonzero(deterministic >= 0)
    out = dict(
        name=o.name,
        income=o.income,
        expense=o.expenses() + loan,
        savings=float(base[0]),
        emi=loan,
        annual=float(sum(base[:12])),
        total=float(deterministic[-1]),
        hourly=o.income / (o.hours * 52 / 12 + o.commute * 22 / 60),
        breakEven=int(recovery[0] + 1) if recovery.size else None,
        foregone=float(sum(o.income * (1 + o.growth / 100) ** year[: o.gap])),
        career=o.career,
        balance=o.balance,
        stability=o.stability,
        commute=o.commute,
        risk=float(short.mean()),
        goal=float((cash >= d.goal).mean()),
        mean=float(cash.mean()),
        sd=float(cash.std()),
        series=series,
        hist=[dict(value=float(v), count=int(n)) for v, n in zip(edges, hist)],
        runway=o.reserves / -base[0] if base[0] < 0 else None,
        margin=float(base[0] / o.income) if o.income else None,
        sensitivity={
            "Take-home +10%": float(sum(pay) * 0.1),
            "Costs +10%": float(-sum(costs) * 0.1),
            "Upfront +10%": -o.upfront * 0.1,
            "Growth +1 point": float(
                sum(
                    o.income
                    * (1 + (o.growth + 1) / 100) ** year
                    * (np.arange(d.months) >= o.gap)
                    - pay
                )
            ),
        },
    )
    out.update(
        {
            f"p{k}": float(v)
            for k, v in zip(
                [10, 25, 50, 75, 90], np.percentile(cash, [10, 25, 50, 75, 90])
            )
        }
    )
    return out, cash


def score(d, rows):
    metrics = [
        (k, [r[k] for r in rows], k in ("expense", "risk", "commute"), w, None)
        for k, w in d.weights.items()
    ]
    metrics.extend((m.label, m.values, m.lower, m.weight, m.limit) for m in d.metrics)
    total = sum(m[3] for m in metrics)
    for i, row in enumerate(rows):
        parts = []
        violations = ["Savings floor"] if row["savings"] < d.minimum else []
        for name, values, lower, w, limit in metrics:
            a, b = min(values), max(values)
            x = values[i]
            if limit is not None and (x > limit if lower else x < limit):
                violations.append(name)
            norm = (x - a) / (b - a) if a != b else 0.5
            if w:
                parts.append(
                    dict(
                        label=name,
                        points=(1 - norm if lower else norm) * 100 * w / total,
                    )
                )
        row.update(
            score=round(sum(p["points"] for p in parts), 3),
            parts=parts,
            violations=violations,
        )
    valid = [r for r in rows if not r["violations"]]
    return [r["name"] for r in valid if r["score"] == max(x["score"] for x in valid)]


@lru_cache(maxsize=16)
def calculate(raw):
    d = Decision.model_validate_json(raw)
    rng = np.random.default_rng(d.seed)
    z, t = rng.normal(size=(2, 10, d.iterations))
    g = shock(z, d.distribution)
    c = shock(z * d.correlation + t * np.sqrt(1 - d.correlation**2), d.distribution)
    rows, paths = zip(*(path(o, d, g, c) for o in d.options))
    for i, r in enumerate(rows):
        r["beats"] = [float((paths[i] > p).mean()) for p in paths]
        r["matchIncome"] = r["expense"] + rows[0]["savings"]
    winners = score(d, rows)
    summary = (
        ("Highest alignment among eligible options: " + ", ".join(winners))
        if winners
        else "No option meets all constraints."
    )
    return dict(rows=rows, winners=winners, summary=summary, version="1.0", seed=d.seed)


def simulate(d):
    return calculate(d.model_dump_json())
