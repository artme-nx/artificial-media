"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { MeshTransmissionMaterial } from "@react-three/drei";
import { intro, rig, stage } from "./introState";
import { scene as palette } from "./palette";

/*
 * The intact artifact: a smoked-glass cube with a dark sphere suspended
 * inside, matching the reference frames. Real transmission material —
 * looking through an edge refracts the sphere into a double image.
 * Rotation lives on the shared root in Cluster.
 *
 * The shatter hand-over is masked in three beats: the sphere charges up
 * and FLASHES exactly as the glass gives way (a core burst of warm light
 * covers the material swap), then the glowing sphere outlives the cube —
 * shrinking away among the shards while the blast opens up.
 */

function makeFlashTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  // White-hot pinpoint inside a laser-red burst.
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.12, "rgba(255,90,64,0.85)");
  g.addColorStop(0.4, "rgba(255,42,28,0.3)");
  g.addColorStop(1, "rgba(255,32,20,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

export default function CubeArtifact({ lowPower }: { lowPower: boolean }) {
  const root = useRef<THREE.Group>(null);
  const glass = useRef<THREE.Group>(null);
  const sphere = useRef<THREE.Mesh>(null);
  const sphereMat = useRef<THREE.MeshPhysicalMaterial>(null);
  const flash = useRef<THREE.Sprite>(null);
  const core = useRef<THREE.PointLight>(null);
  const flashTex = useMemo(() => makeFlashTexture(), []);

  useFrame(() => {
    const g = root.current;
    if (!g) return;
    const burst = rig.burst;
    // The root outlives the glass just long enough for the flash to die.
    g.visible = burst < 0.14;
    if (!g.visible) return;

    if (glass.current) glass.current.visible = burst < 0.05;

    // The sphere heats up laser-red across the whole laser stretch of the
    // scroll — a slow, ember-like charge — and is GONE the instant the
    // flash peaks. One hard blink, no ghost.
    if (sphere.current && sphereMat.current) {
      const charge = stage(intro.progress, 0.235, 0.345);
      sphere.current.visible = burst < 0.05;
      sphereMat.current.emissive.set(palette.laserRed);
      sphereMat.current.emissiveIntensity = charge * charge * 4.6;
    }

    // Single hard red burst across the swap frame — no flicker, no tail.
    const bloom = stage(burst, 0.02, 0.05) * (1 - stage(burst, 0.06, 0.16));
    if (flash.current) {
      flash.current.scale.setScalar(5.6 * bloom);
      (flash.current.material as THREE.SpriteMaterial).opacity = Math.min(1, bloom * 1.35);
    }
    if (core.current) {
      const charge = stage(intro.progress, 0.235, 0.345);
      core.current.intensity = 2.2 + charge * 3.5 + bloom * 18;
      core.current.color.set(charge > 0.25 ? palette.laserRed : palette.warmEdge);
    }
  });

  return (
    <group ref={root}>
      <group ref={glass}>
        <mesh>
          <boxGeometry args={[1.72, 1.72, 1.72]} />
          <MeshTransmissionMaterial
            transmission={1}
            thickness={1.5}
            roughness={0.04}
            ior={1.5}
            chromaticAberration={0.04}
            anisotropicBlur={0.1}
            samples={lowPower ? 4 : 6}
            resolution={lowPower ? 256 : 512}
            backside={!lowPower}
            backsideThickness={0.35}
            color="#e8e4e6"
            attenuationColor="#5a4648"
            attenuationDistance={3.2}
            envMapIntensity={0.12}
          />
        </mesh>
        {/* Hot edge hairlines from the reference: the top edge burns warm,
            a lower edge answers in red. They tumble with the cube. */}
        <mesh position={[0, 0.865, 0.865]}>
          <boxGeometry args={[1.735, 0.016, 0.016]} />
          <meshStandardMaterial
            color={palette.warmEdge}
            emissive={palette.warmEdge}
            emissiveIntensity={1.5}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0.865, 0, -0.865]}>
          <boxGeometry args={[0.016, 1.735, 0.016]} />
          <meshStandardMaterial
            color={palette.redEdge}
            emissive={palette.redEdge}
            emissiveIntensity={0.5}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* The dark sphere at the heart of the cube. */}
      <mesh ref={sphere}>
        <sphereGeometry args={[0.36, 48, 48]} />
        <meshPhysicalMaterial
          ref={sphereMat}
          color={palette.paneBase}
          roughness={0.12}
          clearcoat={1}
          clearcoatRoughness={0.08}
          envMapIntensity={0.9}
        />
      </mesh>

      {/* The masking flash at the moment the shell gives way. */}
      <sprite ref={flash} scale={0}>
        <spriteMaterial
          map={flashTex}
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </sprite>

      {/* Warm under-glow on the sphere; spikes with the flash. */}
      <pointLight
        ref={core}
        position={[0, -0.42, 0.15]}
        intensity={2.2}
        decay={1.2}
        distance={3}
        color={palette.warmEdge}
      />
    </group>
  );
}
