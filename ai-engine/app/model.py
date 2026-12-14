from typing import Annotated, Literal
import os
from pydantic import BaseModel, Field, ConfigDict, model_validator

Amount = Annotated[float, Field(ge=0, le=1e10)]
Rate = Annotated[float, Field(ge=-50, le=100)]
Label = Annotated[str, Field(min_length=1, max_length=120)]
Weight = Annotated[float, Field(ge=0, le=100)]


class Schema(BaseModel):
    model_config = ConfigDict(
        extra="forbid", allow_inf_nan=False, str_strip_whitespace=True
    )


class Option(Schema):
    name: Label
    income: Amount
    rent: Amount = 0
    food: Amount = 0
    transport: Amount = 0
    other: Amount = 0
    utilities: Amount = 0
    health: Amount = 0
    internet: Amount = 0
    travel: Amount = 0
    ctc: Amount = 0
    growth: Rate = 0
    inflation: Rate = 0
    upfront: Amount = 0
    bonus: Amount = 0
    loan: Amount = 0
    rate: Weight = 0
    term: int = Field(default=12, ge=1, le=480)
    gap: int = Field(default=0, ge=0, le=120)
    hours: float = Field(default=40, ge=1, le=168)
    commute: float = Field(default=0, ge=0, le=720)
    career: Weight = 50
    balance: Weight = 50
    stability: Weight = 50
    revenueCost: Amount = 0
    reserves: Amount = 0

    def expenses(self):
        return sum(
            getattr(self, k)
            for k in (
                "rent",
                "food",
                "transport",
                "other",
                "utilities",
                "health",
                "internet",
                "travel",
                "revenueCost",
            )
        )


class Metric(Schema):
    label: Label
    values: list[float] = Field(min_length=2, max_length=5)
    lower: bool = False
    weight: Weight
    limit: float | None = None


class Decision(Schema):
    title: Label
    category: Label = "Career"
    options: list[Option] = Field(min_length=2, max_length=5)
    months: int = Field(default=60, ge=1, le=120)
    iterations: Literal[1000, 5000, 10000] = 1000
    seed: int = Field(default=42, ge=0, le=2**32 - 1)
    spread: float = Field(default=3, ge=0, le=15)
    correlation: float = Field(default=0.5, ge=-1, le=1)
    distribution: Literal[
        "fixed", "normal", "uniform", "triangular", "lognormal", "discrete"
    ] = "normal"
    goal: Amount = 500000
    minimum: float = 0
    weights: dict[
        Literal[
            "savings",
            "income",
            "expense",
            "career",
            "balance",
            "stability",
            "commute",
            "risk",
            "total",
        ],
        Weight,
    ] = Field(default_factory=lambda: dict(savings=60, career=20, balance=20))
    metrics: list[Metric] = Field(default_factory=list, max_length=12)
    deadline: str = Field(default="", max_length=10)
    notes: str = Field(default="", max_length=1200)

    @model_validator(mode="after")
    def check(self):
        n = len(self.options)
        if len({o.name.lower() for o in self.options}) != n or any(
            len(m.values) != n for m in self.metrics
        ):
            raise ValueError("Use distinct names and supply all ratings")
        if not sum(self.weights.values()) + sum(m.weight for m in self.metrics):
            raise ValueError("Choose a priority")
        if self.iterations > int(os.getenv("MAX_ITERATIONS", "10000")):
            raise ValueError("Iteration limit")
        return self


class Finance(Schema):
    principal: Amount
    monthly: Amount = 0
    rate: Weight
    inflation: Rate = 0
    months: int = Field(ge=1, le=480)


def emi(p, rate, n):
    import math

    r = rate / 1200
    return p * r / -math.expm1(-n * math.log1p(r)) if r else p / n


def finance(f):
    balance = f.principal
    payment = emi(balance, f.rate, f.months)
    future = balance
    schedule = []
    for m in range(1, f.months + 1):
        interest = balance * f.rate / 1200
        balance = max(0, balance + interest - payment)
        future = future * (1 + f.rate / 1200) + f.monthly
        schedule.append(
            dict(
                month=m,
                interest=round(interest, 2),
                principal=round(payment - interest, 2),
                balance=round(balance, 2),
                future=round(future, 2),
            )
        )
    return dict(
        emi=payment,
        interest=payment * f.months - f.principal,
        future=future,
        present=f.principal / (1 + f.rate / 1200) ** f.months,
        real=future / (1 + f.inflation / 100) ** (f.months / 12),
        schedule=schedule,
    )
