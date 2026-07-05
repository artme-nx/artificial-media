"use client";

import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { MeshTransmissionMaterial } from "@react-three/drei";
import { rig, stage } from "./introState";
import { scene as palette } from "./palette";

/*
 * The intact artifact: a smoked-glass cube with a dark sphere suspended
 * inside, matching the reference frames. Real transmission material —
 * looking through an edge refracts the sphere into a double image.
 * Rotation lives on the shared root in Cluster (the shard shell tiles
 * this exact cube), so the shatter hand-over is seamless: the glass
 * vanishes just as the first shards break away, the sphere swallowed
 * by the blast.
 */
export default function CubeArtifact() {
  const group = useRef<THREE.Group>(null);
  const sphere = useRef<THREE.Mesh>(null);

  useFrame(() => {
    const g = group.current;
    if (!g) return;
    g.visible = rig.burst < 0.05;
    if (!g.visible) return;
    if (sphere.current) {
      const s = 1 - stage(rig.burst, 0.01, 0.055);
      sphere.current.scale.setScalar(Math.max(s, 0.001));
    }
  });

  return (
    <group ref={group}>
      <mesh>
        <boxGeometry args={[1.72, 1.72, 1.72]} />
        <MeshTransmissionMaterial
          transmission={1}
          thickness={1.5}
          roughness={0.04}
          ior={1.5}
          chromaticAberration={0.04}
          anisotropicBlur={0.1}
          samples={6}
          resolution={512}
          backside
          backsideThickness={0.35}
          color="#e8e4e6"
          attenuationColor="#5a4648"
          attenuationDistance={3.2}
          envMapIntensity={0.12}
        />
      </mesh>
      {/* The dark sphere at the heart of the cube. */}
      <mesh ref={sphere}>
        <sphereGeometry args={[0.36, 48, 48]} />
        <meshPhysicalMaterial
          color={palette.paneBase}
          roughness={0.12}
          clearcoat={1}
          clearcoatRoughness={0.08}
          envMapIntensity={0.9}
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
      {/* Warm under-glow on the sphere, like the reference's core light. */}
      <pointLight position={[0, -0.42, 0.15]} intensity={2.2} decay={1.2} distance={3} color={palette.warmEdge} />
    </group>
  );
}
