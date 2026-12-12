# RoboTwin-X Enterprise

Browser application for laying out a warehouse or factory, inspecting equipment, and running kinematic robot studies. The 3D equipment is parametric geometry (frames, rollers, masts, shelves), not manufacturer CAD.

## Run the editor

```bash
cd robotwin-x/apps/web
npm install
npm test
npm run dev
```

Open `http://127.0.0.1:5173`. The FITI demonstration layout loads immediately.

Production bundle:

```bash
npm run build
npm run preview
```

## Run the API

```bash
python3 -m pip install -r robotwin-x/apps/api/requirements.txt
cd robotwin-x/apps/api
RTX_DB=/tmp/robotwin.sqlite python3 -m uvicorn main:app --host 127.0.0.1 --port 8000
python3 -m pytest -q test_api.py
```

The editor talks to `http://127.0.0.1:8000` unless `VITE_API_URL` is set. Save, share, telemetry, and tabular Q-learning need this process. The editor still saves projects in the browser when the API is down.

## What is implemented

- Light engineering UI with a dark theme and English / Traditional Chinese chrome
- Workspaces for architecture, warehouse, factory, fleet, simulation, research, telemetry, analytics, assets, and settings
- Drag-and-drop and click-to-place asset library
- Selection outline, hover, transform gizmos, snap, group, align, undo, local versions
- Connected walls, openings, and collision checks for first-person walking
- A*, Dijkstra, reservation planning, and bounded conflict-based search, with measured timings in the experiment table
- CSV download and a print stylesheet for the analytics panel

Read `docs/LIMITATIONS.md` before treating any screen as a certified simulation, a trained neural policy, or a live ROS 2 connection.
