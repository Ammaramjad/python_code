import { Grid, Line, OrbitControls, PointerLockControls, TransformControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Group, Plane, Raycaster, Vector2, Vector3 } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { distPointSeg, segmentBlocked } from "../lib/geometry";
import { LEVEL_HEIGHT, type SceneObject, type Vec3 } from "../lib/types";
import { useEditor } from "../store/useEditor";
import { useCam } from "./cameraCmd";
import { AssetBody } from "./meshes";
import { WallBody } from "./walls";

export function Viewport() {
  const projection = useEditor((s) => s.projection);
  const [box, setBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={wrap}
      className="viewport"
      data-testid="viewport"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const kind = e.dataTransfer.getData("application/x-rtx");
        const rect = wrap.current?.getBoundingClientRect();
        if (!kind || !rect) return;
        const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        window.dispatchEvent(new CustomEvent("rtx-drop", { detail: { kind, ndcX, ndcY } }));
      }}
    >
      <Canvas
        key={projection}
        shadows
        orthographic={projection === "ortho"}
        camera={projection === "ortho" ? { zoom: 28, position: [16, 14, 16], near: 0.1, far: 200 } : { fov: 45, position: [16, 12, 16], near: 0.1, far: 250 }}
        dpr={[1, 1.75]}
      >
        <color attach="background" args={["#d5d8de"]} />
        <Suspense fallback={null}>
          <Scene onMarquee={setBox} wrap={wrap} />
        </Suspense>
      </Canvas>
      {box && <div className="marquee" style={{ left: box.x, top: box.y, width: box.w, height: box.h }} />}
      <WalkHint />
    </div>
  );
}

function WalkHint() {
  const walk = useEditor((s) => s.walk);
  const locale = useEditor((s) => s.locale);
  if (!walk) return null;
  return <div className="walk-hint">{locale === "zh" ? "點擊場景鎖定滑鼠。WASD 移動，Esc 離開。碰撞會擋住實牆。" : "Click the view to capture the mouse. WASD to walk, Esc to release. Solid walls block movement."}</div>;
}

function Scene({
  onMarquee,
  wrap,
}: {
  onMarquee: (b: { x: number; y: number; w: number; h: number } | null) => void;
  wrap: React.RefObject<HTMLDivElement | null>;
}) {
  const orbit = useRef<OrbitControlsImpl>(null);
  const objects = useEditor((s) => s.objects);
  const walls = useEditor((s) => s.walls);
  const selection = useEditor((s) => s.selection);
  const hover = useEditor((s) => s.hover);
  const showLabels = useEditor((s) => s.showLabels);
  const tool = useEditor((s) => s.tool);
  const walk = useEditor((s) => s.walk);
  const draft = useEditor((s) => s.wallDraft);
  const measure = useEditor((s) => s.measurePts);
  const conflicts = useEditor((s) => s.conflicts);
  const simRunning = useEditor((s) => s.simStatus) === "running";

  return (
    <>
      <hemisphereLight args={["#f8fafc", "#94a3b8", 0.85]} />
      <ambientLight intensity={0.35} />
      <directionalLight
        position={[18, 28, 12]}
        intensity={1.35}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={80}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
      />
      <Grid args={[80, 80]} cellSize={1} cellThickness={0.6} sectionSize={5} sectionThickness={1.1} cellColor="#b7bcc4" sectionColor="#8b93a0" fadeDistance={70} infiniteGrid position={[0, 0, 0]} />
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.01, 0]}
        receiveShadow
        userData={{ pick: "ground" }}
        onClick={(e) => {
          const p: [number, number] = [e.point.x, e.point.z];
          if (tool === "wall" || tool === "measure") {
            useEditor.getState().pointerGround(p, false);
            return;
          }
          if (tool === "select") useEditor.getState().clearSelection();
        }}
        onDoubleClick={() => {
          if (tool === "wall") useEditor.getState().pointerGround([0, 0], true);
          if (tool === "measure") useEditor.setState({ measureClosed: true });
        }}
      >
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial color="#c8ccd3" roughness={0.95} metalness={0} />
      </mesh>
      {walls.map((w) => (
        <group
          key={w.id}
          onClick={(e) => {
            e.stopPropagation();
            const st = useEditor.getState();
            if (st.tool === "opening") {
              const hit = distPointSeg(e.point.x, e.point.z, w.a, w.b);
              st.placeOpening(w.id, hit.s);
              return;
            }
            const additive = e.nativeEvent.shiftKey || e.nativeEvent.ctrlKey || e.nativeEvent.metaKey;
            st.select({ type: "wall", id: w.id }, additive ? "toggle" : "replace");
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            useEditor.getState().setHover({ type: "wall", id: w.id });
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            useEditor.getState().setHover(null);
            document.body.style.cursor = "default";
          }}
        >
          <WallBody wall={w} selected={selection.some((s) => s.type === "wall" && s.id === w.id)} hovered={hover?.type === "wall" && hover.id === w.id} />
        </group>
      ))}
      {objects.map((o) => (
        <Selectable key={o.id} obj={o} selected={selection.some((s) => s.type === "object" && s.id === o.id)} hovered={hover?.type === "object" && hover.id === o.id} showLabels={showLabels} orbit={orbit} simRunning={simRunning} single={selection.length === 1 && selection[0].type === "object" && selection[0].id === o.id} />
      ))}
      {objects
        .filter((o) => o.robot && o.robot.path.length > 1)
        .map((o) => (
          <Line key={`path-${o.id}`} points={o.robot!.path.map((p) => [p[0], 0.08, p[1]] as [number, number, number])} color="#0e7490" lineWidth={2} />
        ))}
      {conflicts.slice(-8).map((c, i) => (
        <mesh key={`cf${i}`} position={[c.x, 0.2, c.z]}>
          <sphereGeometry args={[0.18, 12, 12]} />
          <meshBasicMaterial color="#e11d48" />
        </mesh>
      ))}
      {draft.length > 0 && <Line points={draft.map((p) => [p[0], 0.05, p[1]] as [number, number, number])} color="#0e7490" />}
      {measure.length > 1 && <Line points={measure.map((p) => [p[0], 0.06, p[1]] as [number, number, number])} color="#b45309" />}
      <OrbitControls ref={orbit} makeDefault enabled={!walk} maxPolarAngle={Math.PI / 2.05} />
      <CameraRig orbit={orbit} />
      <Walker />
      <DropListener />
      <Marquee orbit={orbit} onMarquee={onMarquee} wrap={wrap} />
      <FpsProbe />
    </>
  );
}

