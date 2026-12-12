import type { Opening, Vec2, Wall } from "./types";

export function uid(prefix = "id"): string {
  const c = globalThis.crypto;
  if (c?.randomUUID) return `${prefix}_${c.randomUUID().slice(0, 8)}`;
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function wallLength(w: Pick<Wall, "a" | "b">): number {
  return Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
}

export function wallAngle(w: Pick<Wall, "a" | "b">): number {
  return Math.atan2(w.b[1] - w.a[1], w.b[0] - w.a[0]);
}

export function wallMid(w: Pick<Wall, "a" | "b">): Vec2 {
  return [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2];
}

export type Solid = {
  key: string;
  cx: number;
  cy: number;
  cz: number;
  sx: number;
  sy: number;
  sz: number;
};

/** Axis-aligned boxes in wall-local space. Local +X runs from start to end, origin at the midpoint. */
export function wallSolids(wall: Wall): Solid[] {
  const len = wallLength(wall);
  if (len < 0.05) return [];
  const parts: Solid[] = [];
  const openings = [...wall.openings].sort((p, q) => p.s - q.s);
  let cursor = 0;
  const H = wall.height;
  const T = wall.thickness;

  const push = (x0: number, x1: number, y0: number, y1: number) => {
    const a = Math.max(0, Math.min(x0, x1));
    const b = Math.min(len, Math.max(x0, x1));
    const sx = b - a;
    const sy = y1 - y0;
    if (sx < 0.02 || sy < 0.02) return;
    parts.push({
      key: `s${parts.length}`,
      cx: (a + b) / 2 - len / 2,
      cy: y0 + sy / 2,
      cz: 0,
      sx,
      sy,
      sz: T,
    });
  };

  for (const op of openings) {
    const left = op.s - op.width / 2;
    const right = op.s + op.width / 2;
    const clampedLeft = Math.max(0, left);
    const clampedRight = Math.min(len, right);
    if (clampedLeft > cursor + 0.02) push(cursor, clampedLeft, 0, H);
    if (op.sill > 0.02) push(clampedLeft, clampedRight, 0, Math.min(op.sill, H));
    const head = op.sill + op.height;
    if (head < H - 0.02) push(clampedLeft, clampedRight, Math.max(0, head), H);
    cursor = Math.max(cursor, clampedRight);
  }
  if (cursor < len - 0.02) push(cursor, len, 0, H);
  return parts;
}

export function openingPreset(kind: Opening["kind"]): Pick<Opening, "kind" | "width" | "height" | "sill"> {
  switch (kind) {
    case "double-door":
      return { kind, width: 1.8, height: 2.2, sill: 0 };
    case "sliding-door":
      return { kind, width: 2.0, height: 2.2, sill: 0 };
    case "roller":
      return { kind, width: 3.0, height: 3.2, sill: 0 };
    case "loading-door":
      return { kind, width: 3.2, height: 3.4, sill: 0 };
    case "glass-door":
      return { kind, width: 1.6, height: 2.2, sill: 0 };
    case "window":
      return { kind, width: 1.4, height: 1.2, sill: 0.9 };
    case "partition":
      return { kind, width: 2.4, height: 2.4, sill: 0 };
    case "emergency":
      return { kind, width: 1.1, height: 2.2, sill: 0 };
    default:
      return { kind: "single-door", width: 0.95, height: 2.15, sill: 0 };
  }
}

export function snapScalar(v: number, step: number): number {
  if (step <= 0) return v;
  return Math.round(v / step) * step;
}

export function distPointSeg(px: number, pz: number, a: Vec2, b: Vec2): { d: number; t: number; s: number } {
  const abx = b[0] - a[0];
  const abz = b[1] - a[1];
  const len2 = abx * abx + abz * abz || 1e-8;
  let t = ((px - a[0]) * abx + (pz - a[1]) * abz) / len2;
  t = Math.max(0, Math.min(1, t));
  const x = a[0] + abx * t;
  const z = a[1] + abz * t;
  return { d: Math.hypot(px - x, pz - z), t, s: t * Math.sqrt(len2) };
}

export function nearestEndpoint(p: Vec2, walls: Wall[], tol: number): Vec2 | null {
  let best: Vec2 | null = null;
  let bestD = tol;
  for (const w of walls) {
    for (const e of [w.a, w.b]) {
      const d = Math.hypot(e[0] - p[0], e[1] - p[1]);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
  }
  return best;
}

export function polygonArea(pts: Vec2[]): number {
  if (pts.length < 3) return 0;
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    s += pts[i][0] * pts[j][1] - pts[j][0] * pts[i][1];
  }
  return Math.abs(s) / 2;
}

export function segmentBlocked(a: Vec2, b: Vec2, walls: Wall[], radius: number): boolean {
  for (const w of walls) {
    if (!w.visible) continue;
    const solids = wallSolids(w);
    const ang = wallAngle(w);
    const mid = wallMid(w);
    const cos = Math.cos(ang);
    const sin = Math.sin(ang);
    // Sample the walker segment. A door gap has no solid, so it stays passable.
    const steps = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.15));
    for (let i = 0; i <= steps; i++) {
      const px = a[0] + ((b[0] - a[0]) * i) / steps;
      const pz = a[1] + ((b[1] - a[1]) * i) / steps;
      const dx = px - mid[0];
      const dz = pz - mid[1];
      const lx = dx * cos + dz * sin;
      const lz = -dx * sin + dz * cos;
      for (const s of solids) {
        const hx = s.sx / 2 + radius;
        const hz = s.sz / 2 + radius;
        if (Math.abs(lx - s.cx) <= hx && Math.abs(lz - s.cz) <= hz && s.cy < 1.7 && s.cy + s.sy / 2 > 0.4) {
          // Ignore lintels above head height for a 1.7 m walker, block body-height solids.
          if (s.cy - s.sy / 2 < 1.5) return true;
        }
      }
    }
  }
  return false;
}

export function footprintCells(
  originX: number,
  originZ: number,
  cell: number,
  n: number,
  x: number,
  z: number,
  w: number,
  d: number,
  rotY: number,
): Array<[number, number]> {
  const cells: Array<[number, number]> = [];
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  const hw = w / 2;
  const hd = d / 2;
  const samples = 6;
  const seen = new Set<string>();
  for (let i = 0; i <= samples; i++) {
    for (let j = 0; j <= samples; j++) {
      const lx = -hw + (w * i) / samples;
      const lz = -hd + (d * j) / samples;
      const wx = x + lx * cos + lz * sin;
      const wz = z - lx * sin + lz * cos;
      const cx = Math.floor((wx - originX) / cell);
      const cz = Math.floor((wz - originZ) / cell);
      if (cx < 0 || cz < 0 || cx >= n || cz >= n) continue;
      const key = `${cx},${cz}`;
      if (seen.has(key)) continue;
      seen.add(key);
      cells.push([cx, cz]);
    }
  }
  return cells;
}
