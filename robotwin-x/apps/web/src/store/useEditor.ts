import { create } from "zustand";
import { catalogItem } from "../lib/catalog";
import { nearestEndpoint, polygonArea, snapScalar, uid, wallLength } from "../lib/geometry";
import { emptyProject, fitiDemo, makeObject, makeOpening, makeWall, productionLine } from "../lib/template";
import { cellCenter, conflictBasedSearch, dijkstra, prioritizedPlanning, astar, type Grid } from "../sim/planning";
import type {
  Bookmark,
  BottomTab,
  CameraView,
  ExperimentRow,
  Locale,
  LogLine,
  Opening,
  PerfSample,
  ProjectData,
  SceneObject,
  SimStatus,
  Theme,
  ToolId,
  TransformMode,
  Vec2,
  Vec3,
  Wall,
  WorkspaceId,
} from "../lib/types";
import { footprintCells } from "../lib/geometry";

const AUTOSAVE_KEY = "robotwin.autosave.v1";
const VERSIONS_KEY = "robotwin.versions.v1";

type Sel = { type: "object" | "wall"; id: string };

type EditorState = {
  projectName: string;
  objects: SceneObject[];
  walls: Wall[];
  bookmarks: Bookmark[];
  selection: Sel[];
  hover: Sel | null;
  tool: ToolId;
  transformMode: TransformMode;
  space: "world" | "local";
  snap: boolean;
  snapSize: number;
  showLabels: boolean;
  showDimensions: boolean;
  theme: Theme;
  locale: Locale;
  workspace: WorkspaceId;
  bottomTab: BottomTab;
  logs: LogLine[];
  experiments: ExperimentRow[];
  perf: PerfSample[];
  simStatus: SimStatus;
  simSpeed: number;
  simTime: number;
  conflicts: Array<{ x: number; z: number; t: number }>;
  cameraView: CameraView;
  projection: "perspective" | "ortho";
  walk: boolean;
  eyeHeight: number;
  wallDraft: Vec2[];
  wallHeight: number;
  wallThickness: number;
  openingKind: Opening["kind"];
  measurePts: Vec2[];
  measureClosed: boolean;
  userName: string;
  role: "viewer" | "editor" | "admin";
  serverProjectId: string | null;
  twinStatus: "off" | "connecting" | "live" | "error";
  twinNote: string;
  history: ProjectData[];
  future: ProjectData[];
  fps: number | null;
};

type Actions = {
  setWorkspace: (w: WorkspaceId) => void;
  setBottom: (t: BottomTab) => void;
  setTool: (t: ToolId) => void;
  setTransform: (m: TransformMode) => void;
  toggleSnap: () => void;
  toggleLabels: () => void;
  toggleDimensions: () => void;
  toggleTheme: () => void;
  setLocale: (l: Locale) => void;
  setSpace: (s: "world" | "local") => void;
  setHover: (s: Sel | null) => void;
  select: (s: Sel, mode: "replace" | "toggle" | "add") => void;
  selectAll: () => void;
  clearSelection: () => void;
  boxSelect: (ids: Sel[]) => void;
  addKind: (kind: string, position: Vec3) => void;
  addProductionLine: (at: Vec2) => void;
  updateObject: (id: string, patch: Partial<SceneObject>) => void;
  commitTransform: (id: string, position: Vec3, rotation: Vec3, scale: Vec3) => void;
  deleteSelection: () => void;
  duplicateSelection: () => void;
  groupSelection: () => void;
  ungroupSelection: () => void;
  alignSelection: (axis: "x" | "z") => void;
  toggleLock: () => void;
  toggleVisible: () => void;
  pointerGround: (p: Vec2, finish?: boolean) => void;
  setWallSpec: (h: number, t: number) => void;
  setOpeningKind: (k: Opening["kind"]) => void;
  applyWallLength: (meters: number) => void;
  placeOpening: (wallId: string, s: number) => void;
  splitWall: (wallId: string) => void;
  mergeWalls: () => void;
  updateWall: (id: string, patch: Partial<Wall>) => void;
  undo: () => void;
  redo: () => void;
  newProject: () => void;
  loadProject: (data: ProjectData) => void;
  serialize: () => ProjectData;
  saveLocal: () => void;
  restoreLatest: () => void;
  log: (message: string, level?: LogLine["level"], channel?: LogLine["channel"]) => void;
  setCamera: (v: CameraView, projection?: "perspective" | "ortho") => void;
  setWalk: (on: boolean) => void;
  setEye: (h: number) => void;
  addBookmark: (b: Omit<Bookmark, "id">) => void;
  goBookmark: (id: string) => void;
  activeBookmark: string | null;
  setSim: (s: SimStatus) => void;
  setSimSpeed: (n: number) => void;
  resetSim: () => void;
  stepSim: (dt: number) => void;
  planFleet: (method: "astar" | "dijkstra" | "reservation" | "cbs") => void;
  setUser: (name: string, role: EditorState["role"]) => void;
  setTwin: (status: EditorState["twinStatus"], note: string) => void;
  setServerId: (id: string | null) => void;
  recordPerf: (sample: PerfSample) => void;
  setFps: (n: number) => void;
  importMesh: (name: string, url: string) => void;
};

