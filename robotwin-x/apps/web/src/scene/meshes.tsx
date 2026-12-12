import { Edges, Html, useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { InstancedMesh, Object3D, Vector3 } from "three";
import type { SceneObject } from "../lib/types";

type Part = {
  g: "box" | "cyl";
  args: [number, number, number] | [number, number, number, number];
  p: [number, number, number];
  r?: [number, number, number];
  c: string;
  m?: number;
  ro?: number;
};

function rack(w: number, d: number, h: number, beam: string, levels: number): Part[] {
  const parts: Part[] = [];
  const t = 0.07;
  const posts: [number, number][] = [
    [-w / 2 + t, d / 2 - t],
    [w / 2 - t, d / 2 - t],
    [-w / 2 + t, -d / 2 + t],
    [w / 2 - t, -d / 2 + t],
  ];
  for (const [x, z] of posts) parts.push({ g: "box", args: [t, h, t], p: [x, h / 2, z], c: "#475569", m: 0.7, ro: 0.35 });
  for (let i = 1; i <= levels; i++) {
    const y = (h * i) / (levels + 0.4);
    parts.push({ g: "box", args: [w - 0.12, 0.09, 0.07], p: [0, y, d / 2 - 0.1], c: beam, m: 0.4, ro: 0.45 });
    parts.push({ g: "box", args: [w - 0.12, 0.09, 0.07], p: [0, y, -d / 2 + 0.1], c: beam, m: 0.4, ro: 0.45 });
    parts.push({ g: "box", args: [w - 0.25, 0.03, d - 0.28], p: [0, y - 0.04, 0], c: "#94a3b8", m: 0.5, ro: 0.4 });
    if (i === 1) parts.push({ g: "box", args: [1.1, 0.12, 0.75], p: [-0.3, y + 0.08, 0], c: "#c4a574", ro: 0.8 });
  }
  return parts;
}

export function partsFor(obj: SceneObject, lod: "high" | "low"): Part[] {
  const { w, d, h } = obj.size;
  const c = obj.color;
  if (lod === "low") return [{ g: "box", args: [w, h, d], p: [0, h / 2, 0], c, ro: 0.7 }];
  switch (obj.kind) {
    case "pallet-rack":
      return rack(w, d, h, c, 4);
    case "double-deep":
      return rack(w, d, h, c, 4);
    case "drive-in":
      return rack(w, d, h, c, 3);
    case "cantilever": {
      const parts: Part[] = [{ g: "box", args: [0.12, h, 0.16], p: [-w / 2 + 0.2, h / 2, 0], c: "#334155", m: 0.6, ro: 0.4 }];
      parts.push({ g: "box", args: [0.12, h, 0.16], p: [w / 2 - 0.2, h / 2, 0], c: "#334155", m: 0.6, ro: 0.4 });
      for (let i = 1; i <= 4; i++) {
        const y = (h * i) / 5;
        parts.push({ g: "box", args: [w - 0.3, 0.06, 0.9], p: [0, y, 0.15], c, m: 0.4, ro: 0.4 });
      }
      return parts;
    }
    case "shelving":
    case "bin-shelf":
      return rack(w, d, h, c, obj.kind === "bin-shelf" ? 6 : 5);
    case "asrs":
      return [
        { g: "box", args: [w, h, 0.08], p: [0, h / 2, d / 2], c: "#1e3a8a", m: 0.4, ro: 0.4 },
        { g: "box", args: [w, h, 0.08], p: [0, h / 2, -d / 2], c: "#1e3a8a", m: 0.4, ro: 0.4 },
        { g: "box", args: [0.08, h, d], p: [-w / 2, h / 2, 0], c: "#93c5fd" },
        { g: "box", args: [0.08, h, d], p: [w / 2, h / 2, 0], c: "#93c5fd" },
        { g: "box", args: [0.35, 0.4, 0.5], p: [0, 1.2, 0], c: "#fbbf24", m: 0.5, ro: 0.3 },
      ];
    case "pallet":
      return [
        { g: "box", args: [w, 0.03, d], p: [0, 0.12, 0], c },
        { g: "box", args: [0.1, 0.1, d], p: [-w / 2 + 0.12, 0.05, 0], c: "#a07a45" },
        { g: "box", args: [0.1, 0.1, d], p: [0, 0.05, 0], c: "#a07a45" },
        { g: "box", args: [0.1, 0.1, d], p: [w / 2 - 0.12, 0.05, 0], c: "#a07a45" },
      ];
    case "carton":
      return [{ g: "box", args: [w, h, d], p: [0, h / 2, 0], c, ro: 0.9 }];
    case "container":
      return [
        { g: "box", args: [w * 0.85, h * 0.75, d * 0.85], p: [0, h * 0.45, 0], c: "#f8fafc", ro: 0.4 },
        { g: "box", args: [0.04, h, 0.04], p: [-w / 2, h / 2, d / 2], c: "#64748b", m: 0.8, ro: 0.3 },
        { g: "box", args: [0.04, h, 0.04], p: [w / 2, h / 2, d / 2], c: "#64748b", m: 0.8, ro: 0.3 },
        { g: "box", args: [0.04, h, 0.04], p: [-w / 2, h / 2, -d / 2], c: "#64748b", m: 0.8, ro: 0.3 },
        { g: "box", args: [0.04, h, 0.04], p: [w / 2, h / 2, -d / 2], c: "#64748b", m: 0.8, ro: 0.3 },
      ];
    case "belt":
    case "roller":
    case "line":
      return [
        { g: "box", args: [w, 0.08, d], p: [0, h - 0.1, 0], c: obj.kind === "belt" ? "#111827" : "#64748b", ro: 0.6 },
        { g: "box", args: [0.08, h, 0.08], p: [-w / 2 + 0.08, h / 2, d / 2 - 0.06], c: "#334155", m: 0.6, ro: 0.4 },
        { g: "box", args: [0.08, h, 0.08], p: [w / 2 - 0.08, h / 2, d / 2 - 0.06], c: "#334155", m: 0.6, ro: 0.4 },
        { g: "box", args: [0.08, h, 0.08], p: [-w / 2 + 0.08, h / 2, -d / 2 + 0.06], c: "#334155", m: 0.6, ro: 0.4 },
        { g: "box", args: [0.08, h, 0.08], p: [w / 2 - 0.08, h / 2, -d / 2 + 0.06], c: "#334155", m: 0.6, ro: 0.4 },
        { g: "box", args: [w, 0.06, 0.08], p: [0, 0.2, d / 2 - 0.04], c },
      ];
    case "sorter":
      return [
        { g: "box", args: [w, 0.2, d], p: [0, h * 0.6, 0], c: "#0f172a" },
        { g: "box", args: [0.5, 0.12, d * 0.7], p: [0.4, h * 0.75, 0], c: "#f59e0b" },
      ];
    case "lift":
      return [
        { g: "box", args: [0.1, h, 0.1], p: [-w / 2 + 0.15, h / 2, 0], c },
        { g: "box", args: [0.1, h, 0.1], p: [w / 2 - 0.15, h / 2, 0], c },
        { g: "box", args: [w * 0.7, 0.12, d * 0.7], p: [0, 1.1, 0], c: "#f8fafc" },
      ];
    case "forklift":
      return [
        { g: "box", args: [1.1, 0.45, 0.9], p: [-0.15, 0.55, 0], c, m: 0.3, ro: 0.45 },
        { g: "box", args: [0.55, 0.4, 0.85], p: [-0.7, 0.7, 0], c: "#1f2937", m: 0.2, ro: 0.6 },
        { g: "box", args: [0.08, 1.7, 0.7], p: [0.55, 1.15, 0], c: "#334155", m: 0.7, ro: 0.3 },
        { g: "box", args: [0.7, 0.04, 0.1], p: [0.9, 0.18, 0.18], c: "#111827", m: 0.8, ro: 0.3 },
        { g: "box", args: [0.7, 0.04, 0.1], p: [0.9, 0.18, -0.18], c: "#111827", m: 0.8, ro: 0.3 },
        { g: "cyl", args: [0.22, 0.22, 0.16, 16], p: [0.25, 0.22, 0.48], r: [Math.PI / 2, 0, 0], c: "#111827" },
        { g: "cyl", args: [0.22, 0.22, 0.16, 16], p: [0.25, 0.22, -0.48], r: [Math.PI / 2, 0, 0], c: "#111827" },
        { g: "cyl", args: [0.16, 0.16, 0.14, 16], p: [-0.7, 0.16, 0.42], r: [Math.PI / 2, 0, 0], c: "#111827" },
        { g: "cyl", args: [0.16, 0.16, 0.14, 16], p: [-0.7, 0.16, -0.42], r: [Math.PI / 2, 0, 0], c: "#111827" },
        { g: "box", args: [0.45, 0.4, 0.7], p: [-0.05, 1.15, 0], c: "#bae6fd", ro: 0.15 },
      ];
    case "pallet-jack":
      return [
        { g: "box", args: [0.9, 0.06, 0.16], p: [0.15, 0.12, 0.14], c },
        { g: "box", args: [0.9, 0.06, 0.16], p: [0.15, 0.12, -0.14], c },
        { g: "box", args: [0.25, 0.35, 0.4], p: [-0.5, 0.4, 0], c: "#111827" },
        { g: "cyl", args: [0.08, 0.08, 0.06, 12], p: [0.45, 0.08, 0.2], r: [Math.PI / 2, 0, 0], c: "#111827" },
        { g: "cyl", args: [0.08, 0.08, 0.06, 12], p: [0.45, 0.08, -0.2], r: [Math.PI / 2, 0, 0], c: "#111827" },
      ];
    case "amr":
      return [
        { g: "box", args: [w, 0.18, d], p: [0, 0.16, 0], c, m: 0.2, ro: 0.45 },
        { g: "cyl", args: [0.12, 0.12, 0.08, 20], p: [0, 0.32, 0], c: "#111827", m: 0.6, ro: 0.2 },
        { g: "box", args: [0.35, 0.06, 0.2], p: [0.15, 0.3, 0], c: "#e2e8f0" },
        { g: "cyl", args: [0.08, 0.08, 0.06, 12], p: [0.28, 0.08, 0.28], r: [Math.PI / 2, 0, 0], c: "#0f172a" },
        { g: "cyl", args: [0.08, 0.08, 0.06, 12], p: [0.28, 0.08, -0.28], r: [Math.PI / 2, 0, 0], c: "#0f172a" },
        { g: "cyl", args: [0.08, 0.08, 0.06, 12], p: [-0.28, 0.08, 0.28], r: [Math.PI / 2, 0, 0], c: "#0f172a" },
        { g: "cyl", args: [0.08, 0.08, 0.06, 12], p: [-0.28, 0.08, -0.28], r: [Math.PI / 2, 0, 0], c: "#0f172a" },
      ];
    case "agv":
      return [
        { g: "box", args: [w, 0.28, d], p: [0, 0.22, 0], c, m: 0.3, ro: 0.4 },
        { g: "box", args: [w * 0.7, 0.06, 0.08], p: [0, 0.4, 0], c: "#facc15" },
        { g: "cyl", args: [0.12, 0.12, 0.08, 14], p: [0.4, 0.12, 0.34], r: [Math.PI / 2, 0, 0], c: "#111827" },
        { g: "cyl", args: [0.12, 0.12, 0.08, 14], p: [0.4, 0.12, -0.34], r: [Math.PI / 2, 0, 0], c: "#111827" },
        { g: "cyl", args: [0.12, 0.12, 0.08, 14], p: [-0.4, 0.12, 0.34], r: [Math.PI / 2, 0, 0], c: "#111827" },
        { g: "cyl", args: [0.12, 0.12, 0.08, 14], p: [-0.4, 0.12, -0.34], r: [Math.PI / 2, 0, 0], c: "#111827" },
      ];
    case "arm":
      return [
        { g: "cyl", args: [0.22, 0.22, 0.18, 20], p: [0, 0.1, 0], c: "#334155", m: 0.7, ro: 0.3 },
        { g: "box", args: [0.16, 0.7, 0.16], p: [0.05, 0.55, 0], c, m: 0.6, ro: 0.35 },
        { g: "box", args: [0.5, 0.12, 0.12], p: [0.3, 0.95, 0], c: "#fbbf24", m: 0.6, ro: 0.35 },
        { g: "box", args: [0.35, 0.08, 0.08], p: [0.65, 0.78, 0], c: "#fb923c", m: 0.5, ro: 0.4 },
      ];
    case "pick":
    case "pack":
    case "assembly":
    case "qc":
    case "maintenance":
      return [
        { g: "box", args: [w, 0.06, d], p: [0, h * 0.72, 0], c: "#f8fafc", ro: 0.5 },
        { g: "box", args: [0.06, h * 0.72, 0.06], p: [-w / 2 + 0.08, h * 0.36, d / 2 - 0.08], c: "#334155" },
        { g: "box", args: [0.06, h * 0.72, 0.06], p: [w / 2 - 0.08, h * 0.36, d / 2 - 0.08], c: "#334155" },
        { g: "box", args: [0.06, h * 0.72, 0.06], p: [-w / 2 + 0.08, h * 0.36, -d / 2 + 0.08], c: "#334155" },
        { g: "box", args: [0.06, h * 0.72, 0.06], p: [w / 2 - 0.08, h * 0.36, -d / 2 + 0.08], c: "#334155" },
        { g: "box", args: [0.4, 0.25, 0.08], p: [0, h * 0.9, -d / 2 + 0.05], c },
      ];
    case "dock":
      return [
        { g: "box", args: [w, 1.05, d], p: [0, 0.55, 0], c: "#a8a29e", ro: 0.85 },
        { g: "box", args: [w * 0.7, 0.18, 0.2], p: [0, 0.7, d / 2], c: "#111827" },
        { g: "box", args: [0.15, 0.4, 0.2], p: [-w / 2 + 0.2, 1.15, d / 2 - 0.1], c: "#facc15" },
        { g: "box", args: [0.15, 0.4, 0.2], p: [w / 2 - 0.2, 1.15, d / 2 - 0.1], c: "#facc15" },
      ];
    case "charger":
      return [
        { g: "box", args: [w, h, 0.25], p: [0, h / 2, 0], c, m: 0.2, ro: 0.5 },
        { g: "box", args: [0.2, 0.15, 0.1], p: [0, 0.7, 0.16], c: "#111827" },
      ];
    case "barrier":
      return [
        { g: "box", args: [0.08, h, 0.08], p: [-w / 2 + 0.08, h / 2, 0], c: "#ca8a04" },
        { g: "box", args: [0.08, h, 0.08], p: [w / 2 - 0.08, h / 2, 0], c: "#ca8a04" },
        { g: "box", args: [w, 0.08, 0.06], p: [0, h * 0.75, 0], c },
        { g: "box", args: [w, 0.08, 0.06], p: [0, h * 0.4, 0], c },
      ];
    case "extinguisher":
      return [
        { g: "cyl", args: [0.1, 0.1, 0.5, 16], p: [0, 0.35, 0], c },
        { g: "box", args: [0.08, 0.12, 0.06], p: [0, 0.66, 0], c: "#111827" },
      ];
    case "sign":
    case "exit-sign":
      return [
        { g: "box", args: [0.04, h, 0.04], p: [0, h / 2, 0], c: "#64748b" },
        { g: "box", args: [0.36, 0.22, 0.03], p: [0, h, 0], c: obj.kind === "exit-sign" ? "#16a34a" : "#facc15" },
      ];
    case "cnc":
      return [
        { g: "box", args: [w, h * 0.75, d], p: [0, h * 0.4, 0], c, m: 0.5, ro: 0.35 },
        { g: "box", args: [w * 0.45, h * 0.35, 0.04], p: [w * 0.15, h * 0.55, d / 2], c: "#7dd3fc", ro: 0.05 },
        { g: "box", args: [0.2, 0.5, 0.2], p: [0, h * 0.55, 0], c: "#334155", m: 0.8, ro: 0.2 },
      ];
    case "desk":
    case "meeting":
    case "reception":
      return [
        { g: "box", args: [w, 0.05, d], p: [0, h - 0.04, 0], c, ro: 0.55 },
        { g: "box", args: [0.06, h - 0.05, 0.06], p: [-w / 2 + 0.08, (h - 0.05) / 2, d / 2 - 0.08], c: "#44403c" },
        { g: "box", args: [0.06, h - 0.05, 0.06], p: [w / 2 - 0.08, (h - 0.05) / 2, d / 2 - 0.08], c: "#44403c" },
        { g: "box", args: [0.06, h - 0.05, 0.06], p: [-w / 2 + 0.08, (h - 0.05) / 2, -d / 2 + 0.08], c: "#44403c" },
        { g: "box", args: [0.06, h - 0.05, 0.06], p: [w / 2 - 0.08, (h - 0.05) / 2, -d / 2 + 0.08], c: "#44403c" },
      ];
    case "chair":
      return [
        { g: "box", args: [0.46, 0.06, 0.46], p: [0, 0.46, 0], c: "#1f2937" },
        { g: "box", args: [0.46, 0.4, 0.06], p: [0, 0.75, -0.2], c: "#1f2937" },
        { g: "cyl", args: [0.04, 0.04, 0.28, 10], p: [0, 0.28, 0], c: "#94a3b8", m: 0.8, ro: 0.3 },
        { g: "cyl", args: [0.18, 0.18, 0.04, 16], p: [0, 0.08, 0], c: "#111827" },
      ];
    case "cabinet":
      return [
        { g: "box", args: [w, h, d], p: [0, h / 2, 0], c, ro: 0.6 },
        { g: "box", args: [0.01, h * 0.8, 0.02], p: [0, h / 2, d / 2], c: "#a8a29e" },
      ];
    case "column":
      return [{ g: "box", args: [w, h, d], p: [0, h / 2, 0], c, ro: 0.85 }];
    case "slab":
    case "tile":
    case "ceiling":
    case "roof":
    case "mezzanine":
    case "platform":
      return [{ g: "box", args: [w, h, d], p: [0, obj.kind === "ceiling" ? 0 : h / 2, 0], c, m: obj.kind === "platform" || obj.kind === "roof" ? 0.6 : 0.05, ro: 0.8 }];
    default:
      if (obj.size.h < 0.12) return [{ g: "box", args: [w, Math.max(h, 0.02), d], p: [0, 0.02, 0], c, ro: 0.5 }];
      return [
        { g: "box", args: [w, h * 0.7, d], p: [0, h * 0.4, 0], c, ro: 0.55 },
        { g: "box", args: [w * 0.2, h * 0.2, d * 0.2], p: [0, h * 0.85, 0], c: "#334155" },
      ];
  }
}

function Rollers({ obj }: { obj: SceneObject }) {
  const ref = useRef<InstancedMesh>(null);
  const count = obj.kind === "roller" || obj.kind === "line" ? 14 : 0;
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh || count === 0) return;
    const dummy = new Object3D();
    for (let i = 0; i < count; i++) {
      const x = -obj.size.w / 2 + 0.2 + ((obj.size.w - 0.4) * i) / (count - 1);
      dummy.position.set(x, obj.size.h - 0.12, 0);
      dummy.rotation.set(0, 0, Math.PI / 2);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [count, obj.size.w, obj.size.h]);
  if (!count) return null;
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} castShadow>
      <cylinderGeometry args={[0.045, 0.045, obj.size.d * 0.82, 10]} />
      <meshStandardMaterial color="#cbd5e1" metalness={0.75} roughness={0.25} />
    </instancedMesh>
  );
}

