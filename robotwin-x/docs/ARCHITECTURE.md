# Architecture

`apps/web` is a Vite React TypeScript client. Zustand holds the project, selection, history, and simulation clock. Three.js renders parametric meshes, instanced conveyor rollers, and wall solids with door and window gaps. Planners in `src/sim/planning.ts` are plain TypeScript and are covered by Vitest.

`apps/api` is a FastAPI process. It stores project JSON in SQLite (`RTX_DB`). `deploy/schema.sql` is the PostgreSQL shape for a later NAS install; this process does not apply it. Redis is present in Compose and is unused by the API.

A project file is version 1 JSON: name, objects, walls, camera bookmarks. Robot paths are runtime state and are included when the object is serialized.

The occupancy grid is 40 by 40 cells of 1 m, origin at (-20, -20). Walls mark cells except across low openings. Equipment taller than 0.2 m marks its footprint. Robots do not mark the grid, so they can leave a cell they start in.

High-level conflict-based search stops after 60 nodes in the editor (80 in the unit test). A capped search that stops early is reported as unsolved.
