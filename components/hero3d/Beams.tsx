"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { intro, rig, stage } from "./introState";
import { scene as palette } from "./palette";

/*
 * Stage 1: broad warm shaft from upper-left (soft volumetric cone).
 * Stage 2: the red laser pierces the glass and lands ON THE SPHERE —
 * it keeps pouring light into it for the whole ember-charge stretch of
 * the scroll, and switches off a breath before the explosion.
 *
 * Laser anatomy (realistic look without postprocessing bloom):
 *   white-hot core → tight colored halo → wide faint fog sheath,
 *   all attenuating along the path, halo shimmering slightly, and a
 *   two-layer glint (hot core + colored corona) where the beam lands.
 * The beam renders without depth testing, so it stays visible through
 * the smoked glass on its way to the core.
 */

function makeGlowTexture() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255,255,255,0.9)");
  g.addColorStop(0.35, "rgba(255,255,255,0.25)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

/** Alpha falls off along the beam — bright at the source, softer at impact. */
function makeBeamTexture() {
  const w = 4;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createLinearGradient(0, h, 0, 0); // v=0 (source) -> v=1 (impact)
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.6, "rgba(255,255,255,0.72)");
  g.addColorStop(0.97, "rgba(255,255,255,0.5)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  return new THREE.CanvasTexture(canvas);
}

const UP = new THREE.Vector3(0, 1, 0);

const LAYERS = [
  { radius: 0.006, opacity: 1.0, white: true }, // hot core
  { radius: 0.024, opacity: 0.4, white: false }, // tight halo
  { radius: 0.085, opacity: 0.05, white: false }, // fog sheath
];

function Laser({
  from,
  to,
  color,
  level,
}: {
  from: [number, number, number];
  to: [number, number, number];
  color: string;
  level: () => number;
}) {
  const glow = useMemo(() => makeGlowTexture(), []);
  const beamTex = useMemo(() => makeBeamTexture(), []);
  const group = useRef<THREE.Group>(null);
  const mats = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const glintCore = useRef<THREE.Sprite>(null);
  const glintHalo = useRef<THREE.Sprite>(null);

  const { quat, length } = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const dir = b.clone().sub(a);
    const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize());
    return { quat: q, length: dir.length() };
  }, [from, to]);

  useFrame(({ clock }) => {
    const v = level();
    const t = clock.getElapsedTime();
    if (group.current) {
      group.current.scale.y = Math.max(v * length, 0.001);
      group.current.visible = v > 0.005;
    }
    // Halo layers shimmer slightly, like a beam cutting through mist.
    const shimmer = 1 + Math.sin(t * 13.1) * 0.06 + Math.sin(t * 7.7 + 1.4) * 0.04;
    mats.current.forEach((m, i) => {
      if (!m) return;
      const base = LAYERS[i].opacity;
      m.opacity = Math.min(1, base * v * (i === 0 ? 1 : shimmer));
    });
    const hit = stage(v, 0.82, 1);
    const flicker = 1 + Math.sin(t * 9.3) * 0.05 + Math.sin(t * 23.7) * 0.03;
    if (glintCore.current) {
      glintCore.current.scale.setScalar(0.1 * hit * flicker);
      (glintCore.current.material as THREE.SpriteMaterial).opacity = 0.9 * hit;
    }
    if (glintHalo.current) {
      glintHalo.current.scale.setScalar(0.42 * hit * flicker);
      (glintHalo.current.material as THREE.SpriteMaterial).opacity = 0.35 * hit;
    }
  });

  return (
    <>
      <group ref={group} position={from} quaternion={quat}>
        {LAYERS.map((layer, i) => (
          <mesh key={i} position={[0, 0.5, 0]}>
            <cylinderGeometry args={[layer.radius, layer.radius, 1, 10, 1, true]} />
            <meshBasicMaterial
              ref={(m) => {
                mats.current[i] = m;
              }}
              map={beamTex}
              color={layer.white ? "#ffffff" : color}
              transparent
              opacity={0}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              depthTest={false}
              side={THREE.DoubleSide}
              toneMapped={false}
            />
          </mesh>
        ))}
      </group>
      <sprite ref={glintHalo} position={to} scale={0}>
        <spriteMaterial
          map={glow}
          color={color}
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          depthTest={false}
          toneMapped={false}
        />
      </sprite>
      <sprite ref={glintCore} position={to} scale={0}>
        <spriteMaterial
          map={glow}
          color="#ffffff"
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          depthTest={false}
          toneMapped={false}
        />
      </sprite>
    </>
  );
}

/** Soft warm shaft — stage 1. A cone of light, not a laser. */
function WarmShaft() {
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(() => {
    if (mat.current) mat.current.opacity = 0.016 * rig.b1;
  });
  // From upper-left-behind, aimed at the cluster core.
  const quat = useMemo(() => {
    const dir = new THREE.Vector3(0, 0.1, 0.2).sub(new THREE.Vector3(-4.2, 3.8, 1.2)).normalize();
    return new THREE.Quaternion().setFromUnitVectors(UP, dir);
  }, []);
  return (
    <group position={[-4.2, 3.8, 1.2]} quaternion={quat}>
      <mesh position={[0, 3.1, 0]}>
        <coneGeometry args={[1.6, 6.2, 24, 1, true]} />
        <meshBasicMaterial
          ref={mat}
          color={palette.warmEdge}
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

export default function Beams() {
  return (
    <>
      <WarmShaft />
      {/* The red laser lands on the sphere and feeds the ember charge;
          it cuts out a breath before the explosion. */}
      <Laser
        from={[5.6, 0.7, 1.3]}
        to={[0.35, 0.04, 0.08]}
        color={palette.laserRed}
        level={() =>
          stage(intro.progress, 0.17, 0.24) * (1 - stage(intro.progress, 0.332, 0.348))
        }
      />
    </>
  );
}
