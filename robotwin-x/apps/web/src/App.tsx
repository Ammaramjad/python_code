import {
  Box,
  Camera,
  Copy,
  Crosshair,
  Eye,
  Lock,
  Maximize2,
  MousePointer2,
  Pause,
  PersonStanding,
  Play,
  Redo2,
  RotateCcw,
  Ruler,
  Scaling,
  Search,
  Square,
  SunMedium,
  Trash2,
  Undo2,
  Moon,
} from "lucide-react";
import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CATALOG, CATEGORY_LABEL, type CatalogItem } from "./lib/catalog";
import { wallLength } from "./lib/geometry";
import { t } from "./lib/i18n";
import type { BottomTab, Opening, ProjectData, WorkspaceId } from "./lib/types";
import { Viewport } from "./scene/Viewport";
import { useCam } from "./scene/cameraCmd";
import { measureSummary, useEditor, versions, zoneArea } from "./store/useEditor";

const API = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000";

const WORKSPACES: WorkspaceId[] = ["architecture", "warehouse", "factory", "fleet", "simulation", "research", "twin", "analytics", "assets", "settings"];

const TABS: BottomTab[] = ["hierarchy", "timeline", "tasks", "console", "events", "warnings", "performance", "experiments"];

const OPENINGS: Opening["kind"][] = ["single-door", "double-door", "sliding-door", "roller", "loading-door", "glass-door", "window", "partition", "emergency"];

export function App() {
  const theme = useEditor((s) => s.theme);
  const locale = useEditor((s) => s.locale);
  const sim = useEditor((s) => s.simStatus);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.lang = locale === "zh" ? "zh-Hant" : "en";
  }, [theme, locale]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const st = useEditor.getState();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) st.redo();
        else st.undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") st.redo();
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") {
        e.preventDefault();
        st.duplicateSelection();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a") {
        e.preventDefault();
        st.selectAll();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        st.saveLocal();
      } else if (e.key === "Delete" || e.key === "Backspace") st.deleteSelection();
      else if (e.key === "Escape") {
        st.clearSelection();
        st.setTool("select");
      } else if (e.key.toLowerCase() === "v") st.setTool("select");
      else if (e.key.toLowerCase() === "g") st.setTransform("translate");
      else if (e.key.toLowerCase() === "r") st.setTransform("rotate");
      else if (e.key.toLowerCase() === "s" && !e.ctrlKey) st.setTransform("scale");
      else if (e.key.toLowerCase() === "f") useCam.getState().fire("focus");
      else if (e.key === "1") st.setCamera("top", "ortho");
      else if (e.key === "2") st.setCamera("front");
      else if (e.key === "3") st.setCamera("iso");
      else if (e.key === " ") {
        e.preventDefault();
        st.setSim(st.simStatus === "running" ? "paused" : "running");
      }
    };
    window.addEventListener("keydown", onKey);
    const autosave = window.setInterval(() => useEditor.getState().saveLocal(), 30000);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.clearInterval(autosave);
    };
  }, []);
  useEffect(() => {
    if (sim !== "running") return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - last) / 1000) * useEditor.getState().simSpeed;
      last = now;
      useEditor.getState().stepSim(dt);
    }, 50);
    return () => window.clearInterval(id);
  }, [sim]);

  return (
    <div className="shell">
      <Toolbar />
      <nav className="workspaces">
        {WORKSPACES.map((id) => (
          <WorkspaceButton key={id} id={id} />
        ))}
      </nav>
      <div className={`mode-banner ${sim === "running" ? "sim" : ""}`}>
        <strong>{sim === "running" ? t(locale, "simMode") : t(locale, "editMode")}</strong>
        <span>{t(locale, "simDisclaimer")}</span>
      </div>
      <div className="body">
        <LeftRail />
        <ViewportBoundary>
          <Viewport />
        </ViewportBoundary>
        <Inspector />
      </div>
      <Bottom />
    </div>
  );
}

class ViewportBoundary extends Component<{ children: ReactNode }, { error: string | null }> {
  state = { error: null as string | null };
  static getDerivedStateFromError(error: unknown) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
  render() {
    if (this.state.error) {
      return <div className="viewport" data-testid="viewport">The 3D view did not start: {this.state.error}</div>;
    }
    return this.props.children;
  }
}

function WorkspaceButton({ id }: { id: WorkspaceId }) {
  const locale = useEditor((s) => s.locale);
  const active = useEditor((s) => s.workspace === id);
  return (
    <button className={active ? "ws active" : "ws"} onClick={() => useEditor.getState().setWorkspace(id)}>
      {t(locale, id)}
    </button>
  );
}

