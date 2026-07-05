"use client";

import { useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, type RootState } from "@react-three/fiber";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import Cluster from "./Cluster";
import Haze from "./Haze";
import Beams from "./Beams";
import { intro, rig, stage } from "./introState";
import { scene as palette } from "./palette";

/** Local PMREM environment — subtle glass sheen without any network HDRI. */
function setupEnvironment({ gl, scene: scene3 }: RootState) {
  const pmrem = new THREE.PMREMGenerator(gl);
  scene3.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene3.environmentIntensity = 0.28;
  pmrem.dispose();
}

/*
 * Reads the scrub progress each frame, derives the stage levels and drives
 * the camera: stages 1-3 ignite the beams, stage 4 pulls back from the
 * claustrophobic close-up to the full reference composition.
 */
function Director({ staticScene }: { staticScene: boolean }) {
  useFrame(({ camera }) => {
    const p = staticScene ? 1 : intro.progress;
    // Beams ignite on the intact cube…
    rig.b1 = stage(p, 0.03, 0.17);
    rig.b2 = stage(p, 0.17, 0.33);
    // …the cube shatters for good — the debris is the organism from here on.
    rig.burst = stage(p, 0.34, 0.5);
    rig.b3 = stage(p, 0.4, 0.52);
    // The last long stretch of scroll squeezes the swarm together.
    rig.pull = stage(p, 0.56, 0.95);
    rig.laser = 1 - 0.85 * stage(p, 0.6, 0.78);

    // Approach the cube, jump back to take in the blast,
    // then ease in as the fragments huddle beside the type.
    const approach = stage(p, 0.03, 0.33);
    camera.position.z = 5.9 - approach * 1.3 + rig.burst * 4.8 - rig.pull * 3.2;
    camera.position.x = 0.2 + rig.burst * 0.4 - rig.pull * 0.1;
    camera.position.y = 0.1 + rig.burst * 0.2 - rig.pull * 0.15;
    camera.lookAt(0, 0.05, 0);
  });
  return null;
}

/** Light rig: key follows beam 1, red fill beam 2, green kick beam 3. */
function Lights({ staticScene }: { staticScene: boolean }) {
  const key = useRef<THREE.SpotLight>(null);
  const red = useRef<THREE.PointLight>(null);
  const green = useRef<THREE.PointLight>(null);

  useFrame(() => {
    if (key.current) key.current.intensity = staticScene ? 2.4 : 0.9 + rig.b1 * 2.4;
    if (red.current) red.current.intensity = staticScene ? 0.5 : 0.06 + rig.b2 * rig.laser * 0.55;
    if (green.current) green.current.intensity = staticScene ? 0.25 : rig.b3 * rig.laser * 0.75;
  });

  return (
    <>
      <spotLight
        ref={key}
        position={[-5, 4.5, 3]}
        angle={0.55}
        penumbra={1}
        decay={0}
        intensity={0.65}
        color={palette.keyLight}
      />
      <pointLight ref={red} position={[3.2, -1, 1.5]} decay={0} intensity={0.16} color={palette.redFill} />
      {/* Warm rim backlight — ignites the cube's top edge like the reference. */}
      <spotLight position={[-3, 4.2, -2.8]} angle={0.7} penumbra={0.9} decay={0} intensity={2.6} color={palette.warmEdge} />
      <pointLight ref={green} position={[-0.8, -3, -1.5]} decay={0} intensity={0} color={palette.laserGreen} />
      <ambientLight intensity={0.06} color={palette.coldFill} />
    </>
  );
}

export default function HeroScene({
  paused,
  staticScene,
}: {
  paused: boolean;
  staticScene: boolean;
}) {
  return (
    <div className="absolute inset-0">
      <Canvas
        frameloop={paused ? "never" : "always"}
        dpr={[1, 1.5]}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        camera={{ fov: 40, position: [0.2, 0.1, 5.9] }}
        onCreated={setupEnvironment}
      >
        <color attach="background" args={[palette.background]} />
        <fogExp2 attach="fog" args={[palette.fog, 0.055]} />

        <Director staticScene={staticScene} />
        <Lights staticScene={staticScene} />

        <Cluster drift={!staticScene} />
        <Haze drift={!staticScene} />
        <Beams />

      </Canvas>
    </div>
  );
}
