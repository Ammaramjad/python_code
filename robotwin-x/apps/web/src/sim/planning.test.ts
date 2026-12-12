import { describe, expect, it } from "vitest";
import { astar, conflictBasedSearch, dijkstra, prioritizedPlanning, type Grid } from "./planning";
import { polygonArea, segmentBlocked, wallSolids } from "../lib/geometry";
import { makeWall } from "../lib/template";
import type { Opening } from "../lib/types";

function openGrid(w: number, h: number, blocks: Array<[number, number]> = []): Grid {
  const blocked = Array(w * h).fill(false);
  for (const [x, y] of blocks) blocked[y * w + x] = true;
  return { w, h, blocked };
}

describe("planners", () => {
  it("A* and Dijkstra agree on an open grid", () => {
    const g = openGrid(8, 8);
    const a = astar(g, { x: 0, y: 0 }, { x: 5, y: 3 });
    const d = dijkstra(g, { x: 0, y: 0 }, { x: 5, y: 3 });
    expect(a.path?.length).toBe(9);
    expect(d.cost).toBe(a.cost);
    expect(a.path?.[0]).toEqual({ x: 0, y: 0 });
    expect(a.path?.at(-1)).toEqual({ x: 5, y: 3 });
  });

  it("A* routes around a wall of blocked cells", () => {
    const blocks: Array<[number, number]> = [];
    for (let y = 0; y < 4; y++) blocks.push([2, y]);
    const g = openGrid(5, 5, blocks);
    const a = astar(g, { x: 0, y: 0 }, { x: 4, y: 0 });
    expect(a.path).toBeTruthy();
    expect(a.path!.some((c) => c.x === 2 && c.y < 4)).toBe(false);
  });

  it("reservation planning separates crossing agents", () => {
    const g = openGrid(5, 3);
    const plan = prioritizedPlanning(g, [
      { id: "a", start: { x: 0, y: 1 }, goal: { x: 4, y: 1 } },
      { id: "b", start: { x: 4, y: 1 }, goal: { x: 0, y: 1 } },
    ]);
    expect(plan.solved).toBe(true);
    expect(plan.conflicts).toHaveLength(0);
    const cbs = conflictBasedSearch(g, [
      { id: "a", start: { x: 0, y: 1 }, goal: { x: 4, y: 1 } },
      { id: "b", start: { x: 4, y: 1 }, goal: { x: 0, y: 1 } },
    ]);
    expect(cbs.solved).toBe(true);
  });
});

describe("walls", () => {
  it("cuts a door opening out of the solid", () => {
    const opening: Opening = { id: "d", kind: "single-door", s: 2, width: 1, height: 2, sill: 0 };
    const wall = makeWall([0, 0], [4, 0], { height: 3, thickness: 0.2, openings: [opening] });
    const solids = wallSolids(wall);
    const volume = solids.reduce((s, p) => s + p.sx * p.sy * p.sz, 0);
    const full = 4 * 3 * 0.2;
    expect(volume).toBeLessThan(full - 0.3);
    const blocksWalk = solids.some((p) => Math.abs(p.cx) < 0.2 && p.cy < 1);
    expect(blocksWalk).toBe(false);
  });

  it("lets a walker pass a door and not a solid wall", () => {
    const opening: Opening = { id: "d", kind: "single-door", s: 2, width: 1.2, height: 2.1, sill: 0 };
    const doorWall = makeWall([0, 0], [4, 0], { height: 3, thickness: 0.2, openings: [opening] });
    const solid = makeWall([0, 2], [4, 2], { height: 3, thickness: 0.2 });
    expect(segmentBlocked([2, -1], [2, 1], [doorWall], 0.25)).toBe(false);
    expect(segmentBlocked([2, 1], [2, 3], [solid], 0.25)).toBe(true);
  });

  it("computes polygon area", () => {
    expect(polygonArea([[0, 0], [2, 0], [2, 3], [0, 3]])).toBeCloseTo(6);
  });
});