function Selectable({
  obj,
  selected,
  hovered,
  showLabels,
  orbit,
  simRunning,
  single,
}: {
  obj: SceneObject;
  selected: boolean;
  hovered: boolean;
  showLabels: boolean;
  orbit: React.RefObject<OrbitControlsImpl | null>;
  simRunning: boolean;
  single: boolean;
}) {
  const ref = useRef<Group>(null);
  const drag = useRef(false);
  const [mounted, setMounted] = useState(false);
  const transformMode = useEditor((s) => s.transformMode);
  const space = useEditor((s) => s.space);
  const snap = useEditor((s) => s.snap);
  const snapSize = useEditor((s) => s.snapSize);
  const tool = useEditor((s) => s.tool);
  const showDimensions = useEditor((s) => s.showDimensions);
  useLayoutEffect(() => {
    setMounted(true);
    const g = ref.current;
    if (!g || drag.current) return;
    g.position.set(obj.position[0], obj.position[1] + obj.level * LEVEL_HEIGHT, obj.position[2]);
    g.rotation.set(obj.rotation[0], obj.rotation[1], obj.rotation[2]);
    g.scale.set(obj.scale[0], obj.scale[1], obj.scale[2]);
  }, [obj.position, obj.rotation, obj.scale, obj.level]);
  if (!obj.visible) return null;
  const showGizmo = single && selected && !obj.locked && tool === "select" && !simRunning;
  return (
    <>
      <group
        ref={ref}
        onClick={(e) => {
          e.stopPropagation();
          const st = useEditor.getState();
          if (st.tool === "wall" || st.tool === "measure" || st.tool === "opening") return;
          const additive = e.nativeEvent.shiftKey || e.nativeEvent.ctrlKey || e.nativeEvent.metaKey;
          st.select({ type: "object", id: obj.id }, additive ? "toggle" : "replace");
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          useEditor.getState().setHover({ type: "object", id: obj.id });
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          useEditor.getState().setHover(null);
          document.body.style.cursor = "default";
        }}
      >
        <AssetBody obj={obj} selected={selected} hovered={hovered} showLabel={showLabels} />
        {selected && showDimensions && (
          <Line
            points={[
              [-obj.size.w / 2, 0.05, obj.size.d / 2 + 0.15],
              [obj.size.w / 2, 0.05, obj.size.d / 2 + 0.15],
            ]}
            color="#0f766e"
          />
        )}
      </group>
      {showGizmo && mounted && ref.current && (
        <TransformControls
          object={ref.current}
          mode={transformMode}
          space={space}
          translationSnap={snap ? snapSize : null}
          rotationSnap={snap ? Math.PI / 12 : null}
          onMouseDown={() => {
            drag.current = true;
            if (orbit.current) orbit.current.enabled = false;
          }}
          onMouseUp={() => {
            drag.current = false;
            if (orbit.current) orbit.current.enabled = true;
            const g = ref.current;
            if (!g) return;
            const position: Vec3 = [g.position.x, g.position.y - obj.level * LEVEL_HEIGHT, g.position.z];
            useEditor.getState().commitTransform(obj.id, position, [g.rotation.x, g.rotation.y, g.rotation.z], [g.scale.x, g.scale.y, g.scale.z]);
          }}
        />
      )}
    </>
  );
}

