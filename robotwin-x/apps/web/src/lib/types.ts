export type Vec3 = [number, number, number];
export type Vec2 = [number, number];

export type WorkspaceId =
  | "architecture"
  | "warehouse"
  | "factory"
  | "fleet"
  | "simulation"
  | "research"
  | "twin"
  | "analytics"
  | "assets"
  | "settings";

export type ToolId = "select" | "wall" | "opening" | "measure" | "walk";
export type TransformMode = "translate" | "rotate" | "scale";
export type CameraView = "iso" | "top" | "front" | "rear" | "left" | "right" | "persp";
export type Locale = "en" | "zh";
export type Theme = "light" | "dark";
export type BottomTab =
  | "hierarchy"
  | "timeline"
  | "tasks"
  | "console"
  | "events"
  | "warnings"
  | "performance"
  | "experiments";

export type AssetKind = string;

export type RobotState = {
  model: string;
  speed: number;
  acceleration: number;
  battery: number;
  payloadKg: number;
  capacityKg: number;
  status: "idle" | "moving" | "charging" | "blocked" | "fault";
  task: string;
  path: Vec2[];
  pathIndex: number;
  distanceM: number;
  constraints: string;
};

export type SceneObject = {
  id: string;
  name: string;
  category: string;
  kind: AssetKind;
  position: Vec3;
  rotation: Vec3;
  scale: Vec3;
  size: { w: number; d: number; h: number };
  color: string;
  material: string;
  locked: boolean;
  visible: boolean;
  layer: string;
  level: number;
  groupId: string | null;
  manufacturer: string;
  modelName: string;
  capacity: string;
  weightKg: number | null;
  status: string;
  metadata: Record<string, string | number>;
  robot?: RobotState;
  /** Session-only blob/object URL for imported meshes. Not written to portable JSON. */
  importUrl?: string;
};

export type Opening = {
  id: string;
  kind: "single-door" | "double-door" | "sliding-door" | "roller" | "loading-door" | "glass-door" | "window" | "partition" | "emergency";
  /** Distance of the opening centre from wall start, metres. */
  s: number;
  width: number;
  height: number;
  sill: number;
};

export type Wall = {
  id: string;
  name: string;
  a: Vec2;
  b: Vec2;
  height: number;
  thickness: number;
  material: "concrete" | "masonry" | "metal" | "glass" | "partition";
  color: string;
  level: number;
  openings: Opening[];
  locked: boolean;
  visible: boolean;
};

export type Bookmark = {
  id: string;
  name: string;
  position: Vec3;
  target: Vec3;
};

export type LogLine = {
  id: string;
  t: number;
  level: "info" | "warn" | "error";
  channel: "console" | "event" | "warning" | "experiment";
  message: string;
};

export type ExperimentRow = {
  id: string;
  algorithm: string;
  expanded: number;
  cost: number;
  ms: number;
  solved: boolean;
  note: string;
};

export type PerfSample = {
  label: string;
  ms: number;
  detail: string;
};

export type ProjectData = {
  version: 1;
  name: string;
  objects: SceneObject[];
  walls: Wall[];
  bookmarks: Bookmark[];
};

export type SimStatus = "stopped" | "running" | "paused";

export const LEVEL_HEIGHT = 4;
