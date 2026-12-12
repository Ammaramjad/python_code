import os
from pathlib import Path

os.environ["RTX_DB"] = str(Path("/tmp/robotwin-test.sqlite"))
Path(os.environ["RTX_DB"]).unlink(missing_ok=True)

from fastapi.testclient import TestClient  # noqa: E402

from main import app  # noqa: E402

client = TestClient(app)


def test_health_labels_limits() -> None:
    body = client.get("/health").json()
    assert body["ok"] is True
    assert body["ros"] == "simulated"
    assert body["auth"] == "development-header"


def test_permissions_and_roundtrip() -> None:
    denied = client.post("/api/projects", json={"name": "A", "document": {"version": 1}})
    assert denied.status_code == 403
    created = client.post(
        "/api/projects",
        headers={"X-RTX-Role": "editor", "X-RTX-User": "fiti"},
        json={"name": "Dock", "document": {"version": 1, "objects": []}},
    )
    assert created.status_code == 200
    pid = created.json()["id"]
    view = client.get(f"/api/projects/{pid}/view")
    assert view.json()["access"] == "read-only"
    assert view.json()["document"]["version"] == 1
    removed = client.delete(f"/api/projects/{pid}", headers={"X-RTX-Role": "editor"})
    assert removed.status_code == 403
    removed = client.delete(f"/api/projects/{pid}", headers={"X-RTX-Role": "admin"})
    assert removed.status_code == 200


def test_qlearning_executes() -> None:
    body = client.post("/api/experiments/qlearning").json()
    assert body["algorithm"] == "tabular-q-learning"
    assert body["episodes"] == 80
    assert isinstance(body["wall_ms"], float)
    assert body["reached_goal"] is True