function Toolbar() {
  const name = useEditor((s) => s.projectName);
  const locale = useEditor((s) => s.locale);
  const theme = useEditor((s) => s.theme);
  const user = useEditor((s) => s.userName);
  const role = useEditor((s) => s.role);
  const fileRef = useRef<HTMLInputElement>(null);
  const meshRef = useRef<HTMLInputElement>(null);
  const snap = useEditor((s) => s.snap);
  const transform = useEditor((s) => s.transformMode);
  const tool = useEditor((s) => s.tool);
  const speed = useEditor((s) => s.simSpeed);
  const projection = useEditor((s) => s.projection);
  const space = useEditor((s) => s.space);

  const download = (filename: string) => {
    const data = useEditor.getState().serialize();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
  };

  return (
    <header className="topbar">
      <div className="brand">
        <Box size={18} />
        <div>
          <input
            className="project-name"
            aria-label="Project name"
            value={name}
            onChange={(e) => useEditor.setState({ projectName: e.target.value })}
          />
          <div className="brand-sub">Enterprise · parametric assets</div>
        </div>
      </div>
      <div className="tool-cluster">
        <button onClick={() => useEditor.getState().newProject()}>{t(locale, "new")}</button>
        <button onClick={() => fileRef.current?.click()}>{t(locale, "open")}</button>
        <button onClick={() => useEditor.getState().saveLocal()}>{t(locale, "save")}</button>
        <button onClick={() => download(`${name.replace(/\s+/g, "-").toLowerCase()}.rtx.json`)}>{t(locale, "saveAs")}</button>
        <button onClick={() => useEditor.getState().undo()} title="Ctrl+Z"><Undo2 size={15} /></button>
        <button onClick={() => useEditor.getState().redo()} title="Ctrl+Y"><Redo2 size={15} /></button>
        <button onClick={() => meshRef.current?.click()}>{t(locale, "import")}</button>
        <button onClick={() => download(`${name.replace(/\s+/g, "-").toLowerCase()}.rtx.json`)}>{t(locale, "export")}</button>
        <button onClick={() => void shareProject()}>{t(locale, "share")}</button>
        <span className="collab">Local session · {user} · {role}</span>
      </div>
      <div className="tool-cluster">
        <button className={tool === "select" ? "on" : ""} onClick={() => useEditor.getState().setTool("select")} title="Select (V)"><MousePointer2 size={15} /></button>
        <button className={transform === "translate" ? "on" : ""} onClick={() => useEditor.getState().setTransform("translate")} title="Move (G)"><Crosshair size={15} /></button>
        <button className={transform === "rotate" ? "on" : ""} onClick={() => useEditor.getState().setTransform("rotate")} title="Rotate (R)"><RotateCcw size={15} /></button>
        <button className={transform === "scale" ? "on" : ""} onClick={() => useEditor.getState().setTransform("scale")} title="Scale (S)"><Scaling size={15} /></button>
        <button className={tool === "measure" ? "on" : ""} onClick={() => useEditor.getState().setTool("measure")}><Ruler size={15} /></button>
        <button className={snap ? "on" : ""} onClick={() => useEditor.getState().toggleSnap()}>Snap</button>
        <button onClick={() => useEditor.getState().setSpace(space === "world" ? "local" : "world")}>{space === "world" ? "World" : "Local"}</button>
      </div>
      <div className="tool-cluster">
        <button onClick={() => useEditor.getState().setCamera("persp", "perspective")} className={projection === "perspective" ? "on" : ""}>Persp</button>
        <button onClick={() => useEditor.getState().setCamera("top", "ortho")}>Top</button>
        <button onClick={() => useEditor.getState().setCamera("front")}>Front</button>
        <button onClick={() => useEditor.getState().setCamera("rear")}>Rear</button>
        <button onClick={() => useEditor.getState().setCamera("left")}>Left</button>
        <button onClick={() => useEditor.getState().setCamera("right")}>Right</button>
        <button onClick={() => useEditor.getState().setCamera("iso")}>Iso</button>
        <button onClick={() => useEditor.getState().setWalk(true)} title="First person"><PersonStanding size={15} /></button>
        <button onClick={() => useCam.getState().fire("fit")} title="Fit"><Maximize2 size={15} /></button>
        <button onClick={() => useCam.getState().fire("focus")} title="Focus (F)"><Camera size={15} /></button>
        <button onClick={() => useCam.getState().fire("reset")}>Reset</button>
        <button onClick={() => document.querySelector(".viewport")?.requestFullscreen()}>Full</button>
      </div>
      <div className="tool-cluster sim-cluster">
        <button data-testid="sim-run" onClick={() => useEditor.getState().setSim("running")}><Play size={15} /></button>
        <button onClick={() => useEditor.getState().setSim("paused")}><Pause size={15} /></button>
        <button onClick={() => useEditor.getState().resetSim()}><Square size={15} /></button>
        <label>x
          <input type="number" min={0.25} max={8} step={0.25} value={speed} onChange={(e) => useEditor.getState().setSimSpeed(Number(e.target.value))} />
        </label>
        <button onClick={() => useEditor.getState().stepSim(0.2)}>Step</button>
      </div>
      <div className="tool-cluster">
        <button onClick={() => useEditor.getState().setLocale(locale === "en" ? "zh" : "en")}>{locale === "en" ? "中文" : "EN"}</button>
        <button onClick={() => useEditor.getState().toggleTheme()}>{theme === "light" ? <Moon size={15} /> : <SunMedium size={15} />}</button>
        <span className="avatar" title={user}>{user.slice(0, 1)}</span>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="application/json"
        hidden
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const data = JSON.parse(await file.text()) as ProjectData;
          if (data.version !== 1) return;
          useEditor.getState().loadProject(data);
        }}
      />
      <input
        ref={meshRef}
        type="file"
        accept=".glb,.gltf,.obj"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const url = URL.createObjectURL(file);
          if (!file.name.toLowerCase().endsWith(".glb") && !file.name.toLowerCase().endsWith(".gltf")) {
            useEditor.getState().log("This build previews GLB/GLTF in the viewport. OBJ is accepted by the picker but not tessellated.", "warn", "warning");
            return;
          }
          useEditor.getState().importMesh(file.name, url);
        }}
      />
    </header>
  );
}

