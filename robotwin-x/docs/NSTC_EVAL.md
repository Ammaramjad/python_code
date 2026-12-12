# NSTC evaluation notes

Reproducible pieces in this tree:

- `apps/web/src/sim/planning.test.ts` checks A* against Dijkstra on an open grid, a blocked detour, reservation separation of two head-on agents, and bounded CBS on the same pair.
- The Research workspace button **Run planner comparison** executes those four planners on the current layout and appends expanded-node counts and `performance.now()` durations to the Experiments table. Those numbers are from that click, not from a paper.
- `POST /api/experiments/qlearning` runs 80 episodes of tabular Q-learning on a 6×6 grid with a fixed seed (`random.Random(7)`), four obstacles, and a greedy rollout. The test `test_qlearning_executes` asserts the greedy rollout reaches the goal and records wall time. The response says it is not PPO, DQN, or CUDA.

Not a benchmark of an RTX 4080 SUPER: this process has no CUDA training loop. A later study can replace the tabular endpoint without changing the experiment table’s columns (algorithm, solved, expanded, cost, milliseconds, note).

Compare layouts by duplicating the project (local Save as, or API duplicate) and repeating the planner comparison. Scenario comparison is that pair of experiment rows, not an automated optimizer.
