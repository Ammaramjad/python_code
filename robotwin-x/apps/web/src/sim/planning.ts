export type Cell = { x: number; y: number };

export type Grid = {
  w: number;
  h: number;
  blocked: boolean[];
};

const key = (x: number, y: number) => `${x},${y}`;
const tk = (x: number, y: number, t: number) => `${x},${y},${t}`;

function idx(g: Grid, x: number, y: number) {
  return y * g.w + x;
}

export function inBounds(g: Grid, x: number, y: number) {
  return x >= 0 && y >= 0 && x < g.w && y < g.h;
}

function heuristic(a: Cell, b: Cell) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

const DIRS = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
  { x: 0, y: 0 },
];

export type PlanStats = { expanded: number; cost: number; path: Cell[] | null };

/** 4-connected A* with an optional wait action when `allowWait` is set. */
export function astar(
  g: Grid,
  start: Cell,
  goal: Cell,
  opts?: { allowWait?: boolean; blockedAt?: Set<string>; maxT?: number },
): PlanStats {
  const allowWait = opts?.allowWait ?? false;
  const maxT = opts?.maxT ?? Math.max(g.w * g.h, 4);
  const blockedAt = opts?.blockedAt;
  if (!inBounds(g, start.x, start.y) || !inBounds(g, goal.x, goal.y)) return { expanded: 0, cost: Infinity, path: null };
  if (g.blocked[idx(g, start.x, start.y)] || g.blocked[idx(g, goal.x, goal.y)]) return { expanded: 0, cost: Infinity, path: null };

  type Node = Cell & { t: number; f: number; gcost: number };
  const open: Node[] = [{ ...start, t: 0, gcost: 0, f: heuristic(start, goal) }];
  const came = new Map<string, string>();
  const best = new Map<string, number>();
  best.set(allowWait ? tk(start.x, start.y, 0) : key(start.x, start.y), 0);
  let expanded = 0;
  const seen = new Set<string>();

  while (open.length) {
    open.sort((a, b) => a.f - b.f);
    const cur = open.shift()!;
    const ck = allowWait ? tk(cur.x, cur.y, cur.t) : key(cur.x, cur.y);
    if (seen.has(ck)) continue;
    seen.add(ck);
    expanded++;
    if (cur.x === goal.x && cur.y === goal.y) {
      return { expanded, cost: cur.gcost, path: reconstruct(came, ck, cur) };
    }
    if (cur.t >= maxT) continue;
    for (const d of DIRS) {
      if (!allowWait && d.x === 0 && d.y === 0) continue;
      const nx = cur.x + d.x;
      const ny = cur.y + d.y;
      const nt = cur.t + 1;
      if (!inBounds(g, nx, ny) || g.blocked[idx(g, nx, ny)]) continue;
      if (blockedAt?.has(tk(nx, ny, nt))) continue;
      // Vertex constraint also blocks staying when another agent enters.
      const nk = allowWait ? tk(nx, ny, nt) : key(nx, ny);
      const gcost = cur.gcost + (d.x === 0 && d.y === 0 ? 1 : 1);
      const prevBest = best.get(nk);
      if (prevBest !== undefined && prevBest <= gcost) continue;
      best.set(nk, gcost);
      came.set(nk, ck);
      open.push({ x: nx, y: ny, t: nt, gcost, f: gcost + heuristic({ x: nx, y: ny }, goal) });
    }
  }
  return { expanded, cost: Infinity, path: null };

  function reconstruct(cameFrom: Map<string, string>, endKey: string, end: Cell): Cell[] {
    const out: Cell[] = [];
    let k: string | undefined = endKey;
    const parse = (s: string): Cell => {
      const p = s.split(",");
      return { x: Number(p[0]), y: Number(p[1]) };
    };
    out.push({ x: end.x, y: end.y });
    const guard = new Set<string>();
    while (k && cameFrom.has(k)) {
      if (guard.has(k)) break;
      guard.add(k);
      k = cameFrom.get(k);
      if (!k) break;
      out.push(parse(k));
    }
    out.reverse();
    return out;
  }
}

export function dijkstra(g: Grid, start: Cell, goal: Cell): PlanStats {
  if (!inBounds(g, start.x, start.y) || !inBounds(g, goal.x, goal.y)) return { expanded: 0, cost: Infinity, path: null };
  const dist = new Map<string, number>();
  const came = new Map<string, string>();
  const open: Cell[] = [start];
  dist.set(key(start.x, start.y), 0);
  let expanded = 0;
  const done = new Set<string>();
  while (open.length) {
    open.sort((a, b) => (dist.get(key(a.x, a.y)) ?? 1e9) - (dist.get(key(b.x, b.y)) ?? 1e9));
    const cur = open.shift()!;
    const ck = key(cur.x, cur.y);
    if (done.has(ck)) continue;
    done.add(ck);
    expanded++;
    if (cur.x === goal.x && cur.y === goal.y) {
      const path: Cell[] = [cur];
      let k = ck;
      while (came.has(k)) {
        k = came.get(k)!;
        const [xs, ys] = k.split(",");
        path.push({ x: Number(xs), y: Number(ys) });
      }
      path.reverse();
      return { expanded, cost: dist.get(ck) ?? Infinity, path };
    }
    for (const d of DIRS) {
      if (d.x === 0 && d.y === 0) continue;
      const nx = cur.x + d.x;
      const ny = cur.y + d.y;
      if (!inBounds(g, nx, ny) || g.blocked[idx(g, nx, ny)]) continue;
      const nk = key(nx, ny);
      const nd = (dist.get(ck) ?? 0) + 1;
      if (nd < (dist.get(nk) ?? Infinity)) {
        dist.set(nk, nd);
        came.set(nk, ck);
        open.push({ x: nx, y: ny });
      }
    }
  }
  return { expanded, cost: Infinity, path: null };
}