async function shareProject() {
  const st = useEditor.getState();
  const data = st.serialize();
  try {
    const res = await fetch(`${API}/api/projects`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-RTX-Role": st.role, "X-RTX-User": st.userName },
      body: JSON.stringify({ name: data.name, document: data }),
    });
    if (!res.ok) throw new Error(await res.text());
    const body = (await res.json()) as { id: string };
    st.setServerId(body.id);
    const link = `${API}/api/projects/${body.id}/view`;
    await navigator.clipboard.writeText(link);
    st.log(`Read-only API link copied: ${link}`, "info", "event");
  } catch (err) {
    st.log(`Share needs the local API (${API}). ${err instanceof Error ? err.message : "failed"}`, "warn", "warning");
  }
}

function LeftRail() {
  const locale = useEditor((s) => s.locale);
  const workspace = useEditor((s) => s.workspace);
  const [q, setQ] = useState("");
  const tool = useEditor((s) => s.tool);
  const wallH = useEditor((s) => s.wallHeight);
  const wallT = useEditor((s) => s.wallThickness);
  const opening = useEditor((s) => s.openingKind);
  const items = useMemo(() => {
    const query = q.trim().toLowerCase();
    return CATALOG.filter((item) => {
      if (workspace === "warehouse") return ["storage", "handling", "logistics", "safety", "robot"].includes(item.category);
      if (workspace === "factory") return ["factory", "handling", "robot"].includes(item.category);
      if (workspace === "architecture") return ["building", "furniture"].includes(item.category);
      if (workspace === "fleet") return item.category === "robot" || item.kind === "charger";
      return true;
    }).filter((item) => !query || item.nameEn.toLowerCase().includes(query) || item.nameZh.includes(query) || item.kind.includes(query));
  }, [q, workspace]);

  return (
    <aside className="left">
      <div className="search">
        <Search size={14} />
        <input placeholder={t(locale, "search")} value={q} onChange={(e) => setQ(e.target.value)} data-testid="asset-search" />
      </div>
      {workspace === "architecture" && (
        <div className="tool-card">
          <button className={tool === "wall" ? "on" : ""} onClick={() => useEditor.getState().setTool("wall")} data-testid="wall-tool">Draw wall</button>
          <button className={tool === "opening" ? "on" : ""} onClick={() => useEditor.getState().setTool("opening")}>Place opening</button>
          <label>Height m<input type="number" step={0.1} value={wallH} onChange={(e) => useEditor.getState().setWallSpec(Number(e.target.value), wallT)} /></label>
          <label>Thickness m<input type="number" step={0.05} value={wallT} onChange={(e) => useEditor.getState().setWallSpec(wallH, Number(e.target.value))} /></label>
          <label>Opening
            <select value={opening} onChange={(e) => useEditor.getState().setOpeningKind(e.target.value as Opening["kind"])}>
              {OPENINGS.map((k) => <option key={k}>{k}</option>)}
            </select>
          </label>
          <LengthField />
          <button onClick={() => {
            const sel = useEditor.getState().selection.find((s) => s.type === "wall");
            if (sel) useEditor.getState().splitWall(sel.id);
          }}>Split wall</button>
          <button onClick={() => useEditor.getState().mergeWalls()}>Merge walls</button>
          <button onClick={() => useEditor.getState().addKind("slab", [0, 0, 0])}>Floor slab</button>
          <button onClick={() => useEditor.getState().addKind("ceiling", [0, 3.2, 0])}>Ceiling</button>
          <button onClick={() => useEditor.getState().addKind("roof", [0, 6, 0])}>Roof bay</button>
          <button onClick={() => useEditor.getState().addKind("mezzanine", [0, 3, 0])}>Mezzanine</button>
        </div>
      )}
      {workspace === "factory" && (
        <div className="tool-card">
          <button draggable onDragStart={(e) => e.dataTransfer.setData("application/x-rtx", "production-line")} onClick={() => useEditor.getState().addProductionLine([0, 0])}>
            Place grouped production line
          </button>
        </div>
      )}
      {workspace === "simulation" || workspace === "research" || workspace === "fleet" ? <SimTools /> : null}
      {workspace === "twin" ? <TwinPanel /> : null}
      {workspace === "analytics" ? <Analytics /> : null}
      {workspace === "settings" ? <Settings /> : null}
      <div className="asset-list">
        {items.map((item) => (
          <AssetRow key={item.kind} item={item} locale={locale} />
        ))}
      </div>
    </aside>
  );
}

