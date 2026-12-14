from io import BytesIO
from datetime import date
from reportlab.pdfgen.canvas import Canvas
from .simulation import simulate


def pdf(d):
    out = BytesIO()
    c = Canvas(out, pagesize=(595, 842))
    result = simulate(d)

    def line(x, y, text, size=11):
        c.setFillColorRGB(0.08, 0.27, 0.22)
        c.setFont("Helvetica", size)
        c.drawString(
            x, y, str(text).replace("₹", "INR ")[: int((550 - x) / size * 1.65)]
        )

    for i, r in enumerate(result["rows"]):
        o = d.options[i]
        line(
            42,
            790,
            "FuturePath AI    /    DECISION REPORT                                   "
            + str(date.today()),
            13,
        )
        line(42, 744, d.title, 18)
        line(42, 712, result["summary"])
        line(
            42,
            678,
            r["name"] + "   /   " + str(round(r["score"], 1)) + " alignment points",
            16,
        )
        line(
            42,
            650,
            f"INR monthly pay {o.income:,.0f}    Costs {r['expense']:,.0f}    Initial savings {r['savings']:,.0f}",
        )
        line(
            42,
            627,
            f"Growth {o.growth}%    Inflation {o.inflation}%    Upfront INR {o.upfront:,.0f}    Gap {o.gap} months",
        )
        line(
            42,
            602,
            f"Month {d.months} cumulative savings, INR  /  Baseline {r['total']:,.0f}",
        )
        values = [r[k] for k in ["p10", "p50", "p90"]]
        lo, hi = min(0, *values), max(0, *values)
        for j, v in enumerate(values):
            y = 550 - j * 38
            line(42, y, ["P10", "Median", "P90"][j])
            scale = 300 / max(1, hi - lo)
            c.setFillColorRGB(0.17, 0.5, 0.39)
            c.rect(120 - lo * scale, y - 3, v * scale, 16, fill=1, stroke=0)
            line(430, y, f"{v:,.0f}")
        line(
            42,
            420,
            f"Cash shortfall {r['risk']:.1%}    Goal INR {d.goal:,.0f} reached {r['goal']:.1%}",
        )
        line(42, 395, "Constraints missed: " + (", ".join(r["violations"]) or "None"))
        line(42, 348, "Method and sources", 14)
        line(
            42,
            321,
            f"{d.iterations} seeded paths ({d.seed}), {d.distribution} growth shocks, spread {d.spread} points.",
        )
        line(
            42,
            300,
            "Inputs from editable form or illustrative template. No verified market quotes.",
        )
        line(
            42,
            279,
            "Scores use weighted relative ranges. Probabilities depend on assumptions.",
        )
        line(
            42,
            258,
            "Estimates only. Returns and future income are uncertain. Taxes excluded.",
        )
        line(42, 207, "Before deciding", 14)
        for j, t in enumerate(
            [
                "Verify take-home pay and expenses.",
                "Confirm one-time costs, debt and deadlines.",
                "Compare a lower growth scenario and revisit your priorities.",
            ]
        ):
            line(42, 180 - j * 22, "[  ]  " + t)
        line(
            42,
            54,
            "FuturePath AI    /    Private                        Option "
            + str(i + 1)
            + " of "
            + str(len(result["rows"])),
        )
        c.showPage()
    c.save()
    return out.getvalue()
