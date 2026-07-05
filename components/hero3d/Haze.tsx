"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

/*
 * Gentle mist through the whole scene: three large additive billboards
 * with a radial-gradient alpha, drifting very slowly. Together with
 * scene fog they produce the atmospheric falloff of the reference frame.
 */

function makeHazeTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(158, 164, 180, 0.55)");
  grad.addColorStop(0.5, "rgba(140, 146, 162, 0.16)");
  grad.addColorStop(1, "rgba(130, 136, 152, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const SHEETS: { pos: [number, number, number]; scale: number; opacity: number; speed: number; color?: string }[] = [
  { pos: [-1.5, 1.2, -2.5], scale: 9, opacity: 0.05, speed: 0.05 },
  { pos: [1.8, -1.4, -3.2], scale: 12, opacity: 0.04, speed: 0.035 },
  { pos: [0.2, -0.2, -1.6], scale: 6.5, opacity: 0.035, speed: 0.07 },
  // Warm glow behind the artifact — the glass has something to refract.
  { pos: [-1.4, 1.3, -3.4], scale: 6, opacity: 0.22, speed: 0.03, color: "#B4703C" },
  { pos: [1.5, -1.1, -3.6], scale: 5, opacity: 0.12, speed: 0.04, color: "#7A2A1E" },
];

export default function Haze({ drift }: { drift: boolean }) {
  const texture = useMemo(() => makeHazeTexture(), []);
  const refs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame(({ clock }) => {
    if (!drift) return;
    const t = clock.getElapsedTime();
    SHEETS.forEach((s, i) => {
      const mesh = refs.current[i];
      if (!mesh) return;
      mesh.position.x = s.pos[0] + Math.sin(t * s.speed + i * 2.1) * 0.5;
      mesh.position.y = s.pos[1] + Math.cos(t * s.speed * 0.8 + i) * 0.3;
    });
  });

  return (
    <>
      {SHEETS.map((s, i) => (
        <mesh
          key={i}
          ref={(m) => {
            refs.current[i] = m;
          }}
          position={s.pos}
          scale={s.scale}
        >
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            map={texture}
            color={s.color ?? "#ffffff"}
            transparent
            opacity={s.opacity}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ))}
    </>
  );
}