function snapshot(s: EditorState): ProjectData {
  return {
    version: 1,
    name: s.projectName,
    objects: s.objects.map((o) => ({ ...o, importUrl: undefined, robot: o.robot ? { ...o.robot } : undefined })),
    walls: s.walls.map((w) => ({ ...w, openings: w.openings.map((op) => ({ ...op })) })),
    bookmarks: s.bookmarks.map((b) => ({ ...b })),
  };
}

function applyProject(data: ProjectData): Partial<EditorState> {
  return {
    projectName: data.name,
    objects: data.objects,
    walls: data.walls,
    bookmarks: data.bookmarks,
    selection: [],
    wallDraft: [],
    measurePts: [],
    simStatus: "stopped",
    simTime: 0,
    conflicts: [],
  };
}

const initial = fitiDemo();

function pushHistory(s: EditorState): Pick<EditorState, "history" | "future"> {
  const history = [...s.history, snapshot(s)].slice(-40);
  return { history, future: [] };
}

const GRID_ORIGIN = -20;
const GRID_N = 40;
const GRID_CELL = 1;

function buildOccupancy(objects: SceneObject[], walls: Wall[]): Grid {
  const blocked = Array(GRID_N * GRID_N).fill(false);
  const mark = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= GRID_N || y >= GRID_N) return;
    blocked[y * GRID_N + x] = true;
  };
  for (const w of walls) {
    if (!w.visible) continue;
    const steps = Math.max(2, Math.ceil(wallLength(w) / 0.4));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = w.a[0] + (w.b[0] - w.a[0]) * t;
      const z = w.a[1] + (w.b[1] - w.a[1]) * t;
      const along = t * wallLength(w);
      const open = w.openings.some((op) => Math.abs(along - op.s) < op.width / 2 - 0.15 && op.sill < 0.2);
      if (open) continue;
      mark(Math.floor((x - GRID_ORIGIN) / GRID_CELL), Math.floor((z - GRID_ORIGIN) / GRID_CELL));
    }
  }
  for (const o of objects) {
    if (!o.visible) continue;
    if (o.robot) continue;
    if (o.size.h < 0.2) continue;
    if (o.kind === "ceiling" || o.kind === "roof" || o.kind === "exit-sign" || o.kind === "sign") continue;
    const cells = footprintCells(
      GRID_ORIGIN,
      GRID_ORIGIN,
      GRID_CELL,
      GRID_N,
      o.position[0],
      o.position[2],
      o.size.w * o.scale[0],
      o.size.d * o.scale[2],
      o.rotation[1],
    );
    for (const [cx, cz] of cells) mark(cx, cz);
  }
  return { w: GRID_N, h: GRID_N, blocked };
}