function CameraRig({ orbit }: { orbit: React.RefObject<OrbitControlsImpl | null> }) {
  const cameraView = useEditor((s) => s.cameraView);
  const bookmarkId = useEditor((s) => s.activeBookmark);
  const camN = useCam((s) => s.n);
  const { camera, scene } = useThree();
  useEffect(() => {
    const presets: Record<string, [number, number, number]> = {
      iso: [18, 14, 18],
      top: [0.01, 42, 0.01],
      front: [0, 8, 28],
      rear: [0, 8, -28],
      left: [-28, 8, 0],
      right: [28, 8, 0],
      persp: [14, 8, 16],
    };
    const p = presets[cameraView] ?? presets.iso;
    camera.position.set(p[0], p[1], p[2]);
    orbit.current?.target.set(2, 0, 0);
    orbit.current?.update();
  }, [cameraView, camera, orbit]);
  useEffect(() => {
    if (!bookmarkId) return;
    const b = useEditor.getState().bookmarks.find((x) => x.id === bookmarkId);
    if (!b) return;
    camera.position.set(b.position[0], b.position[1], b.position[2]);
    orbit.current?.target.set(b.target[0], b.target[1], b.target[2]);
    orbit.current?.update();
  }, [bookmarkId, camera, orbit]);
  useEffect(() => {
    const cmd = useCam.getState().cmd;
    if (cmd === "reset") {
      camera.position.set(18, 14, 18);
      orbit.current?.target.set(2, 0, 0);
      orbit.current?.update();
    }
    if (cmd === "focus") {
      const sel = useEditor.getState().selection[0];
      if (!sel) return;
      if (sel.type === "object") {
        const o = useEditor.getState().objects.find((x) => x.id === sel.id);
        if (!o) return;
        orbit.current?.target.set(o.position[0], 1, o.position[2]);
        camera.position.set(o.position[0] + 6, 5, o.position[2] + 6);
      }
      orbit.current?.update();
    }
    if (cmd === "fit") {
      const box = new Vector3();
      let n = 0;
      scene.traverse((obj) => {
        if (obj.userData?.pick === "object" || obj.userData?.pick === "wall") {
          box.add(obj.getWorldPosition(new Vector3()));
          n++;
        }
      });
      if (n > 0) {
        box.multiplyScalar(1 / n);
        orbit.current?.target.copy(box);
        camera.position.set(box.x + 16, 12, box.z + 16);
        orbit.current?.update();
      }
    }
  }, [camN, camera, orbit, scene]);
  return null;
}

function Walker() {
  const enabled = useEditor((s) => s.walk);
  const { camera } = useThree();
  const keys = useRef({ w: false, a: false, s: false, d: false });
  const forward = useRef(new Vector3());
  const right = useRef(new Vector3());
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k in keys.current) keys.current[k as keyof typeof keys.current] = true;
    };
    const up = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k in keys.current) keys.current[k as keyof typeof keys.current] = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);
  useFrame((_, dt) => {
    if (!enabled) return;
    camera.getWorldDirection(forward.current);
    forward.current.y = 0;
    if (forward.current.lengthSq() < 1e-6) return;
    forward.current.normalize();
    right.current.crossVectors(forward.current, new Vector3(0, 1, 0));
    let mx = 0;
    let mz = 0;
    const k = keys.current;
    if (k.w) {
      mx += forward.current.x;
      mz += forward.current.z;
    }
    if (k.s) {
      mx -= forward.current.x;
      mz -= forward.current.z;
    }
    if (k.d) {
      mx += right.current.x;
      mz += right.current.z;
    }
    if (k.a) {
      mx -= right.current.x;
      mz -= right.current.z;
    }
    const len = Math.hypot(mx, mz);
    if (len < 1e-4) {
      camera.position.y = useEditor.getState().eyeHeight;
      return;
    }
    const step = 2.6 * Math.min(dt, 0.05);
    const nx = camera.position.x + (mx / len) * step;
    const nz = camera.position.z + (mz / len) * step;
    const blocked = segmentBlocked([camera.position.x, camera.position.z], [nx, nz], useEditor.getState().walls, 0.28);
    if (!blocked) {
      camera.position.x = nx;
      camera.position.z = nz;
    }
    camera.position.y = useEditor.getState().eyeHeight;
  });
  return enabled ? <PointerLockControls /> : null;
}

