import type { AssetKind } from "./types";

export type CatalogItem = {
  kind: AssetKind;
  category: "storage" | "handling" | "logistics" | "safety" | "factory" | "furniture" | "building" | "robot";
  nameEn: string;
  nameZh: string;
  w: number;
  d: number;
  h: number;
  color: string;
  material: string;
  manufacturer: string;
  modelName: string;
  capacity: string;
  weightKg: number | null;
  layer: string;
};

export const CATALOG: CatalogItem[] = [
  { kind: "pallet-rack", category: "storage", nameEn: "Selective pallet rack", nameZh: "選擇式棧板料架", w: 2.7, d: 1.1, h: 5.0, color: "#d97706", material: "painted steel", manufacturer: "Parametric", modelName: "SEL-2700", capacity: "3000 kg / bay", weightKg: 180, layer: "storage" },
  { kind: "double-deep", category: "storage", nameEn: "Double-deep rack", nameZh: "雙深料架", w: 2.7, d: 2.2, h: 5.0, color: "#b45309", material: "painted steel", manufacturer: "Parametric", modelName: "DD-2700", capacity: "2 pallets deep", weightKg: 260, layer: "storage" },
  { kind: "drive-in", category: "storage", nameEn: "Drive-in rack", nameZh: "駛入式料架", w: 3.2, d: 4.2, h: 5.2, color: "#92400e", material: "painted steel", manufacturer: "Parametric", modelName: "DI-4", capacity: "4 pallets deep", weightKg: 420, layer: "storage" },
  { kind: "cantilever", category: "storage", nameEn: "Cantilever rack", nameZh: "懸臂料架", w: 3.6, d: 1.2, h: 3.6, color: "#0369a1", material: "painted steel", manufacturer: "Parametric", modelName: "CAN-360", capacity: "long goods", weightKg: 210, layer: "storage" },
  { kind: "shelving", category: "storage", nameEn: "Industrial shelving", nameZh: "工業層架", w: 1.2, d: 0.5, h: 2.0, color: "#64748b", material: "steel", manufacturer: "Parametric", modelName: "SH-120", capacity: "400 kg / shelf", weightKg: 42, layer: "storage" },
  { kind: "bin-shelf", category: "storage", nameEn: "Bin storage", nameZh: "零件盒架", w: 1.0, d: 0.45, h: 1.8, color: "#0f766e", material: "steel + polymer", manufacturer: "Parametric", modelName: "BIN-18", capacity: "48 bins", weightKg: 35, layer: "storage" },
  { kind: "asrs", category: "storage", nameEn: "Mini-load AS/RS bay", nameZh: "自動倉儲格", w: 1.4, d: 1.6, h: 6.0, color: "#1e3a8a", material: "steel", manufacturer: "Parametric", modelName: "ASRS-BAY", capacity: "tote crane lane", weightKg: 900, layer: "storage" },
  { kind: "pallet", category: "storage", nameEn: "EUR pallet", nameZh: "歐規棧板", w: 1.2, d: 0.8, h: 0.15, color: "#c4a574", material: "wood", manufacturer: "EPAL-like parametric", modelName: "EUR-1", capacity: "1000 kg", weightKg: 25, layer: "goods" },
  { kind: "carton", category: "storage", nameEn: "Carton", nameZh: "紙箱", w: 0.4, d: 0.3, h: 0.3, color: "#d6b48a", material: "corrugated", manufacturer: "Generic", modelName: "CTN-40", capacity: "20 kg", weightKg: 0.6, layer: "goods" },
  { kind: "container", category: "storage", nameEn: "IBC tote", nameZh: "噸桶", w: 1.2, d: 1.0, h: 1.15, color: "#e2e8f0", material: "HDPE + cage", manufacturer: "Parametric", modelName: "IBC-1000", capacity: "1000 L", weightKg: 60, layer: "goods" },
  { kind: "belt", category: "handling", nameEn: "Belt conveyor", nameZh: "皮帶輸送機", w: 3.0, d: 0.7, h: 0.8, color: "#334155", material: "steel + belt", manufacturer: "Parametric", modelName: "BC-300", capacity: "50 kg/m", weightKg: 140, layer: "handling" },
  { kind: "roller", category: "handling", nameEn: "Roller conveyor", nameZh: "滾筒輸送機", w: 3.0, d: 0.7, h: 0.8, color: "#475569", material: "steel", manufacturer: "Parametric", modelName: "RC-300", capacity: "80 kg/m", weightKg: 120, layer: "handling" },
  { kind: "sorter", category: "handling", nameEn: "Shoe sorter section", nameZh: "分流輸送段", w: 2.4, d: 1.2, h: 1.1, color: "#0f172a", material: "steel", manufacturer: "Parametric", modelName: "SRT-24", capacity: "diverter", weightKg: 320, layer: "handling" },
  { kind: "lift", category: "handling", nameEn: "Vertical lift", nameZh: "垂直升降機", w: 1.6, d: 1.4, h: 4.5, color: "#155e75", material: "steel", manufacturer: "Parametric", modelName: "VL-45", capacity: "500 kg", weightKg: 700, layer: "handling" },
  { kind: "forklift", category: "handling", nameEn: "Counterbalance forklift", nameZh: "平衡重堆高機", w: 2.4, d: 1.15, h: 2.3, color: "#ea580c", material: "painted steel", manufacturer: "Parametric", modelName: "FL-25", capacity: "2500 kg", weightKg: 3800, layer: "mobile" },
  { kind: "pallet-jack", category: "handling", nameEn: "Pallet jack", nameZh: "油壓拖板車", w: 1.5, d: 0.55, h: 0.7, color: "#b91c1c", material: "steel", manufacturer: "Parametric", modelName: "PJ-20", capacity: "2000 kg", weightKg: 70, layer: "mobile" },
  { kind: "agv", category: "robot", nameEn: "AGV tug", nameZh: "磁導引搬運車", w: 1.4, d: 0.8, h: 0.5, color: "#1d4ed8", material: "steel", manufacturer: "Parametric", modelName: "AGV-TUG", capacity: "600 kg", weightKg: 220, layer: "fleet" },
  { kind: "amr", category: "robot", nameEn: "AMR platform", nameZh: "自主移動機器人", w: 0.9, d: 0.7, h: 0.45, color: "#0e7490", material: "composite", manufacturer: "Parametric", modelName: "AMR-P1", capacity: "150 kg", weightKg: 85, layer: "fleet" },
  { kind: "arm", category: "robot", nameEn: "Articulated robot", nameZh: "關節機械手臂", w: 0.7, d: 0.7, h: 1.8, color: "#f59e0b", material: "cast aluminum", manufacturer: "Parametric", modelName: "ARM-6", capacity: "10 kg", weightKg: 180, layer: "factory" },
  { kind: "pick", category: "handling", nameEn: "Picking station", nameZh: "揀貨站", w: 1.8, d: 0.9, h: 1.4, color: "#0369a1", material: "laminate + steel", manufacturer: "Parametric", modelName: "PK-18", capacity: "1 operator", weightKg: 90, layer: "handling" },
  { kind: "pack", category: "handling", nameEn: "Packing station", nameZh: "包裝站", w: 2.0, d: 0.9, h: 1.1, color: "#0f766e", material: "laminate + steel", manufacturer: "Parametric", modelName: "PK-20", capacity: "1 operator", weightKg: 80, layer: "handling" },
  { kind: "dock", category: "logistics", nameEn: "Loading dock", nameZh: "卸貨月台", w: 3.2, d: 2.4, h: 1.2, color: "#78716c", material: "concrete + bumper", manufacturer: "Parametric", modelName: "DOCK-32", capacity: "1 trailer", weightKg: null, layer: "building" },
  { kind: "truck-bay", category: "logistics", nameEn: "Truck bay marker", nameZh: "貨車車位", w: 4.0, d: 16, h: 0.05, color: "#cbd5e1", material: "paint", manufacturer: "Site", modelName: "BAY", capacity: "1 vehicle", weightKg: null, layer: "zones" },
  { kind: "zone-recv", category: "logistics", nameEn: "Receiving zone", nameZh: "收貨區", w: 6, d: 6, h: 0.04, color: "#38bdf8", material: "floor marking", manufacturer: "Site", modelName: "ZN-IN", capacity: "staging", weightKg: null, layer: "zones" },
  { kind: "zone-ship", category: "logistics", nameEn: "Dispatch zone", nameZh: "出貨區", w: 6, d: 6, h: 0.04, color: "#34d399", material: "floor marking", manufacturer: "Site", modelName: "ZN-OUT", capacity: "staging", weightKg: null, layer: "zones" },
  { kind: "zone-cross", category: "logistics", nameEn: "Cross-dock zone", nameZh: "越庫區", w: 8, d: 4, h: 0.04, color: "#fbbf24", material: "floor marking", manufacturer: "Site", modelName: "ZN-XD", capacity: "flow", weightKg: null, layer: "zones" },
  { kind: "charger", category: "logistics", nameEn: "Charging station", nameZh: "充電站", w: 0.8, d: 0.6, h: 1.3, color: "#16a34a", material: "steel", manufacturer: "Parametric", modelName: "CHG-48", capacity: "48 V", weightKg: 40, layer: "fleet" },
  { kind: "maintenance", category: "logistics", nameEn: "Maintenance bench", nameZh: "維修工作台", w: 2.0, d: 0.8, h: 1.0, color: "#44403c", material: "steel", manufacturer: "Parametric", modelName: "MNT-20", capacity: "service", weightKg: 110, layer: "factory" },
  { kind: "path", category: "safety", nameEn: "Pedestrian path", nameZh: "人行通道", w: 1.2, d: 6, h: 0.02, color: "#22c55e", material: "floor marking", manufacturer: "Site", modelName: "PED", capacity: "walkway", weightKg: null, layer: "safety" },
  { kind: "exit-sign", category: "safety", nameEn: "Emergency exit", nameZh: "緊急出口", w: 0.4, d: 0.08, h: 0.2, color: "#16a34a", material: "acrylic", manufacturer: "Site", modelName: "EXIT", capacity: "egress", weightKg: 1, layer: "safety" },
  { kind: "barrier", category: "safety", nameEn: "Safety barrier", nameZh: "安全護欄", w: 2.0, d: 0.2, h: 1.1, color: "#facc15", material: "steel", manufacturer: "Parametric", modelName: "BAR-2", capacity: "segregation", weightKg: 28, layer: "safety" },
  { kind: "restricted", category: "safety", nameEn: "Restricted area", nameZh: "限制區域", w: 4, d: 4, h: 0.03, color: "#f43f5e", material: "floor marking", manufacturer: "Site", modelName: "RST", capacity: "keep-out", weightKg: null, layer: "safety" },
  { kind: "extinguisher", category: "safety", nameEn: "Fire extinguisher", nameZh: "滅火器", w: 0.25, d: 0.25, h: 0.7, color: "#dc2626", material: "steel cylinder", manufacturer: "Generic", modelName: "FE-6", capacity: "6 kg", weightKg: 9, layer: "safety" },
  { kind: "sign", category: "safety", nameEn: "Warning sign", nameZh: "警示標誌", w: 0.4, d: 0.05, h: 0.4, color: "#fbbf24", material: "aluminum", manufacturer: "Site", modelName: "WARN", capacity: "notice", weightKg: 1, layer: "safety" },
  { kind: "hazard", category: "safety", nameEn: "Hazard zone", nameZh: "危害區域", w: 3, d: 3, h: 0.03, color: "#fb923c", material: "floor marking", manufacturer: "Site", modelName: "HAZ", capacity: "hazard", weightKg: null, layer: "safety" },
  { kind: "cnc", category: "factory", nameEn: "CNC machining centre", nameZh: "CNC 加工中心", w: 2.6, d: 2.0, h: 2.2, color: "#e5e7eb", material: "enclosure steel", manufacturer: "Parametric", modelName: "CNC-3A", capacity: "3-axis", weightKg: 4200, layer: "factory" },
  { kind: "assembly", category: "factory", nameEn: "Assembly station", nameZh: "組裝站", w: 2.2, d: 1.2, h: 1.5, color: "#cbd5e1", material: "steel + ESD top", manufacturer: "Parametric", modelName: "ASM-22", capacity: "1 cell", weightKg: 160, layer: "factory" },
  { kind: "line", category: "factory", nameEn: "Production line module", nameZh: "產線模組", w: 4.0, d: 1.4, h: 1.2, color: "#64748b", material: "aluminium extrusion", manufacturer: "Parametric", modelName: "LINE-4", capacity: "module", weightKg: 380, layer: "factory" },
  { kind: "qc", category: "factory", nameEn: "Quality station", nameZh: "品質檢驗站", w: 1.6, d: 0.9, h: 1.6, color: "#f8fafc", material: "laminate", manufacturer: "Parametric", modelName: "QC-16", capacity: "inspection", weightKg: 95, layer: "factory" },
  { kind: "utility", category: "factory", nameEn: "Utility corridor", nameZh: "管線廊道", w: 1.5, d: 6, h: 0.04, color: "#94a3b8", material: "floor marking", manufacturer: "Site", modelName: "UTIL", capacity: "services", weightKg: null, layer: "building" },
  { kind: "desk", category: "furniture", nameEn: "Office desk", nameZh: "辦公桌", w: 1.6, d: 0.75, h: 0.75, color: "#d6d3d1", material: "laminate", manufacturer: "Parametric", modelName: "DSK-16", capacity: "1 person", weightKg: 32, layer: "furniture" },
  { kind: "chair", category: "furniture", nameEn: "Task chair", nameZh: "辦公椅", w: 0.6, d: 0.6, h: 1.05, color: "#1f2937", material: "fabric + nylon", manufacturer: "Parametric", modelName: "CHR-T", capacity: "1 person", weightKg: 12, layer: "furniture" },
  { kind: "meeting", category: "furniture", nameEn: "Meeting table", nameZh: "會議桌", w: 2.4, d: 1.1, h: 0.75, color: "#a8a29e", material: "laminate", manufacturer: "Parametric", modelName: "MTG-24", capacity: "6 seats", weightKg: 48, layer: "furniture" },
  { kind: "reception", category: "furniture", nameEn: "Reception desk", nameZh: "接待櫃台", w: 2.2, d: 0.8, h: 1.1, color: "#78716c", material: "laminate", manufacturer: "Parametric", modelName: "RCP-22", capacity: "reception", weightKg: 70, layer: "furniture" },
  { kind: "cabinet", category: "furniture", nameEn: "Storage cabinet", nameZh: "儲物櫃", w: 0.9, d: 0.45, h: 1.8, color: "#e7e5e4", material: "laminate", manufacturer: "Parametric", modelName: "CAB-18", capacity: "files", weightKg: 40, layer: "furniture" },
  { kind: "column", category: "building", nameEn: "Structural column", nameZh: "結構柱", w: 0.4, d: 0.4, h: 5.5, color: "#9ca3af", material: "concrete", manufacturer: "Site", modelName: "COL-40", capacity: "structure", weightKg: null, layer: "structure" },
  { kind: "slab", category: "building", nameEn: "Floor slab", nameZh: "樓板", w: 8, d: 8, h: 0.2, color: "#d1d5db", material: "concrete", manufacturer: "Site", modelName: "SLAB", capacity: "floor", weightKg: null, layer: "structure" },
  { kind: "ceiling", category: "building", nameEn: "Ceiling panel", nameZh: "天花", w: 4, d: 4, h: 0.08, color: "#f8fafc", material: "acoustic tile", manufacturer: "Site", modelName: "CLG", capacity: "soffit", weightKg: null, layer: "structure" },
  { kind: "roof", category: "building", nameEn: "Roof bay", nameZh: "屋頂跨距", w: 8, d: 6, h: 0.3, color: "#64748b", material: "metal deck", manufacturer: "Site", modelName: "ROOF", capacity: "roof", weightKg: null, layer: "structure" },
  { kind: "mezzanine", category: "building", nameEn: "Mezzanine deck", nameZh: "夾層平台", w: 6, d: 4, h: 0.25, color: "#71717a", material: "steel grating", manufacturer: "Parametric", modelName: "MEZ", capacity: "250 kg/m²", weightKg: null, layer: "structure" },
  { kind: "tile", category: "building", nameEn: "Tile floor patch", nameZh: "磁磚地面", w: 3, d: 3, h: 0.03, color: "#e5e7eb", material: "ceramic", manufacturer: "Site", modelName: "TILE", capacity: "finish", weightKg: null, layer: "structure" },
  { kind: "platform", category: "building", nameEn: "Metal platform", nameZh: "金屬平台", w: 2, d: 2, h: 0.15, color: "#52525b", material: "grating", manufacturer: "Parametric", modelName: "PLT", capacity: "platform", weightKg: 80, layer: "structure" },
];

export const CATEGORY_LABEL: Record<CatalogItem["category"], { en: string; zh: string }> = {
  storage: { en: "Storage", zh: "儲存" },
  handling: { en: "Material handling", zh: "物料搬運" },
  logistics: { en: "Logistics", zh: "物流" },
  safety: { en: "Safety", zh: "安全" },
  factory: { en: "Factory", zh: "工廠" },
  furniture: { en: "Furniture", zh: "家具" },
  building: { en: "Building", zh: "建築" },
  robot: { en: "Robots", zh: "機器人" },
};

export function catalogItem(kind: string): CatalogItem | undefined {
  return CATALOG.find((c) => c.kind === kind);
}

export const ROBOT_KINDS = new Set(["amr", "agv", "forklift"]);

export function isZone(kind: string): boolean {
  return kind.startsWith("zone") || kind === "path" || kind === "restricted" || kind === "hazard" || kind === "truck-bay" || kind === "utility" || kind === "tile";
}