function AssetRow({ item, locale }: { item: CatalogItem; locale: "en" | "zh" }) {
  return (
    <button
      className="asset"
      draggable
      data-testid={`asset-${item.kind}`}
      onDragStart={(e) => e.dataTransfer.setData("application/x-rtx", item.kind)}
      onClick={() => useEditor.getState().addKind(item.kind, [0, 0, 0])}
    >
      <span className="swatch" style={{ background: item.color }} />
      <span>
        <strong>{locale === "zh" ? item.nameZh : item.nameEn}</strong>
        <small>{CATEGORY_LABEL[item.category][locale]} · {item.w}×{item.d}×{item.h} m</small>
      </span>
    </button>
  );
}

function LengthField() {
  const [len, setLen] = useState(4);
  return (
    <label>Length m
      <span className="row">
        <input type="number" step={0.1} value={len} onChange={(e) => setLen(Number(e.target.value))} />
        <button onClick={() => useEditor.getState().applyWallLength(len)}>Apply</button>
      </span>
    </label>
  );
}

function SimTools() {
  const workspace = useEditor((s) => s.workspace);
  return (
    <div className="tool-card">
      <p className="note">Planners run in the browser on the occupancy grid built from walls and equipment. PPO and DQN are not executed here.</p>
      <button onClick={() => useEditor.getState().planFleet("astar")}>Plan with A*</button>
      <button onClick={() => useEditor.getState().planFleet("dijkstra")}>Plan with Dijkstra</button>
      <button onClick={() => useEditor.getState().planFleet("reservation")}>Reservation planning</button>
      <button onClick={() => useEditor.getState().planFleet("cbs")}>Bounded CBS</button>
      {workspace === "research" && <ResearchBench />}
    </div>
  );
}

function ResearchBench() {
  const [out, setOut] = useState("No server training run in this session.");
  return (
    <div>
      <button
        onClick={async () => {
          const t0 = performance.now();
          useEditor.getState().planFleet("astar");
          useEditor.getState().planFleet("dijkstra");
          useEditor.getState().planFleet("reservation");
          useEditor.getState().planFleet("cbs");
          useEditor.getState().recordPerf({ label: "planner suite", ms: performance.now() - t0, detail: "Four planners on the current layout." });
        }}
      >
        Run planner comparison
      </button>
      <button
        onClick={async () => {
          try {
            const res = await fetch(`${API}/api/experiments/qlearning`, { method: "POST" });
            const body = await res.json();
            setOut(JSON.stringify(body, null, 2));
            useEditor.getState().log("Tabular Q-learning finished on the API. This is not a neural policy.", "info", "experiment");
          } catch {
            setOut("API not reachable. Start apps/api to run tabular Q-learning.");
          }
        }}
      >
        Run tabular Q-learning on API
      </button>
      <pre className="mini-pre">{out}</pre>
    </div>
  );
}

