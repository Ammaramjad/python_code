# Limitations

These items are not done. The interface must not be read as claiming them.

- Equipment is procedural geometry with invented “Parametric” model codes. It is not a manufacturer GLB/CAD library, and it is not BIM.
- OBJ files can be chosen in the importer and are rejected with a console warning. GLB/GLTF preview uses a session blob URL and is omitted from saved JSON.
- Door leaves are visual. Walking collision uses the solid wall pieces, so a door opening is passable. There is no swinging animation and no physics engine.
- Box selection projects object origins. It does not use a screen-space bounding rectangle of every mesh.
- Multi-robot planning is grid A* with reservations, plus a node-capped conflict-based search. It is not a certified MAPF solver and it ignores robot shape, dynamics, and people.
- Playback integrates speed along the polyline. It does not integrate the stored acceleration, and it is not a safety controller.
- PPO, DQN, Stable-Baselines3, and CUDA training are not executed. The research action that does run is tabular Q-learning on a fixed 6×6 grid inside the API.
- Frame rate is whatever the browser reports in the Performance tab. This repository does not claim 60 FPS.
- The digital-twin socket echoes JSON between browsers. The payload is marked `ros2: simulated-not-connected`. There is no ROS 2 node.
- `X-RTX-Role` is a header the client sets from a dropdown. It is not authentication. Do not expose port 8000 to the internet.
- Collaboration is a label (“Local session”). There is no shared cursor or CRDT.
- Traditional Chinese covers workspace names, the mode banner, and asset names. Many tool labels stay in English.
- Postgres and Redis in Compose are not used by the running API. The web image is built only when someone runs Docker; that was not part of the automated test.
- Synology DSM, GPU inference, and public HTTPS were not configured or tested on hardware.
