# FITI demonstration

1. Start the web app (`npm run dev` in `apps/web`).
2. The project name is **FITI warehouse demo**: four rack aisles, a roller and a belt, pick and pack stations, a dock, receiving and dispatch zones, a charger, a forklift, an AMR, an AGV, and a four-wall office with a glass door and a window.
3. Click a rack. The inspector shows the assembly name, metres, and the parametric model code. The highlight covers the rack bounds, not a single beam.
4. Open Architecture Studio, choose Draw wall, and click two floor points. Place opening, then click the new wall to cut a door. First person (the standing-person control) walks through that gap and stops on a solid wall.
5. Open Simulation Lab, run **Reservation planning** or **Bounded CBS**, then press Play. Paths are drawn on the floor. The banner states that the motion is kinematic and not a safety certification.
6. Analytics shows travelled metres taken from that playback. Export CSV writes those rows. Print uses the browser print dialog; it does not generate a PDF file on the server.
