"""RoboTwin-X development API.

Persistence is SQLite. deploy/schema.sql is the PostgreSQL shape for a NAS
deployment and is not applied by this process. Role headers are a development
stand-in, not authentication. Do not publish this port.
"""

from __future__ import annotations

import json
import os
import sqlite3
import time
import uuid
from pathlib import Path

from fastapi import FastAPI, Header, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

DB_PATH = Path(os.environ.get("RTX_DB", "/tmp/robotwin.sqlite"))

app = FastAPI(title="RoboTwin-X API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def conn() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    c = sqlite3.connect(DB_PATH)
    c.row_factory = sqlite3.Row
    c.execute(
        """CREATE TABLE IF NOT EXISTS projects (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            owner TEXT NOT NULL,
            document TEXT NOT NULL,
            updated_at REAL NOT NULL
        )"""
    )
    c.execute(
        """CREATE TABLE IF NOT EXISTS versions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            project_id TEXT NOT NULL,
            document TEXT NOT NULL,
            created_at REAL NOT NULL
        )"""
    )
    c.commit()
    return c


class ProjectIn(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    document: dict


def require_writer(role: str | None) -> str:
    if role not in {"editor", "admin"}:
        raise HTTPException(403, "editor or admin role header required")
    return role


@app.get("/health")
def health() -> dict:
    return {"ok": True, "persistence": "sqlite", "ros": "simulated", "auth": "development-header"}


@app.get("/api/projects")
def list_projects() -> list[dict]:
    with conn() as c:
        rows = c.execute("SELECT id, name, owner, updated_at FROM projects ORDER BY updated_at DESC").fetchall()
    return [dict(r) for r in rows]


@app.post("/api/projects")
def create_project(
    body: ProjectIn,
    x_rtx_role: str | None = Header(default=None),
    x_rtx_user: str | None = Header(default="anonymous"),
) -> dict:
    require_writer(x_rtx_role)
    pid = uuid.uuid4().hex[:12]
    now = time.time()
    raw = json.dumps(body.document)
    with conn() as c:
        c.execute(
            "INSERT INTO projects (id, name, owner, document, updated_at) VALUES (?, ?, ?, ?, ?)",
            (pid, body.name, x_rtx_user, raw, now),
        )
        c.execute("INSERT INTO versions (project_id, document, created_at) VALUES (?, ?, ?)", (pid, raw, now))
    return {"id": pid}


@app.get("/api/projects/{pid}")
def get_project(pid: str) -> dict:
    with conn() as c:
        row = c.execute("SELECT id, name, owner, document, updated_at FROM projects WHERE id = ?", (pid,)).fetchone()
    if not row:
        raise HTTPException(404, "not found")
    data = dict(row)
    data["document"] = json.loads(data["document"])
    return data


@app.get("/api/projects/{pid}/view")
def view_project(pid: str) -> dict:
    data = get_project(pid)
    data["access"] = "read-only"
    return data


@app.put("/api/projects/{pid}")
def update_project(
    pid: str,
    body: ProjectIn,
    x_rtx_role: str | None = Header(default=None),
    x_rtx_user: str | None = Header(default="anonymous"),
) -> dict:
    require_writer(x_rtx_role)
    raw = json.dumps(body.document)
    now = time.time()
    with conn() as c:
        cur = c.execute(
            "UPDATE projects SET name = ?, document = ?, updated_at = ?, owner = ? WHERE id = ?",
            (body.name, raw, now, x_rtx_user, pid),
        )
        if cur.rowcount == 0:
            raise HTTPException(404, "not found")
        c.execute("INSERT INTO versions (project_id, document, created_at) VALUES (?, ?, ?)", (pid, raw, now))
    return {"id": pid, "updated": True}


@app.post("/api/projects/{pid}/duplicate")
def duplicate_project(pid: str, x_rtx_role: str | None = Header(default=None), x_rtx_user: str | None = Header(default="anonymous")) -> dict:
    require_writer(x_rtx_role)
    src = get_project(pid)
    return create_project(ProjectIn(name=src["name"] + " copy", document=src["document"]), x_rtx_role, x_rtx_user)


@app.delete("/api/projects/{pid}")
def delete_project(pid: str, x_rtx_role: str | None = Header(default=None)) -> dict:
    if x_rtx_role != "admin":
        raise HTTPException(403, "admin role header required")
    with conn() as c:
        cur = c.execute("DELETE FROM projects WHERE id = ?", (pid,))
        if cur.rowcount == 0:
            raise HTTPException(404, "not found")
    return {"deleted": pid}


class _SocketHub:
    def __init__(self) -> None:
        self.clients: set[WebSocket] = set()

    async def broadcast(self, sender: WebSocket, message: str) -> None:
        dead: list[WebSocket] = []
        for client in self.clients:
            if client is sender:
                continue
            try:
                await client.send_text(message)
            except Exception:
                dead.append(client)
        for client in dead:
            self.clients.discard(client)


hub = _SocketHub()


@app.websocket("/ws/telemetry")
async def telemetry(ws: WebSocket) -> None:
    await ws.accept()
    hub.clients.add(ws)
    try:
        while True:
            raw = await ws.receive_text()
            payload = json.loads(raw)
            payload["relay"] = "development-api"
            payload["ros2"] = "simulated-not-connected"
            await hub.broadcast(ws, json.dumps(payload))
            await ws.send_text(json.dumps({"type": "ack", "ros2": "simulated-not-connected"}))
    except WebSocketDisconnect:
        hub.clients.discard(ws)
    except Exception:
        hub.clients.discard(ws)
        await ws.close()


def q_learning(episodes: int = 80) -> dict:
    """Tabular Q-learning on a 6x6 grid with obstacles. Not a neural network policy."""
    w = h = 6
    obstacles = {(2, 1), (2, 2), (2, 3), (3, 3)}
    start, goal = (0, 0), (5, 5)
    actions = [(1, 0), (-1, 0), (0, 1), (0, -1)]
    q: dict[tuple[int, int, int], float] = {}
    alpha, gamma, eps = 0.4, 0.95, 0.2
    returns: list[float] = []
    rng = random_mod()
    for ep in range(episodes):
        s = start
        total = 0.0
        for _ in range(40):
            if rng.random() < eps:
                a = rng.randrange(4)
            else:
                a = max(range(4), key=lambda i: q.get((s[0], s[1], i), 0.0))
            dx, dy = actions[a]
            nx, ny = s[0] + dx, s[1] + dy
            if not (0 <= nx < w and 0 <= ny < h) or (nx, ny) in obstacles:
                nx, ny = s
                reward = -1.0
            elif (nx, ny) == goal:
                reward = 10.0
            else:
                reward = -0.1
            ns = (nx, ny)
            nxt = max(q.get((nx, ny, i), 0.0) for i in range(4))
            key = (s[0], s[1], a)
            q[key] = q.get(key, 0.0) + alpha * (reward + gamma * nxt - q.get(key, 0.0))
            total += reward
            s = ns
            if s == goal:
                break
        returns.append(round(total, 3))
    # Greedy rollout
    s = start
    path = [s]
    for _ in range(20):
        a = max(range(4), key=lambda i: q.get((s[0], s[1], i), 0.0))
        dx, dy = actions[a]
        s = (max(0, min(w - 1, s[0] + dx)), max(0, min(h - 1, s[1] + dy)))
        if s in obstacles:
            break
        path.append(s)
        if s == goal:
            break
    return {
        "algorithm": "tabular-q-learning",
        "episodes": episodes,
        "reached_goal": path[-1] == goal,
        "greedy_path": path,
        "mean_return_last_20": round(sum(returns[-20:]) / min(20, len(returns)), 3),
        "returns_head": returns[:5],
        "returns_tail": returns[-5:],
        "note": "Executed tabular Q-learning in this process. Not PPO, DQN, or a CUDA training run.",
    }


def random_mod():
    import random

    return random.Random(7)


@app.post("/api/experiments/qlearning")
def run_qlearning() -> dict:
    started = time.perf_counter()
    result = q_learning()
    result["wall_ms"] = round((time.perf_counter() - started) * 1000, 3)
    return result
