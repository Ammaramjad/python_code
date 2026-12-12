import { useMemo } from "react";
import { wallAngle, wallLength, wallMid, wallSolids } from "../lib/geometry";
import type { Wall } from "../lib/types";
import { LEVEL_HEIGHT } from "../lib/types";

export function WallBody({ wall, selected, hovered }: { wall: Wall; selected: boolean; hovered: boolean }) {
  const solids = useMemo(() => wallSolids(wall), [wall]);
  const mid = wallMid(wall);
  const ang = wallAngle(wall);
  const len = wallLength(wall);
  const glass = wall.material === "glass" || wall.material === "partition";
  return (
    <group position={[mid[0], wall.level * LEVEL_HEIGHT, mid[1]]} rotation={[0, ang, 0]} visible={wall.visible}>
      {solids.map((s) => (
        <mesh key={s.key} position={[s.cx, s.cy, s.cz]} castShadow receiveShadow userData={{ pick: "wall", id: wall.id }}>
          <boxGeometry args={[s.sx, s.sy, s.sz]} />
          <meshStandardMaterial
            color={selected ? "#cffafe" : hovered ? "#f1f5f9" : wall.color}
            transparent={glass}
            opacity={glass ? 0.35 : 1}
            roughness={glass ? 0.05 : 0.85}
            metalness={glass ? 0.1 : 0.02}
          />
        </mesh>
      ))}
      {wall.openings.map((op) => {
        const leafW = op.kind === "double-door" ? op.width / 2 : Math.min(op.width, 1.1);
        const x = op.s - len / 2;
        const y = op.sill + op.height / 2;
        const ajar = op.kind.includes("door") || op.kind === "emergency" || op.kind === "roller" ? 0.5 : 0;
        return (
          <group key={op.id} position={[x, y, 0]}>
            {op.kind === "window" || op.kind === "partition" || op.kind === "glass-door" ? (
              <mesh position={[0, 0, 0]}>
                <boxGeometry args={[op.width * 0.92, op.height * 0.9, 0.02]} />
                <meshStandardMaterial color="#bae6fd" transparent opacity={0.35} roughness={0.05} />
              </mesh>
            ) : null}
            {op.kind !== "window" && (
              <mesh position={[leafW / 2, 0, 0.04]} rotation={[0, ajar, 0]}>
                <boxGeometry args={[leafW * 0.92, op.height * 0.96, 0.04]} />
                <meshStandardMaterial color={op.kind === "emergency" ? "#166534" : "#78716c"} />
              </mesh>
            )}
          </group>
        );
      })}
      {selected && (
        <mesh position={[0, wall.height / 2, 0]}>
          <boxGeometry args={[len + 0.05, wall.height + 0.05, wall.thickness + 0.08]} />
          <meshBasicMaterial color="#0891b2" transparent opacity={0.12} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}
