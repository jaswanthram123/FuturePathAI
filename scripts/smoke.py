"""Local acceptance checks. Never run against a shared production database."""

import httpx
import uuid

api = httpx.Client(
    base_url="http://127.0.0.1:8080/api/v1/", timeout=30, trust_env=False
)
assert api.get("profile").status_code == 200
assert api.get("admin/metrics").status_code == 403
assert (
    api.get("profile", headers={"Origin": "https://example.invalid"}).status_code == 403
)
assert api.post("shares", json={"consent": False}).status_code == 400
assert api.post("shared", json={"token": "invalid"}).status_code == 404
assert api.post("decisions", json={"x": "a" * 263000}).status_code == 413
assert api.post("simulate", json={"options": []}).status_code == 422
assert (
    httpx.post("http://127.0.0.1:8000/simulate", json={}, trust_env=False).status_code
    == 403
)
assert api.get("decisions/" + str(uuid.uuid4())).status_code == 404
data = {"name": "test fixture", "owner": str(uuid.uuid4())}
key = api.post("goals", json=data).raise_for_status().json()["id"]
try:
    assert api.get("goals/" + key).json() == data
    assert api.get("decisions/" + key).status_code == 404
    assert (
        api.patch("goals/" + key, json={"name": "updated"}).json()["name"] == "updated"
    )
finally:
    api.delete("goals/" + key).raise_for_status()
assert api.get("goals/" + key).status_code == 404
assert api.post(
    "ai/parse-decision", json={"text": "4 LPA Hyderabad vs 6 LPA Bangalore"}
).json()["amounts"] == [400000, 600000]
assert (
    api.post("finance", json={"principal": 12000, "rate": 0, "months": 12}).json()[
        "emi"
    ]
    == 1000
)
print("Local security, persistence, validation, parsing and finance checks passed")
