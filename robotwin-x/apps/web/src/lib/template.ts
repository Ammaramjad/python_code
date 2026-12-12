import { CATALOG, ROBOT_KINDS, catalogItem } from "./catalog";
import { uid } from "./geometry";
import type { Opening, ProjectData, SceneObject, Wall } from "./types";

export function makeObject(kind: string, position: [number, number, number], name?: string): SceneObject {
  const spec = catalogItem(kind);
  const item = spec ?? {
    kind,
    category: "building" as const,
    nameEn: kind,
    nameZh: kind,
    w: 1,
    d: 1,
    h: 1,
    color: "#94a3b8",
    material: "generic",
    manufacturer: "Import",
    modelName: "custom",
    capacity: "",
    weightKg: null,
    layer: "import",
  };
  const obj: SceneObject = {
    id: uid("obj"),
    name: name ?? item.nameEn,
    category: item.category,
    kind,
    position,
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    size: { w: item.w, d: item.d, h: item.h },
    color: item.color,
    material: item.material,
    locked: false,
    visible: true,
    layer: item.layer,
    level: 0,
    groupId: null,
    manufacturer: item.manufacturer,
    modelName: item.modelName,
    capacity: item.capacity,
    weightKg: item.weightKg,
    status: "idle",
    metadata: {},
  };
  if (ROBOT_KINDS.has(kind)) {
    obj.robot = {
      model: item.modelName,
      speed: kind === "forklift" ? 1.4 : kind === "agv" ? 1.0 : 1.2,
      acceleration: 0.6,
      battery: 0.92,
      payloadKg: 0,
      capacityKg: kind === "forklift" ? 2500 : kind === "agv" ? 600 : 150,
      status: "idle",
      task: "standby",
      path: [],
      pathIndex: 0,
      distanceM: 0,
      constraints: "Simulated kinematics only. Not a safety-rated controller.",
    };
  }
  return obj;
}

export function makeWall(a: [number, number], b: [number, number], partial?: Partial<Wall>): Wall {
  return {
    id: uid("wall"),
    name: partial?.name ?? "Wall",
    a,
    b,
    height: partial?.height ?? 4.2,
    thickness: partial?.thickness ?? 0.2,
    material: partial?.material ?? "masonry",
    color: partial?.color ?? "#e7e5e4",
    level: partial?.level ?? 0,
    openings: partial?.openings ?? [],
    locked: false,
    visible: true,
  };
}

export function makeOpening(partial: Opening): Opening {
  return partial;
}

function office(originX: number, originZ: number): { objects: SceneObject[]; walls: Wall[] } {
  const x0 = originX;
  const z0 = originZ;
  const x1 = originX + 8;
  const z1 = originZ + 6;
  const door: Opening = { id: uid("op"), kind: "glass-door", s: 4, width: 1.6, height: 2.2, sill: 0 };
  const window: Opening = { id: uid("op"), kind: "window", s: 2.2, width: 1.4, height: 1.1, sill: 1.0 };
  const walls: Wall[] = [
    makeWall([x0, z0], [x1, z0], { name: "Office south", openings: [door] }),
    makeWall([x1, z0], [x1, z1], { name: "Office east", openings: [window] }),
    makeWall([x1, z1], [x0, z1], { name: "Office north" }),
    makeWall([x0, z1], [x0, z0], { name: "Office west" }),
  ];
  const objects = [
    makeObject("reception", [x0 + 2.2, 0, z0 + 1.6], "Reception"),
    makeObject("desk", [x0 + 5.5, 0, z0 + 2.2], "Desk A"),
    makeObject("chair", [x0 + 5.5, 0, z0 + 2.9], "Chair A"),
    makeObject("desk", [x0 + 5.5, 0, z0 + 4.2], "Desk B"),
    makeObject("chair", [x0 + 5.5, 0, z0 + 4.9], "Chair B"),
    makeObject("meeting", [x0 + 2.4, 0, z0 + 4.2], "Meeting table"),
    makeObject("chair", [x0 + 1.5, 0, z0 + 4.2], "Meeting chair"),
    makeObject("cabinet", [x0 + 7.2, 0, z0 + 5.4], "Cabinet"),
    makeObject("ceiling", [x0 + 4, 3.3, z0 + 3], "Office ceiling"),
  ];
  objects[objects.length - 1].size = { w: 8, d: 6, h: 0.08 };
  return { objects, walls };
}

/** FITI demonstration layout: a small warehouse with an office, docks, and two robots. */
export function fitiDemo(): ProjectData {
  const objects: SceneObject[] = [];
  for (let i = 0; i < 4; i++) {
    objects.push(makeObject("pallet-rack", [-8 + i * 2.9, 0, -6], `Rack A${i + 1}`));
    objects.push(makeObject("pallet-rack", [-8 + i * 2.9, 0, -2.2], `Rack B${i + 1}`));
  }
  objects.push(makeObject("roller", [6, 0, -4], "Inbound roller"));
  objects.push(makeObject("belt", [6, 0, -1], "Pack belt"));
  objects.push(makeObject("pick", [6, 0, 1.6], "Pick station"));
  objects.push(makeObject("pack", [8.2, 0, 1.6], "Pack station"));
  objects.push(makeObject("dock", [12, 0, -6], "Dock 1"));
  objects.push(makeObject("zone-recv", [-2, 0, 4], "Receiving"));
  objects.push(makeObject("zone-ship", [6, 0, 5], "Dispatch"));
  objects.push(makeObject("charger", [10, 0, 4.5], "Charger"));
  objects.push(makeObject("barrier", [2, 0, 1], "Aisle barrier"));
  objects.push(makeObject("extinguisher", [-10, 0, 6], "Extinguisher"));
  objects.push(makeObject("path", [2, 0, 6], "Pedestrian path"));
  objects.push(makeObject("amr", [2, 0, -8], "AMR-01"));
  objects.push(makeObject("agv", [4, 0, -8], "AGV-01"));
  objects.push(makeObject("forklift", [10.5, 0, -8], "Forklift-01"));
  objects.push(makeObject("column", [-12, 0, -8], "Column A"));
  objects.push(makeObject("column", [12, 0, -8], "Column B"));
  objects.push(makeObject("column", [-12, 0, 8], "Column C"));
  objects.push(makeObject("column", [12, 0, 8], "Column D"));
  objects.push(makeObject("cnc", [-8, 0, 6], "CNC cell"));
  const room = office(-2, 8);
  return {
    version: 1,
    name: "FITI warehouse demo",
    objects: [...objects, ...room.objects],
    walls: room.walls,
    bookmarks: [
      { id: uid("cam"), name: "Overview", position: [18, 16, 18], target: [2, 0, 2] },
      { id: uid("cam"), name: "Office", position: [2, 1.7, 10], target: [2, 1.4, 12] },
    ],
  };
}

export function productionLine(at: [number, number]): SceneObject[] {
  const [x, z] = at;
  const line = makeObject("line", [x, 0, z], "Line module");
  const asm = makeObject("assembly", [x - 1.2, 0, z + 1.8], "Assembly");
  const qc = makeObject("qc", [x + 1.4, 0, z + 1.8], "QC");
  const arm = makeObject("arm", [x, 0, z + 1.6], "Line robot");
  const group = uid("grp");
  for (const o of [line, asm, qc, arm]) o.groupId = group;
  return [line, asm, qc, arm];
}

export function emptyProject(): ProjectData {
  return { version: 1, name: "Untitled facility", objects: [], walls: [], bookmarks: [] };
}

export { CATALOG };