function DropListener() {
  const { camera } = useThree();
  useEffect(() => {
    const plane = new Plane(new Vector3(0, 1, 0), 0);
    const onDrop = (ev: Event) => {
      const detail = (ev as CustomEvent<{ kind: string; ndcX: number; ndcY: number }>).detail;
      const ray = new Raycaster();
      ray.setFromCamera(new Vector2(detail.ndcX, detail.ndcY), camera);
      const hit = new Vector3();
      if (!ray.ray.intersectPlane(plane, hit)) return;
      if (detail.kind === "production-line") useEditor.getState().addProductionLine([hit.x, hit.z]);
      else useEditor.getState().addKind(detail.kind, [hit.x, 0, hit.z]);
    };
    window.addEventListener("rtx-drop", onDrop);
    return () => window.removeEventListener("rtx-drop", onDrop);
  }, [camera]);
  return null;
}

function Marquee({
  onMarquee,
  wrap,
}: {
  orbit: React.RefObject<OrbitControlsImpl | null>;
  onMarquee: (b: { x: number; y: number; w: number; h: number } | null) => void;
  wrap: React.RefObject<HTMLDivElement | null>;
}) {
  const { camera, gl, scene } = useThree();
  useEffect(() => {
    const el = gl.domElement;
    let start: { x: number; y: number } | null = null;
    let active = false;
    const ray = new Raycaster();
    const down = (e: PointerEvent) => {
      if (useEditor.getState().tool !== "select" || e.button !== 0) return;
      const rect = el.getBoundingClientRect();
      const ndc = new Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hits = ray.intersectObjects(scene.children, true);
      const pick = hits[0]?.object.userData?.pick;
      if (pick && pick !== "ground") return;
      start = { x: e.clientX, y: e.clientY };
      active = true;
    };
    const move = (e: PointerEvent) => {
      if (!active || !start || !wrap.current) return;
      const rect = wrap.current.getBoundingClientRect();
      const x = Math.min(start.x, e.clientX) - rect.left;
      const y = Math.min(start.y, e.clientY) - rect.top;
      const w = Math.abs(e.clientX - start.x);
      const h = Math.abs(e.clientY - start.y);
      if (w + h < 6) return;
      onMarquee({ x, y, w, h });
    };
    const up = (e: PointerEvent) => {
      if (!active || !start) return;
      const w = Math.abs(e.clientX - start.x);
      const h = Math.abs(e.clientY - start.y);
      active = false;
      onMarquee(null);
      if (w < 6 && h < 6) {
        start = null;
        return;
      }
      const rect = el.getBoundingClientRect();
      const x0 = Math.min(start.x, e.clientX);
      const x1 = Math.max(start.x, e.clientX);
      const y0 = Math.min(start.y, e.clientY);
      const y1 = Math.max(start.y, e.clientY);
      const chosen = useEditor
        .getState()
        .objects.filter((o) => o.visible)
        .filter((o) => {
          const v = new Vector3(o.position[0], 0.5, o.position[2]).project(camera);
          const sx = (v.x * 0.5 + 0.5) * rect.width + rect.left;
          const sy = (-v.y * 0.5 + 0.5) * rect.height + rect.top;
          return sx >= x0 && sx <= x1 && sy >= y0 && sy <= y1;
        })
        .map((o) => ({ type: "object" as const, id: o.id }));
      useEditor.getState().boxSelect(chosen);
      start = null;
    };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [camera, gl, scene, onMarquee, wrap]);
  return null;
}

function FpsProbe() {
  const frames = useRef<number[]>([]);
  const last = useRef(0);
  useFrame(() => {
    const now = performance.now();
    frames.current.push(now);
    if (now - last.current < 500) return;
    last.current = now;
    const cutoff = now - 1000;
    frames.current = frames.current.filter((t) => t >= cutoff);
    useEditor.getState().setFps(frames.current.length);
  });
  return null;
}
