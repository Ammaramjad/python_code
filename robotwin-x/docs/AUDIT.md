# Codebase audit

The repository `python_code` already contained FITI LINE tile quoting (`fiti-line-tile`), a Taobus map preview, speech-emotion notebooks, and a paper-rebuttal experiment trail. None of those trees render a warehouse, run a path planner, or store a facility project.

This application was added under `robotwin-x/` so those unrelated histories stay intact.

## Gap against the product brief

| Area | Before this change | After this change |
| --- | --- | --- |
| 3D editor | Absent | React Three Fiber viewport, selection, gizmos, cameras, save/load |
| Architecture | Absent | Wall chain, openings, slabs, first-person collision against wall solids |
| Assets | Absent | Parametric equipment library. No licensed GLB catalogue is bundled |
| Robot motion | Absent | Grid planners and kinematic playback |
| Learning | Unrelated notebooks | Tabular Q-learning endpoint that actually runs. No PPO/DQN/CUDA run |
| Twin / ROS | Absent | WebSocket relay labelled simulated. No ROS 2 graph |
| Accounts | Absent | Development role header. Not an identity provider |
| Deployment | Absent | Compose file binds data services to localhost. Not deployed to a NAS |