function worldToCell(x: number, z: number) {
  return {
    x: Math.max(0, Math.min(GRID_N - 1, Math.floor((x - GRID_ORIGIN) / GRID_CELL))),
    y: Math.max(0, Math.min(GRID_N - 1, Math.floor((z - GRID_ORIGIN) / GRID_CELL))),
  };
}

export const useEditor = create<EditorState & Actions>((set, get) => ({
  projectName: initial.name,
  objects: initial.objects,
  walls: initial.walls,
  bookmarks: initial.bookmarks,
  selection: [],
  hover: null,
  tool: "select",
  transformMode: "translate",
  space: "world",
  snap: true,
  snapSize: 0.5,
  showLabels: false,
  showDimensions: true,
  theme: "light",
  locale: "en",
  workspace: "warehouse",
  bottomTab: "hierarchy",
  logs: [],
  experiments: [],
  perf: [],
  simStatus: "stopped",
  simSpeed: 1,
  simTime: 0,
  conflicts: [],
  cameraView: "iso",
  projection: "perspective",
  walk: false,
  eyeHeight: 1.65,
  wallDraft: [],
  wallHeight: 4.2,
  wallThickness: 0.2,
  openingKind: "single-door",
  measurePts: [],
  measureClosed: false,
  userName: "Local engineer",
  role: "editor",
  serverProjectId: null,
  twinStatus: "off",
  twinNote: "No telemetry socket.",
  history: [],
  future: [],
  fps: null,
  activeBookmark: null,

  setWorkspace: (workspace) => set({ workspace }),
  setBottom: (bottomTab) => set({ bottomTab }),
  setTool: (tool) => set({ tool, walk: tool === "walk", wallDraft: [], measurePts: [], measureClosed: false }),
  setTransform: (transformMode) => set({ transformMode }),
  toggleSnap: () => set((s) => ({ snap: !s.snap })),
  toggleLabels: () => set((s) => ({ showLabels: !s.showLabels })),
  toggleDimensions: () => set((s) => ({ showDimensions: !s.showDimensions })),
  toggleTheme: () => set((s) => ({ theme: s.theme === "light" ? "dark" : "light" })),
  setLocale: (locale) => set({ locale }),
  setSpace: (space) => set({ space }),
  setHover: (hover) => set({ hover }),
  select: (sel, mode) =>
    set((s) => {
      const groupIds = () => {
        if (sel.type !== "object") return [sel];
        const obj = s.objects.find((o) => o.id === sel.id);
        if (!obj?.groupId) return [sel];
        return s.objects.filter((o) => o.groupId === obj.groupId).map((o) => ({ type: "object" as const, id: o.id }));
      };
      const ids = groupIds();
      if (mode === "replace") return { selection: ids };
      const key = (x: Sel) => `${x.type}:${x.id}`;
      const have = new Set(s.selection.map(key));
      if (mode === "toggle") {
        const next = s.selection.filter((x) => !ids.some((i) => key(i) === key(x)));
        if (ids.every((i) => have.has(key(i)))) return { selection: next };
        return { selection: [...next, ...ids] };
      }
      return { selection: [...s.selection, ...ids.filter((i) => !have.has(key(i)))] };
    }),
  selectAll: () =>
    set((s) => ({
      selection: [
        ...s.objects.filter((o) => o.visible).map((o) => ({ type: "object" as const, id: o.id })),
        ...s.walls.filter((w) => w.visible).map((w) => ({ type: "wall" as const, id: w.id })),
      ],
    })),
  clearSelection: () => set({ selection: [] }),
  boxSelect: (selection) => set({ selection }),
  addKind: (kind, position) =>
    set((s) => {
      if (s.role === "viewer") return {};
      const spec = catalogItem(kind);
      const n = s.objects.filter((o) => o.kind === kind).length + 1;
      const obj = makeObject(kind, position, spec ? `${spec.nameEn} ${n}` : kind);
      get().log(`Created ${obj.name}`, "info", "event");
      return { ...pushHistory(s), objects: [...s.objects, obj], selection: [{ type: "object", id: obj.id }] };
    }),
  addProductionLine: (at) =>
    set((s) => {
      if (s.role === "viewer") return {};
      const extra = productionLine(at);
      return { ...pushHistory(s), objects: [...s.objects, ...extra], selection: extra.map((o) => ({ type: "object" as const, id: o.id })) };
    }),
  updateObject: (id, patch) =>
    set((s) => ({
      ...pushHistory(s),
      objects: s.objects.map((o) => (o.id === id ? { ...o, ...patch } : o)),
    })),
  commitTransform: (id, position, rotation, scale) =>
    set((s) => ({
      objects: s.objects.map((o) => (o.id === id ? { ...o, position, rotation, scale } : o)),
    })),
  deleteSelection: () =>
    set((s) => {
      if (s.role === "viewer") return {};
      const objs = new Set(s.selection.filter((x) => x.type === "object").map((x) => x.id));
      const walls = new Set(s.selection.filter((x) => x.type === "wall").map((x) => x.id));
      return {
        ...pushHistory(s),
        objects: s.objects.filter((o) => !objs.has(o.id) && !o.locked),
        walls: s.walls.filter((w) => !walls.has(w.id) && !w.locked),
        selection: [],
      };
    }),
  duplicateSelection: () =>
    set((s) => {
      if (s.role === "viewer") return {};
      const copies: SceneObject[] = [];
      const map = new Map<string, string>();
      for (const sel of s.selection) {
        if (sel.type !== "object") continue;
        const o = s.objects.find((x) => x.id === sel.id);
        if (!o) continue;
        const id = uid("obj");
        map.set(o.groupId ?? "", map.get(o.groupId ?? "") ?? uid("grp"));
        copies.push({
          ...o,
          id,
          name: `${o.name} copy`,
          position: [o.position[0] + 1, o.position[1], o.position[2] + 1],
          robot: o.robot ? { ...o.robot, path: [], pathIndex: 0, status: "idle", distanceM: 0 } : undefined,
          groupId: o.groupId ? map.get(o.groupId)! : null,
        });
      }
      return { ...pushHistory(s), objects: [...s.objects, ...copies], selection: copies.map((c) => ({ type: "object" as const, id: c.id })) };
    }),
  groupSelection: () =>
    set((s) => {
      const gid = uid("grp");
      const ids = new Set(s.selection.filter((x) => x.type === "object").map((x) => x.id));
      if (ids.size < 2) return {};
      return { ...pushHistory(s), objects: s.objects.map((o) => (ids.has(o.id) ? { ...o, groupId: gid } : o)) };
    }),
  ungroupSelection: () =>
    set((s) => {
      const ids = new Set(s.selection.filter((x) => x.type === "object").map((x) => x.id));
      return { ...pushHistory(s), objects: s.objects.map((o) => (ids.has(o.id) ? { ...o, groupId: null } : o)) };
    }),
  alignSelection: (axis) =>
    set((s) => {
      const ids = s.selection.filter((x) => x.type === "object").map((x) => x.id);
      const picked = s.objects.filter((o) => ids.includes(o.id) && !o.locked);
      if (picked.length < 2) return {};
      const target = Math.min(...picked.map((o) => (axis === "x" ? o.position[0] : o.position[2])));
      return {
        ...pushHistory(s),
        objects: s.objects.map((o) => {
          if (!ids.includes(o.id) || o.locked) return o;
          const position: Vec3 = axis === "x" ? [target, o.position[1], o.position[2]] : [o.position[0], o.position[1], target];
          return { ...o, position };
        }),
      };
    }),
  toggleLock: () =>
    set((s) => {
      const ids = new Set(s.selection.map((x) => `${x.type}:${x.id}`));
      return {
        objects: s.objects.map((o) => (ids.has(`object:${o.id}`) ? { ...o, locked: !o.locked } : o)),
        walls: s.walls.map((w) => (ids.has(`wall:${w.id}`) ? { ...w, locked: !w.locked } : w)),
      };
    }),
  toggleVisible: () =>
    set((s) => {
      const ids = new Set(s.selection.map((x) => `${x.type}:${x.id}`));
      return {
        objects: s.objects.map((o) => (ids.has(`object:${o.id}`) ? { ...o, visible: !o.visible } : o)),
        walls: s.walls.map((w) => (ids.has(`wall:${w.id}`) ? { ...w, visible: !w.visible } : w)),
      };
    }),
  pointerGround: (p, finish) => {
    const s = get();
    if (s.role === "viewer") return;
    let point: Vec2 = s.snap ? [snapScalar(p[0], s.snapSize), snapScalar(p[1], s.snapSize)] : [p[0], p[1]];
    if (s.tool === "wall") {
      const snapE = nearestEndpoint(point, s.walls, 0.45);
      if (snapE) point = snapE;
      if (finish && s.wallDraft.length >= 2) {
        set({ wallDraft: [] });
        return;
      }
      const draft = [...s.wallDraft, point];
      if (draft.length >= 2) {
        const a = draft[draft.length - 2];
        const b = draft[draft.length - 1];
        if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.2) {
          const wall = makeWall(a, b, { height: s.wallHeight, thickness: s.wallThickness, name: `Wall ${s.walls.length + 1}` });
          set({ ...pushHistory(s), walls: [...s.walls, wall], wallDraft: [b], selection: [{ type: "wall", id: wall.id }] });
          get().log(`Wall ${wallLength(wall).toFixed(2)} m`, "info", "event");
          return;
        }
      }
      set({ wallDraft: draft });
      return;
    }
    if (s.tool === "measure") {
      const pts = [...s.measurePts, point];
      set({ measurePts: pts, measureClosed: false });
    }
  },
  setWallSpec: (wallHeight, wallThickness) => set({ wallHeight, wallThickness }),
  setOpeningKind: (openingKind) => set({ openingKind }),
  applyWallLength: (meters) =>
    set((s) => {
      const sel = s.selection.find((x) => x.type === "wall");
      if (!sel || meters <= 0) return {};
      return {
        ...pushHistory(s),
        walls: s.walls.map((w) => {
          if (w.id !== sel.id) return w;
          const len = wallLength(w) || 1;
          const dir: Vec2 = [(w.b[0] - w.a[0]) / len, (w.b[1] - w.a[1]) / len];
          return { ...w, b: [w.a[0] + dir[0] * meters, w.a[1] + dir[1] * meters] };
        }),
      };
    }),
  placeOpening: (wallId, sDist) =>
    set((s) => {
      if (s.role === "viewer") return {};
      const kind = s.openingKind;
      return {
        ...pushHistory(s),
        walls: s.walls.map((w) => {
          if (w.id !== wallId) return w;
          const spec =
            kind === "window"
              ? { width: 1.4, height: 1.2, sill: 0.9 }
              : kind === "double-door"
                ? { width: 1.8, height: 2.2, sill: 0 }
                : kind === "sliding-door"
                  ? { width: 2, height: 2.2, sill: 0 }
                  : kind === "roller"
                    ? { width: 3, height: 3.2, sill: 0 }
                    : kind === "loading-door"
                      ? { width: 3.2, height: 3.4, sill: 0 }
                      : kind === "partition"
                        ? { width: 2.2, height: 2.4, sill: 0 }
                        : kind === "emergency"
                          ? { width: 1.1, height: 2.2, sill: 0 }
                          : { width: 0.95, height: 2.15, sill: 0 };
          const opening = makeOpening({ id: uid("op"), kind, s: sDist, ...spec });
          return { ...w, openings: [...w.openings, opening] };
        }),
      };
    }),
  splitWall: (wallId) =>
    set((s) => {
      const w = s.walls.find((x) => x.id === wallId);
      if (!w) return {};
      const mid: Vec2 = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2];
      const left = makeWall(w.a, mid, { ...w, name: `${w.name} L`, openings: [] });
      const right = makeWall(mid, w.b, { ...w, name: `${w.name} R`, openings: w.openings });
      return { ...pushHistory(s), walls: s.walls.filter((x) => x.id !== wallId).concat([left, right]) };
    }),
  mergeWalls: () =>
    set((s) => {
      const ids = s.selection.filter((x) => x.type === "wall").map((x) => x.id);
      if (ids.length !== 2) return {};
      const [w1, w2] = ids.map((id) => s.walls.find((w) => w.id === id)!);
      const ends = [w1.a, w1.b, w2.a, w2.b];
      let shared: Vec2 | null = null;
      for (const e of [w1.a, w1.b]) {
        if (Math.hypot(e[0] - w2.a[0], e[1] - w2.a[1]) < 0.05 || Math.hypot(e[0] - w2.b[0], e[1] - w2.b[1]) < 0.05) shared = e;
      }
      if (!shared) return {};
      const far = ends.filter((e) => Math.hypot(e[0] - shared![0], e[1] - shared![1]) > 0.05);
      if (far.length < 2) return {};
      const merged = makeWall(far[0], far[1], { name: "Merged wall", height: w1.height, thickness: w1.thickness, material: w1.material, color: w1.color });
      return {
        ...pushHistory(s),
        walls: s.walls.filter((w) => w.id !== w1.id && w.id !== w2.id).concat(merged),
        selection: [{ type: "wall", id: merged.id }],
      };
    }),
  updateWall: (id, patch) =>
    set((s) => ({
      ...pushHistory(s),
      walls: s.walls.map((w) => (w.id === id ? { ...w, ...patch } : w)),
    })),
  undo: () =>
    set((s) => {
      const prev = s.history[s.history.length - 1];
      if (!prev) return {};
      return { ...applyProject(prev), history: s.history.slice(0, -1), future: [...s.future, snapshot(s)] };
    }),
  redo: () =>
    set((s) => {
      const next = s.future[s.future.length - 1];
      if (!next) return {};
      return { ...applyProject(next), future: s.future.slice(0, -1), history: [...s.history, snapshot(s)] };
    }),
  newProject: () => set((s) => ({ ...applyProject(emptyProject()), ...pushHistory(s), serverProjectId: null })),
  loadProject: (data) => set((s) => ({ ...applyProject(data), ...pushHistory(s) })),
  serialize: () => snapshot(get()),
  saveLocal: () => {
    const data = snapshot(get());
    const raw = JSON.stringify(data);
    localStorage.setItem(AUTOSAVE_KEY, raw);
    const prev = JSON.parse(localStorage.getItem(VERSIONS_KEY) || "[]") as { t: number; name: string; json: string }[];
    prev.push({ t: Date.now(), name: data.name, json: raw });
    localStorage.setItem(VERSIONS_KEY, JSON.stringify(prev.slice(-10)));
    get().log(`Saved “${data.name}” locally (${prev.slice(-10).length} versions)`, "info", "event");
  },
  restoreLatest: () => {
    const prev = JSON.parse(localStorage.getItem(VERSIONS_KEY) || "[]") as { json: string }[];
    const last = prev[prev.length - 1];
    if (!last) return;
    get().loadProject(JSON.parse(last.json) as ProjectData);
  },
  log: (message, level = "info", channel = "console") =>
    set((s) => ({
      logs: [...s.logs, { id: uid("log"), t: Date.now(), level, channel, message }].slice(-200),
    })),
  setCamera: (cameraView, projection) => set({ cameraView, projection: projection ?? get().projection, walk: false, tool: get().tool === "walk" ? "select" : get().tool }),
  setWalk: (walk) => set({ walk, tool: walk ? "walk" : "select" }),
  setEye: (eyeHeight) => set({ eyeHeight }),
  addBookmark: (b) => set((s) => ({ bookmarks: [...s.bookmarks, { ...b, id: uid("cam") }] })),
  goBookmark: (id) => set({ activeBookmark: id, walk: false }),
  setSim: (simStatus) => {
    set({ simStatus });
    if (simStatus === "running") get().log("Simulation running. This is a kinematic study, not a safety certification.", "warn", "warning");
  },
  setSimSpeed: (simSpeed) => set({ simSpeed }),
  resetSim: () =>
    set((s) => ({
      simStatus: "stopped",
      simTime: 0,
      conflicts: [],
      objects: s.objects.map((o) =>
        o.robot
          ? { ...o, robot: { ...o.robot, pathIndex: 0, status: "idle", task: o.robot.path.length ? "queued" : "standby" } }
          : o,
      ),
    })),
  stepSim: (dt) =>
    set((s) => {
      if (s.simStatus !== "running" && dt > 0) return {};
      const conflicts: Array<{ x: number; z: number; t: number }> = [];
      const occupied = new Map<string, string>();
      const objects = s.objects.map((o) => {
        if (!o.robot || o.robot.path.length < 2) return o;
        const robot = { ...o.robot };
        const path = robot.path;
        let index = robot.pathIndex;
        if (index >= path.length - 1) {
          robot.status = "idle";
          robot.task = "complete";
          return { ...o, robot };
        }
        const target = path[index + 1];
        let x = o.position[0];
        let z = o.position[2];
        const dx = target[0] - x;
        const dz = target[1] - z;
        const dist = Math.hypot(dx, dz) || 1e-6;
        const step = Math.min(dist, robot.speed * dt);
        x += (dx / dist) * step;
        z += (dz / dist) * step;
        const yaw = Math.atan2(dx, dz);
        if (dist <= robot.speed * dt + 1e-3) index += 1;
        const cellKey = `${Math.round(x)},${Math.round(z)}`;
        if (occupied.has(cellKey)) conflicts.push({ x, z, t: s.simTime });
        occupied.set(cellKey, o.id);
        robot.pathIndex = index;
        robot.distanceM += step;
        robot.battery = Math.max(0, robot.battery - dt * 0.01);
        robot.status = robot.battery < 0.08 ? "fault" : "moving";
        robot.task = robot.status === "fault" ? "low battery" : "navigate";
        const rotation: Vec3 = [0, yaw, 0];
        return { ...o, position: [x, o.position[1], z] as Vec3, rotation, robot };
      });
      const movers = objects.filter((o) => o.robot && o.robot.path.length >= 2);
      const done = movers.length > 0 && movers.every((o) => (o.robot?.pathIndex ?? 0) >= o.robot!.path.length - 1);
      return { objects, simTime: s.simTime + dt, conflicts: [...s.conflicts, ...conflicts].slice(-40), simStatus: done ? "paused" : s.simStatus };
    }),
  planFleet: (method) => {
    const s = get();
    const grid = buildOccupancy(s.objects, s.walls);
    const robots = s.objects.filter((o) => o.robot);
    if (robots.length === 0) {
      get().log("No robots in the scene.", "warn", "warning");
      return;
    }
    const t0 = performance.now();
    const agents = robots.map((r, i) => {
      const goal = i % 2 === 0 ? { x: 28, y: 24 } : { x: 12, y: 30 };
      return { id: r.id, start: worldToCell(r.position[0], r.position[2]), goal };
    });
    // Clear static blocks on start cells so a robot standing beside a rack can still plan.
    for (const a of agents) grid.blocked[a.start.y * grid.w + a.start.x] = false;
    for (const a of agents) {
      if (grid.blocked[a.goal.y * grid.w + a.goal.x]) {
        grid.blocked[a.goal.y * grid.w + a.goal.x] = false;
      }
    }
    let expanded = 0;
    let solved = true;
    let note = "";
    let algo: string = method;
    const paths: Record<string, [number, number][]> = {};
    if (method === "astar" || method === "dijkstra") {
      for (const a of agents) {
        const plan = method === "astar" ? astar(grid, a.start, a.goal) : dijkstra(grid, a.start, a.goal);
        expanded += plan.expanded;
        if (!plan.path) solved = false;
        else paths[a.id] = plan.path.map((c) => cellCenter(GRID_ORIGIN, GRID_ORIGIN, GRID_CELL, c));
      }
      note = "Single-agent search copied onto each robot. Agents ignore each other.";
    } else if (method === "reservation") {
      const plan = prioritizedPlanning(grid, agents);
      expanded = plan.expanded;
      solved = plan.solved;
      note = plan.note;
      algo = plan.method;
      for (const [id, path] of Object.entries(plan.paths)) {
        paths[id] = path.map((c) => cellCenter(GRID_ORIGIN, GRID_ORIGIN, GRID_CELL, c));
      }
    } else {
      const plan = conflictBasedSearch(grid, agents, 60);
      expanded = plan.expanded;
      solved = plan.solved;
      note = plan.note;
      algo = plan.method;
      for (const [id, path] of Object.entries(plan.paths)) {
        paths[id] = path.map((c) => cellCenter(GRID_ORIGIN, GRID_ORIGIN, GRID_CELL, c));
      }
    }
    const ms = performance.now() - t0;
    const cost = Object.values(paths).reduce((sum, p) => sum + Math.max(0, p.length - 1), 0);
    const row: ExperimentRow = {
      id: uid("exp"),
      algorithm: algo,
      expanded,
      cost,
      ms: Math.round(ms * 100) / 100,
      solved,
      note,
    };
    set((st) => ({
      experiments: [...st.experiments, row].slice(-30),
      bottomTab: "experiments",
      objects: st.objects.map((o) => {
        const path = paths[o.id];
        if (!o.robot || !path) return o;
        return {
          ...o,
          robot: { ...o.robot, path, pathIndex: 0, status: "idle", task: solved ? "queued" : "unsolved", distanceM: 0 },
        };
      }),
    }));
    get().log(`${algo}: solved=${solved} expanded=${expanded} ${ms.toFixed(1)} ms. ${note}`, solved ? "info" : "warn", "experiment");
  },
  setUser: (userName, role) => set({ userName, role }),
  setTwin: (twinStatus, twinNote) => set({ twinStatus, twinNote }),
  setServerId: (serverProjectId) => set({ serverProjectId }),
  recordPerf: (sample) => set((s) => ({ perf: [...s.perf, sample].slice(-20) })),
  setFps: (fps) => set({ fps }),
  importMesh: (name, url) =>
    set((s) => {
      const obj = makeObject("import", [0, 0, 0], name);
      obj.importUrl = url;
      obj.metadata = { source: name };
      return { ...pushHistory(s), objects: [...s.objects, obj], selection: [{ type: "object", id: obj.id }] };
    }),
}));

export function versions(): { t: number; name: string }[] {
  try {
    const prev = JSON.parse(localStorage.getItem(VERSIONS_KEY) || "[]") as { t: number; name: string }[];
    return prev;
  } catch {
    return [];
  }
}

export function zoneArea(o: SceneObject): number {
  return Math.abs(o.size.w * o.scale[0] * o.size.d * o.scale[2]);
}

export function measureSummary(pts: Vec2[], closed: boolean): { length: number; area: number } {
  let length = 0;
  for (let i = 1; i < pts.length; i++) length += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const area = closed || pts.length >= 3 ? polygonArea(pts) : 0;
  return { length, area };
}

export { GRID_CELL, GRID_N, GRID_ORIGIN, AUTOSAVE_KEY };
