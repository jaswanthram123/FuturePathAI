import pytest
from app.main import *
from app.model import emi
from app.simulation import calculate
from fastapi.testclient import TestClient


def example(**kw):
    return Decision(
        title="Compare",
        options=[
            dict(
                name="Hyderabad",
                income=30000,
                rent=7000,
                food=5000,
                transport=2000,
                other=4000,
            ),
            dict(
                name="Bangalore",
                income=43000,
                rent=13000,
                food=6000,
                transport=3000,
                other=5000,
            ),
        ],
        **kw,
    )


def test_baseline():
    a, b = simulate(example(distribution="fixed"))["rows"]
    assert (a["expense"], a["savings"], a["total"]) == (18000, 12000, 720000)
    assert (b["expense"], b["savings"], b["total"]) == (27000, 16000, 960000)
    assert b["matchIncome"] == 39000 and b["beats"][0] == 1
    assert a["sensitivity"]["Costs +10%"] == -108000


def test_money():
    assert emi(12000, 0, 12) == 1000
    assert emi(100000, 12, 12) == pytest.approx(8884.88, abs=0.01)
    f = finance(Finance(principal=100, rate=12, months=12, inflation=10))
    assert f["future"] == pytest.approx(100 * 1.01**12)
    assert f["real"] == pytest.approx(f["future"] / 1.1)
    assert f["schedule"][-1]["balance"] == 0


@pytest.mark.parametrize(
    "kind", ["fixed", "normal", "uniform", "triangular", "lognormal", "discrete"]
)
def test_repeat(kind):
    d = example(distribution=kind)
    a = simulate(d)
    calculate.cache_clear()
    assert a == simulate(d)
    assert a["winners"] == ["Bangalore"]
    assert a["rows"][0]["p10"] <= a["rows"][0]["p90"]


def test_constraints():
    assert not simulate(example(minimum=20000))["winners"]
    with pytest.raises(ValueError):
        example(months=121)
    with pytest.raises(ValueError):
        example(weights={})
    d = example()
    d.options[0].upfront = 25000
    assert simulate(d)["rows"][0]["breakEven"] == 3


def test_parser(monkeypatch):
    monkeypatch.setenv("OLLAMA_MODEL", "offline")
    import httpx

    def offline(*a, **kw):
        raise httpx.ConnectError("offline")

    monkeypatch.setattr(httpx, "post", offline)
    r = parse(
        Query(
            text="4 LPA Hyderabad and 6 lakh Bangalore. Hyderabad rent is 7,000. five years",
            consent=True,
        )
    )
    assert (
        r["months"] == 60
        and r["amounts"] == [400000, 600000]
        and r["options"][0]["rent"] == 7000
    )
    assert r["provider"] == "Rules only"


def test_auth_pdf(monkeypatch):
    monkeypatch.setenv("ENGINE_KEY", "a" * 32)
    client = TestClient(app)
    assert client.post("/simulate", json={}).status_code == 403
    assert pdf(example()).startswith(b"%PDF")