export type AgentReq = { id: string; start: Cell; goal: Cell };

export type MultiPlan = {
  method: string;
  paths: Record<string, Cell[]>;
  conflicts: Array<{ t: number; x: number; y: number; agents: string[] }>;
  expanded: number;
  solved: boolean;
  note: string;
};

function firstConflict(paths: Record<string, Cell[]>, ids: string[]) {
  const maxT = Math.max(...ids.map((id) => paths[id].length));
  for (let t = 0; t < maxT; t++) {
    const at = new Map<string, string[]>();
    for (const id of ids) {
      const path = paths[id];
      const c = path[Math.min(t, path.length - 1)];
      const k = key(c.x, c.y);
      const arr = at.get(k) ?? [];
      arr.push(id);
      at.set(k, arr);
    }
    for (const [k, agents] of at) {
      if (agents.length > 1) {
        const [xs, ys] = k.split(",");
        return { t, x: Number(xs), y: Number(ys), agents };
      }
    }
  }
  return null;
}

/** Priority order is the given agent order. Later agents treat earlier trajectories as timed reservations. */
export function prioritizedPlanning(g: Grid, agents: AgentReq[]): MultiPlan {
  const paths: Record<string, Cell[]> = {};
  const reserved = new Set<string>();
  let expanded = 0;
  for (const a of agents) {
    const plan = astar(g, a.start, a.goal, { allowWait: true, blockedAt: reserved, maxT: g.w * g.h });
    expanded += plan.expanded;
    if (!plan.path) {
      return {
        method: "prioritized-reservation",
        paths,
        conflicts: [],
        expanded,
        solved: false,
        note: `No path for ${a.id} under reservations.`,
      };
    }
    paths[a.id] = plan.path;
    plan.path.forEach((c, t) => reserved.add(tk(c.x, c.y, t)));
    // Hold the goal so a later robot cannot pass through a parked robot.
    const last = plan.path[plan.path.length - 1];
    for (let t = plan.path.length; t < plan.path.length + g.w + g.h; t++) reserved.add(tk(last.x, last.y, t));
  }
  const ids = agents.map((a) => a.id);
  const conflict = firstConflict(paths, ids);
  return {
    method: "prioritized-reservation",
    paths,
    conflicts: conflict ? [conflict] : [],
    expanded,
    solved: !conflict,
    note: "Sequential A* with time reservations. Not a completeness proof for MAPF.",
  };
}

/**
 * Bounded Conflict-Based Search on a 4-connected grid with waits.
 * Node expansions on the high-level tree are capped. If the cap is hit, the result is unsolved.
 */
export function conflictBasedSearch(g: Grid, agents: AgentReq[], nodeLimit = 80): MultiPlan {
  type CT = { constraints: Record<string, Set<string>>; paths: Record<string, Cell[]>; cost: number; expandedLow: number };
  const constraints0: Record<string, Set<string>> = {};
  for (const a of agents) constraints0[a.id] = new Set();
  const rootPaths: Record<string, Cell[]> = {};
  let low = 0;
  let cost = 0;
  for (const a of agents) {
    const plan = astar(g, a.start, a.goal, { allowWait: true, blockedAt: constraints0[a.id], maxT: g.w + g.h + 10 });
    low += plan.expanded;
    if (!plan.path) {
      return { method: "cbs-bounded", paths: {}, conflicts: [], expanded: low, solved: false, note: `Root low-level failed for ${a.id}.` };
    }
    rootPaths[a.id] = plan.path;
    cost += plan.path.length;
  }
  const open: CT[] = [{ constraints: constraints0, paths: rootPaths, cost, expandedLow: low }];
  let nodes = 0;
  let expanded = low;
  while (open.length && nodes < nodeLimit) {
    open.sort((a, b) => a.cost - b.cost);
    const cur = open.shift()!;
    nodes++;
    const ids = agents.map((a) => a.id);
    const conflict = firstConflict(cur.paths, ids);
    if (!conflict) {
      return {
        method: "cbs-bounded",
        paths: cur.paths,
        conflicts: [],
        expanded,
        solved: true,
        note: `High-level nodes expanded: ${nodes}. Cap ${nodeLimit}.`,
      };
    }
    for (const agent of conflict.agents) {
      const constraints: Record<string, Set<string>> = {};
      for (const id of ids) constraints[id] = new Set(cur.constraints[id]);
      constraints[agent].add(tk(conflict.x, conflict.y, conflict.t));
      const req = agents.find((a) => a.id === agent)!;
      const plan = astar(g, req.start, req.goal, { allowWait: true, blockedAt: constraints[agent], maxT: g.w + g.h + 16 });
      expanded += plan.expanded;
      if (!plan.path) continue;
      const paths = { ...cur.paths, [agent]: plan.path };
      const nextCost = ids.reduce((s, id) => s + paths[id].length, 0);
      open.push({ constraints, paths, cost: nextCost, expandedLow: expanded });
    }
  }
  const best = open[0];
  const ids = agents.map((a) => a.id);
  const conflict = best ? firstConflict(best.paths, ids) : null;
  return {
    method: "cbs-bounded",
    paths: best?.paths ?? {},
    conflicts: conflict ? [conflict] : [],
    expanded,
    solved: false,
    note: `Stopped at high-level cap ${nodeLimit} after ${nodes} nodes. This is not an optimal MAPF certificate.`,
  };
}

export function cellCenter(originX: number, originZ: number, cell: number, c: Cell): [number, number] {
  return [originX + (c.x + 0.5) * cell, originZ + (c.y + 0.5) * cell];
}