function TwinPanel() {
  const status = useEditor((s) => s.twinStatus);
  const note = useEditor((s) => s.twinNote);
  const sock = useRef<WebSocket | null>(null);
  return (
    <div className="tool-card">
      <p className="note">WebSocket telemetry to the local API. A disconnected badge stays disconnected. The ROS bridge in the API is simulated.</p>
      <div>Status: <strong>{status}</strong></div>
      <div className="note">{note}</div>
      <button
        onClick={() => {
          useEditor.getState().setTwin("connecting", "Opening socket…");
          const ws = new WebSocket(`${API.replace("http", "ws")}/ws/telemetry`);
          sock.current = ws;
          ws.onopen = () => useEditor.getState().setTwin("live", "Socket open. Publishing robot poses once per second.");
          ws.onerror = () => useEditor.getState().setTwin("error", "Socket failed.");
          ws.onclose = () => useEditor.getState().setTwin("off", "Socket closed.");
          window.setInterval(() => {
            if (ws.readyState !== WebSocket.OPEN) return;
            const robots = useEditor.getState().objects.filter((o) => o.robot).map((o) => ({
              id: o.id,
              name: o.name,
              x: o.position[0],
              z: o.position[2],
              battery: o.robot?.battery,
              status: o.robot?.status,
            }));
            ws.send(JSON.stringify({ type: "poses", robots, simulatedRos: true }));
          }, 1000);
        }}
      >
        Connect telemetry
      </button>
    </div>
  );
}