function Imported({ url }: { url: string }) {
  const gltf = useGLTF(url);
  const scene = useMemo(() => gltf.scene.clone(true), [gltf.scene]);
  return <primitive object={scene} />;
}

export function AssetBody({
  obj,
  selected,
  hovered,
  showLabel,
}: {
  obj: SceneObject;
  selected: boolean;
  hovered: boolean;
  showLabel: boolean;
}) {
  const group = useRef<Object3D>(null);
  const [lod, setLod] = useState<"high" | "low">("high");
  const parts = useMemo(() => partsFor(obj, lod), [obj, lod]);
  const { w, d, h } = obj.size;
  return (
    <group
      ref={(node) => {
        group.current = node;
      }}
      onUpdate={(self) => {
        // Distance LOD is applied by the parent via a prop-less check in useFrame on the viewport.
        void self;
      }}
    >
      <LodProbe onChange={setLod} />
      {obj.importUrl ? (
        <Imported url={obj.importUrl} />
      ) : (
        parts.map((part, i) =>
          part.g === "box" ? (
            <mesh key={i} position={part.p} rotation={part.r} castShadow receiveShadow>
              <boxGeometry args={part.args as [number, number, number]} />
              <meshStandardMaterial color={part.c} metalness={part.m ?? 0.05} roughness={part.ro ?? 0.6} />
            </mesh>
          ) : (
            <mesh key={i} position={part.p} rotation={part.r ?? [0, 0, 0]} castShadow>
              <cylinderGeometry args={part.args as [number, number, number, number]} />
              <meshStandardMaterial color={part.c} metalness={part.m ?? 0.2} roughness={part.ro ?? 0.45} />
            </mesh>
          ),
        )
      )}
      <Rollers obj={obj} />
      {(selected || hovered) && (
        <mesh position={[0, h / 2, 0]}>
          <boxGeometry args={[w * 1.03, h * 1.03 + 0.02, d * 1.03]} />
          <meshBasicMaterial color={selected ? "#0891b2" : "#64748b"} transparent opacity={selected ? 0.14 : 0.06} depthWrite={false} />
          <Edges color={selected ? "#0891b2" : "#94a3b8"} />
        </mesh>
      )}
      {(showLabel || selected) && (
        <Html position={[0, h + 0.3, 0]} center distanceFactor={14} style={{ pointerEvents: "none" }}>
          <div className="float-tag">{obj.name}</div>
        </Html>
      )}
    </group>
  );
}

const lodTmp = new Vector3();

function LodProbe({ onChange }: { onChange: (lod: "high" | "low") => void }) {
  const ref = useRef<Object3D>(null);
  const current = useRef<"high" | "low">("high");
  const camera = useThree((s) => s.camera);
  useFrame(() => {
    const node = ref.current;
    if (!node) return;
    const d = camera.position.distanceTo(node.getWorldPosition(lodTmp));
    const next = d > 32 ? "low" : "high";
    if (next !== current.current) {
      current.current = next;
      onChange(next);
    }
  });
  return <object3D ref={ref} />;
}