function Analytics() {
  const objects = useEditor((s) => s.objects);
  const robots = objects.filter((o) => o.robot);
  const distance = robots.reduce((s, r) => s + (r.robot?.distanceM ?? 0), 0);
  const done = robots.filter((r) => r.robot?.task === "complete").length;
  const zones = objects.filter((o) => o.kind.startsWith("zone") || o.kind === "restricted" || o.kind === "hazard");
  const occ = objects.filter((o) => o.kind.includes("rack") || o.kind === "shelving").length;
  return (
    <div className="tool-card">
      <Stat label="Robots" value={String(robots.length)} />
      <Stat label="Travelled" value={`${distance.toFixed(1)} m`} />
      <Stat label="Tasks complete" value={String(done)} />
      <Stat label="Mean battery" value={robots.length ? `${Math.round((robots.reduce((s, r) => s + (r.robot?.battery ?? 0), 0) / robots.length) * 100)}%` : "—"} />
      <Stat label="Rack locations" value={String(occ)} />
      <Stat label="Marked zone area" value={`${zones.reduce((s, z) => s + zoneArea(z), 0).toFixed(1)} m²`} />
      {robots.map((r) => (
        <div key={r.id} className="bar-row">
          <span>{r.name}</span>
          <div className="bar"><div style={{ width: `${Math.min(100, (r.robot?.distanceM ?? 0) * 4)}%` }} /></div>
        </div>
      ))}
      <button onClick={() => exportCsv()}>Export CSV</button>
      <button onClick={() => window.print()}>Print report</button>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return <div className="stat"><span>{label}</span><strong>{value}</strong></div>;
}

function exportCsv() {
  const rows = [["id", "name", "kind", "x", "z", "distance_m", "battery", "task"]];
  for (const o of useEditor.getState().objects) {
    rows.push([o.id, o.name, o.kind, String(o.position[0]), String(o.position[2]), String(o.robot?.distanceM ?? ""), String(o.robot?.battery ?? ""), o.robot?.task ?? ""]);
  }
  const blob = new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "robotwin-report.csv";
  a.click();
}

function Settings() {
  const name = useEditor((s) => s.userName);
  const role = useEditor((s) => s.role);
  const project = useEditor((s) => s.projectName);
  const bookmarks = useEditor((s) => s.bookmarks);
  const [vers, setVers] = useState(versions());
  return (
    <div className="tool-card">
      <label>Project<input value={project} onChange={(e) => useEditor.setState({ projectName: e.target.value })} /></label>
      <label>Operator<input value={name} onChange={(e) => useEditor.getState().setUser(e.target.value, role)} /></label>
      <label>Local role
        <select value={role} onChange={(e) => useEditor.getState().setUser(name, e.target.value as typeof role)}>
          <option value="viewer">viewer</option>
          <option value="editor">editor</option>
          <option value="admin">admin</option>
        </select>
      </label>
      <p className="note">The role is sent as a header to the development API. It is not authentication.</p>
      <button onClick={() => {
        useEditor.getState().addBookmark({ name: `View ${bookmarks.length + 1}`, position: [12, 8, 12], target: [0, 0, 0] });
      }}>Save camera bookmark</button>
      {bookmarks.map((b) => (
        <button key={b.id} onClick={() => useEditor.getState().goBookmark(b.id)}>{b.name}</button>
      ))}
      <button onClick={() => { useEditor.getState().saveLocal(); setVers(versions()); }}>Save version</button>
      <button onClick={() => useEditor.getState().restoreLatest()}>Restore latest version</button>
      <ul>{vers.map((v) => <li key={v.t}>{new Date(v.t).toLocaleString()} · {v.name}</li>)}</ul>
      <button onClick={() => void saveServer()}>Save to API</button>
    </div>
  );
}

async function saveServer() {
  const st = useEditor.getState();
  const data = st.serialize();
  const headers = { "Content-Type": "application/json", "X-RTX-Role": st.role, "X-RTX-User": st.userName };
  try {
    if (!st.serverProjectId) {
      const res = await fetch(`${API}/api/projects`, { method: "POST", headers, body: JSON.stringify({ name: data.name, document: data }) });
      if (!res.ok) throw new Error(await res.text());
      const body = (await res.json()) as { id: string };
      st.setServerId(body.id);
      st.log(`Created server project ${body.id}`, "info", "event");
    } else {
      const res = await fetch(`${API}/api/projects/${st.serverProjectId}`, { method: "PUT", headers, body: JSON.stringify({ name: data.name, document: data }) });
      if (!res.ok) throw new Error(await res.text());
      st.log("Updated server project", "info", "event");
    }
  } catch (err) {
    st.log(`API save failed: ${err instanceof Error ? err.message : "error"}`, "error", "warning");
  }
}

function Inspector() {
  const locale = useEditor((s) => s.locale);
  const selection = useEditor((s) => s.selection);
  const objects = useEditor((s) => s.objects);
  const walls = useEditor((s) => s.walls);
  const showLabels = useEditor((s) => s.showLabels);
  const showDim = useEditor((s) => s.showDimensions);
  const measure = useEditor((s) => s.measurePts);
  const closed = useEditor((s) => s.measureClosed);
  const summary = measureSummary(measure, closed);
  const one = selection.length === 1 ? selection[0] : null;
  const obj = one?.type === "object" ? objects.find((o) => o.id === one.id) : undefined;
  const wall = one?.type === "wall" ? walls.find((w) => w.id === one.id) : undefined;

  return (
    <aside className="right">
      <header className="panel-h">{t(locale, "inspector")}</header>
      <div className="inspector-actions">
        <button onClick={() => useEditor.getState().toggleLabels()}>{showLabels ? "Labels on" : "Labels off"}</button>
        <button onClick={() => useEditor.getState().toggleDimensions()}>{showDim ? "Dims on" : "Dims off"}</button>
        <button onClick={() => useEditor.getState().duplicateSelection()}><Copy size={14} /></button>
        <button onClick={() => useEditor.getState().toggleLock()}><Lock size={14} /></button>
        <button onClick={() => useEditor.getState().toggleVisible()}><Eye size={14} /></button>
        <button onClick={() => useEditor.getState().deleteSelection()}><Trash2 size={14} /></button>
        <button onClick={() => useEditor.getState().groupSelection()}>Group</button>
        <button onClick={() => useEditor.getState().ungroupSelection()}>Ungroup</button>
        <button onClick={() => useEditor.getState().alignSelection("x")}>Align X</button>
        <button onClick={() => useEditor.getState().alignSelection("z")}>Align Z</button>
      </div>
      {selection.length > 1 && <p className="note">{selection.length} selected</p>}
      {selection.length === 0 && <p className="note">{t(locale, "emptySel")}</p>}
      {measure.length > 0 && (
        <div className="tool-card">
          <div>Path {summary.length.toFixed(2)} m</div>
          <div>Area {summary.area.toFixed(2)} m² {closed ? "" : "(close with double-click)"}</div>
        </div>
      )}
      {obj && <ObjectForm id={obj.id} />}
      {wall && <WallForm id={wall.id} />}
    </aside>
  );
}

function ObjectForm({ id }: { id: string }) {
  const obj = useEditor((s) => s.objects.find((o) => o.id === id));
  if (!obj) return null;
  const setNum = (axis: 0 | 1 | 2, value: number, field: "position" | "rotation" | "scale") => {
    const next: [number, number, number] = [...obj[field]];
    next[axis] = field === "rotation" ? (value * Math.PI) / 180 : value;
    useEditor.getState().updateObject(obj.id, { [field]: next });
  };
  const w = obj.size.w * obj.scale[0];
  const d = obj.size.d * obj.scale[2];
  const h = obj.size.h * obj.scale[1];
  return (
    <div className="form" data-testid="inspector">
      <label>Name<input value={obj.name} onChange={(e) => useEditor.getState().updateObject(obj.id, { name: e.target.value })} /></label>
      <div className="kv"><span>ID</span><code>{obj.id}</code></div>
      <div className="kv"><span>Category</span><span>{obj.category}</span></div>
      <div className="kv"><span>Size</span><span>{w.toFixed(2)} × {d.toFixed(2)} × {h.toFixed(2)} m</span></div>
      <div className="kv"><span>Area</span><span>{(w * d).toFixed(2)} m²</span></div>
      <div className="kv"><span>Model</span><span>{obj.manufacturer} {obj.modelName}</span></div>
      <div className="kv"><span>Material</span><span>{obj.material}</span></div>
      <div className="kv"><span>Capacity</span><span>{obj.capacity || "—"}</span></div>
      <div className="kv"><span>Weight</span><span>{obj.weightKg == null ? "—" : `${obj.weightKg} kg`}</span></div>
      <div className="kv"><span>Status</span><span>{obj.robot?.status ?? obj.status}</span></div>
      <label>Colour<input type="color" value={toHex(obj.color)} onChange={(e) => useEditor.getState().updateObject(obj.id, { color: e.target.value })} /></label>
      <fieldset>
        <legend>Position m</legend>
        {(["X", "Y", "Z"] as const).map((label, i) => (
          <label key={label}>{label}<input type="number" step={0.1} value={round(obj.position[i])} onChange={(e) => setNum(i as 0 | 1 | 2, Number(e.target.value), "position")} /></label>
        ))}
      </fieldset>
      <fieldset>
        <legend>Rotation deg</legend>
        {(["X", "Y", "Z"] as const).map((label, i) => (
          <label key={label}>{label}<input type="number" step={1} value={round((obj.rotation[i] * 180) / Math.PI)} onChange={(e) => setNum(i as 0 | 1 | 2, Number(e.target.value), "rotation")} /></label>
        ))}
      </fieldset>
      {obj.robot && (
        <fieldset>
          <legend>Robot</legend>
          <div className="kv"><span>Speed</span><span>{obj.robot.speed} m/s</span></div>
          <div className="kv"><span>Battery</span><span>{Math.round(obj.robot.battery * 100)}%</span></div>
          <div className="kv"><span>Payload</span><span>{obj.robot.payloadKg}/{obj.robot.capacityKg} kg</span></div>
          <div className="kv"><span>Task</span><span>{obj.robot.task}</span></div>
          <div className="kv"><span>Distance</span><span>{obj.robot.distanceM.toFixed(1)} m</span></div>
          <p className="note">{obj.robot.constraints}</p>
          <label>Speed m/s<input type="number" step={0.1} value={obj.robot.speed} onChange={(e) => useEditor.getState().updateObject(obj.id, { robot: { ...obj.robot!, speed: Number(e.target.value) } })} /></label>
        </fieldset>
      )}
    </div>
  );
}

function WallForm({ id }: { id: string }) {
  const wall = useEditor((s) => s.walls.find((w) => w.id === id));
  if (!wall) return null;
  return (
    <div className="form">
      <label>Name<input value={wall.name} onChange={(e) => useEditor.getState().updateWall(wall.id, { name: e.target.value })} /></label>
      <div className="kv"><span>Length</span><span>{wallLength(wall).toFixed(2)} m</span></div>
      <label>Height<input type="number" step={0.1} value={wall.height} onChange={(e) => useEditor.getState().updateWall(wall.id, { height: Number(e.target.value) })} /></label>
      <label>Thickness<input type="number" step={0.05} value={wall.thickness} onChange={(e) => useEditor.getState().updateWall(wall.id, { thickness: Number(e.target.value) })} /></label>
      <label>Material
        <select value={wall.material} onChange={(e) => useEditor.getState().updateWall(wall.id, { material: e.target.value as typeof wall.material })}>
          {["concrete", "masonry", "metal", "glass", "partition"].map((m) => <option key={m}>{m}</option>)}
        </select>
      </label>
      <div className="kv"><span>Openings</span><span>{wall.openings.length}</span></div>
      <label>Start X<input type="number" step={0.1} value={round(wall.a[0])} onChange={(e) => useEditor.getState().updateWall(wall.id, { a: [Number(e.target.value), wall.a[1]] })} /></label>
      <label>Start Z<input type="number" step={0.1} value={round(wall.a[1])} onChange={(e) => useEditor.getState().updateWall(wall.id, { a: [wall.a[0], Number(e.target.value)] })} /></label>
      <label>End X<input type="number" step={0.1} value={round(wall.b[0])} onChange={(e) => useEditor.getState().updateWall(wall.id, { b: [Number(e.target.value), wall.b[1]] })} /></label>
      <label>End Z<input type="number" step={0.1} value={round(wall.b[1])} onChange={(e) => useEditor.getState().updateWall(wall.id, { b: [wall.b[0], Number(e.target.value)] })} /></label>
    </div>
  );
}

function Bottom() {
  const tab = useEditor((s) => s.bottomTab);
  const locale = useEditor((s) => s.locale);
  return (
    <section className="bottom">
      <div className="tabs">
        {TABS.map((id) => (
          <button key={id} className={tab === id ? "on" : ""} onClick={() => useEditor.getState().setBottom(id)}>{t(locale, id)}</button>
        ))}
      </div>
      <div className="bottom-body">
        {tab === "hierarchy" && <Hierarchy />}
        {tab === "timeline" && <Timeline />}
        {tab === "tasks" && <Tasks />}
        {tab === "console" && <Logs channel="console" />}
        {tab === "events" && <Logs channel="event" />}
        {tab === "warnings" && <Logs channel="warning" />}
        {tab === "performance" && <Perf />}
        {tab === "experiments" && <Experiments />}
      </div>
    </section>
  );
}

function Hierarchy() {
  const objects = useEditor((s) => s.objects);
  const walls = useEditor((s) => s.walls);
  const selection = useEditor((s) => s.selection);
  return (
    <ul className="tree">
      {walls.map((w) => (
        <li key={w.id} className={selection.some((s) => s.id === w.id) ? "sel" : ""} onClick={(e) => useEditor.getState().select({ type: "wall", id: w.id }, e.shiftKey ? "toggle" : "replace")}>
          {w.name} · {wallLength(w).toFixed(1)} m
        </li>
      ))}
      {objects.map((o) => (
        <li key={o.id} className={selection.some((s) => s.id === o.id) ? "sel" : ""} onClick={(e) => useEditor.getState().select({ type: "object", id: o.id }, e.shiftKey ? "toggle" : "replace")}>
          {o.visible ? "" : "hidden "}{o.locked ? "locked " : ""}{o.name}
          <small> {o.kind}</small>
        </li>
      ))}
    </ul>
  );
}

function Timeline() {
  const time = useEditor((s) => s.simTime);
  const status = useEditor((s) => s.simStatus);
  return <div className="note">Simulation clock {time.toFixed(1)} s · {status}. Replay is the current path from the start; use Reset then Run.</div>;
}

function Tasks() {
  const robots = useEditor((s) => s.objects.filter((o) => o.robot));
  return (
    <table>
      <thead><tr><th>Robot</th><th>Task</th><th>Status</th><th>Waypoint</th></tr></thead>
      <tbody>
        {robots.map((r) => (
          <tr key={r.id}><td>{r.name}</td><td>{r.robot?.task}</td><td>{r.robot?.status}</td><td>{r.robot?.pathIndex}/{Math.max(0, (r.robot?.path.length ?? 1) - 1)}</td></tr>
        ))}
      </tbody>
    </table>
  );
}

function Logs({ channel }: { channel: "console" | "event" | "warning" }) {
  const logs = useEditor((s) => s.logs.filter((l) => (channel === "console" ? true : l.channel === channel || (channel === "warning" && l.level !== "info"))));
  return (
    <ul className="logs">
      {logs.slice(-40).map((l) => <li key={l.id} className={l.level}>{new Date(l.t).toLocaleTimeString()} · {l.message}</li>)}
    </ul>
  );
}

function Perf() {
  const fps = useEditor((s) => s.fps);
  const perf = useEditor((s) => s.perf);
  return (
    <div>
      <p className="note">Viewport frame count over the last second: {fps ?? "sampling…"}. This is a live count in this browser, not a claimed 60 FPS target.</p>
      <ul>{perf.map((p, i) => <li key={i}>{p.label}: {p.ms.toFixed(1)} ms — {p.detail}</li>)}</ul>
    </div>
  );
}

function Experiments() {
  const rows = useEditor((s) => s.experiments);
  return (
    <table>
      <thead><tr><th>Algorithm</th><th>Solved</th><th>Expanded</th><th>Cost</th><th>ms</th><th>Note</th></tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id}><td>{r.algorithm}</td><td>{r.solved ? "yes" : "no"}</td><td>{r.expanded}</td><td>{r.cost}</td><td>{r.ms}</td><td>{r.note}</td></tr>
        ))}
      </tbody>
    </table>
  );
}

function round(n: number) {
  return Math.round(n * 100) / 100;
}

function toHex(color: string) {
  if (color.startsWith("#") && color.length === 7) return color;
  return "#d97706";
}
