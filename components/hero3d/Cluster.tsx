"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import CubeArtifact from "./CubeArtifact";
import { rig, stage } from "./introState";
import { scene as palette } from "./palette";

/*
 * The fragments ARE the cube. Each of the six faces is fractured into
 * 4-6 irregular shards that tile the cube shell exactly; at the burst
 * every shard breaks off on its own moment (staggered), tumbles out to
 * a wide debris field, and the swarm then settles into the living
 * cluster. The intact glass cube and the shard shell share this root
 * group, so the hand-over is seamless.
 */

const HALF = 0.86; // cube is 1.72
const THICK = 0.035;

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Frag = {
  geo: THREE.ExtrudeGeometry;
  pos: THREE.Vector3; // assembled: shard centroid on the cube shell
  quat: THREE.Quaternion; // assembled: face orientation
  outPos: THREE.Vector3; // exploded wide
  outQuat: THREE.Quaternion;
  clusterPos: THREE.Vector3; // final resting pose — the dense reference cluster
  clusterQuat: THREE.Quaternion;
  d0: number; // detach stagger start within the burst envelope
  edge: "warm" | "red" | "none";
  strip?: { len: number; mid: THREE.Vector2; angle: number };
};

const FACES: { n: THREE.Vector3; u: THREE.Vector3; v: THREE.Vector3 }[] = [
  { n: new THREE.Vector3(0, 0, 1), u: new THREE.Vector3(1, 0, 0), v: new THREE.Vector3(0, 1, 0) },
  { n: new THREE.Vector3(0, 0, -1), u: new THREE.Vector3(-1, 0, 0), v: new THREE.Vector3(0, 1, 0) },
  { n: new THREE.Vector3(1, 0, 0), u: new THREE.Vector3(0, 0, -1), v: new THREE.Vector3(0, 1, 0) },
  { n: new THREE.Vector3(-1, 0, 0), u: new THREE.Vector3(0, 0, 1), v: new THREE.Vector3(0, 1, 0) },
  { n: new THREE.Vector3(0, 1, 0), u: new THREE.Vector3(1, 0, 0), v: new THREE.Vector3(0, 0, -1) },
  { n: new THREE.Vector3(0, -1, 0), u: new THREE.Vector3(1, 0, 0), v: new THREE.Vector3(0, 0, 1) },
];

/** Fracture one face (local -HALF..HALF square) into irregular pieces. */
function fractureFace(rng: () => number): THREE.Vector2[][] {
  const j = (s: number) => (rng() - 0.5) * s * HALF;
  const C = new THREE.Vector2(j(0.6), j(0.6));
  const mT = new THREE.Vector2(j(0.7), HALF);
  const mB = new THREE.Vector2(j(0.7), -HALF);
  const mL = new THREE.Vector2(-HALF, j(0.7));
  const mR = new THREE.Vector2(HALF, j(0.7));
  const quads: THREE.Vector2[][] = [
    [new THREE.Vector2(-HALF, -HALF), mB, C, mL],
    [mB, new THREE.Vector2(HALF, -HALF), mR, C],
    [C, mR, new THREE.Vector2(HALF, HALF), mT],
    [mL, C, mT, new THREE.Vector2(-HALF, HALF)],
  ];
  // Split one or two quads diagonally — triangular splinters of the shell.
  const pieces: THREE.Vector2[][] = [];
  const splits = 1 + Math.floor(rng() * 2);
  const splitIdx = new Set<number>();
  while (splitIdx.size < splits) splitIdx.add(Math.floor(rng() * 4));
  quads.forEach((q, qi) => {
    if (splitIdx.has(qi)) {
      pieces.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]);
    } else {
      pieces.push(q);
    }
  });
  return pieces;
}

function buildFrags(): Frag[] {
  const rng = mulberry32(20260706);
  const frags: Frag[] = [];

  FACES.forEach((face) => {
    const faceQuat = new THREE.Quaternion().setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(face.u, face.v, face.n)
    );
    fractureFace(rng).forEach((pts) => {
      const centroid = pts
        .reduce((acc, p) => acc.add(p), new THREE.Vector2())
        .multiplyScalar(1 / pts.length);
      const local = pts.map((p) => p.clone().sub(centroid));
      const shape = new THREE.Shape(local);
      const geo = new THREE.ExtrudeGeometry(shape, { depth: THICK, bevelEnabled: false });
      geo.translate(0, 0, -THICK / 2);

      const pos = face.n
        .clone()
        .multiplyScalar(HALF)
        .add(face.u.clone().multiplyScalar(centroid.x))
        .add(face.v.clone().multiplyScalar(centroid.y));

      // Fly out along the face normal with radial scatter and a tumble.
      const scatter = new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).multiplyScalar(1.6);
      const dir = face.n.clone().multiplyScalar(1.4).add(pos.clone().multiplyScalar(0.7)).add(scatter).normalize();
      const outPos = pos.clone().add(dir.multiplyScalar(1.9 + rng() * 2.6));
      const outQuat = faceQuat
        .clone()
        .multiply(
          new THREE.Quaternion().setFromAxisAngle(
            new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).normalize(),
            (rng() - 0.3) * 3.4
          )
        );

      // Longest edge hosts the emissive rim, when this shard gets one.
      let strip: Frag["strip"];
      let best = 0;
      for (let i = 0; i < local.length; i++) {
        const a = local[i];
        const b = local[(i + 1) % local.length];
        const len = a.distanceTo(b);
        if (len > best) {
          best = len;
          strip = {
            len,
            mid: a.clone().add(b).multiplyScalar(0.5),
            angle: Math.atan2(b.y - a.y, b.x - a.x),
          };
        }
      }

      // Final pose: a dense interlocking cluster like the reference frame —
      // most shards overlap inside a tight ellipsoid, a few drift loose.
      const escapee = rng() < 0.12;
      const cr = Math.pow(rng(), 0.6) * (escapee ? 2.1 : 1.0);
      const cdir = new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).normalize();
      const clusterPos = new THREE.Vector3(
        cdir.x * 1.15 * cr,
        cdir.y * 1.0 * cr,
        cdir.z * 0.8 * cr
      );
      const clusterQuat = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI)
      );

      frags.push({
        geo,
        pos,
        quat: faceQuat,
        outPos,
        outQuat,
        clusterPos,
        clusterQuat,
        d0: rng() * 0.5,
        edge: "none",
        strip,
      });
    });
  });

  // Rim assignments echo the reference: warm on the top shell, red answers
  // from the sides.
  const byFace = (fi: number, k: number) =>
    frags.filter((_, i) => Math.floor(i / (frags.length / 6)) === fi).slice(0, k);
  byFace(4, 2).forEach((f) => (f.edge = "warm"));
  byFace(2, 2).forEach((f) => (f.edge = "red"));
  byFace(1, 1).forEach((f) => (f.edge = "red"));
  byFace(3, 1).forEach((f) => (f.edge = "red"));

  return frags;
}

/**
 * The shards ARE the cube's glass. Alpha-blended smoked glass: shards stay
 * partially see-through and see each other (native transmission can't do
 * that — transmissive objects vanish from each other's refraction pass and
 * read black), and it never fights the cube's own transmission buffer.
 */
const shardGlass = new THREE.MeshPhysicalMaterial({
  color: new THREE.Color("#151114"),
  metalness: 0,
  roughness: 0.08,
  transparent: true,
  opacity: 0.78,
  depthWrite: false,
  clearcoat: 1,
  clearcoatRoughness: 0.12,
  envMapIntensity: 0.16,
});

const splinterGlass = shardGlass.clone();
splinterGlass.opacity = 0.62;

function Shard({ frag }: { frag: Frag }) {
  const mat = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(() => {
    if (!mat.current || frag.edge === "none") return;
    const beam = frag.edge === "warm" ? rig.b1 : rig.b2;
    mat.current.emissiveIntensity = 0.12 + beam * (frag.edge === "warm" ? 2.2 : 1.5);
  });

  return (
    <>
      <mesh geometry={frag.geo} material={shardGlass} />
      {frag.edge !== "none" && frag.strip && (
        <mesh
          position={[frag.strip.mid.x, frag.strip.mid.y, 0]}
          rotation={[0, 0, frag.strip.angle]}
        >
          <boxGeometry args={[frag.strip.len, 0.016, THICK + 0.008]} />
          <meshStandardMaterial
            ref={mat}
            color={frag.edge === "warm" ? palette.warmEdge : palette.redEdge}
            emissive={frag.edge === "warm" ? palette.warmEdge : palette.redEdge}
            emissiveIntensity={0.12}
            toneMapped={false}
          />
        </mesh>
      )}
    </>
  );
}

/** Tiny chips that spray off the shell as it breaks. */
function Splinters({
  drift,
  followRef,
  count,
}: {
  drift: boolean;
  followRef: React.RefObject<{ x: number; y: number }>;
  count: number;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const geometry = useMemo(() => {
    const shape = new THREE.Shape([
      new THREE.Vector2(-0.5, -0.18),
      new THREE.Vector2(0.5, -0.06),
      new THREE.Vector2(0.05, 0.24),
    ]);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: false });
    geo.translate(0, 0, -0.01);
    geo.scale(0.4, 0.4, 0.4);
    return geo;
  }, []);

  const { bases, dummy } = useMemo(() => {
    const rng = mulberry32(77);
    const out: {
      pos: THREE.Vector3;
      outPos: THREE.Vector3;
      clusterPos: THREE.Vector3;
      rot: THREE.Euler;
      s: number;
      d0: number;
      ph: number;
    }[] = [];
    for (let i = 0; i < count; i++) {
      const face = FACES[Math.floor(rng() * 6)];
      const pos = face.n
        .clone()
        .multiplyScalar(HALF)
        .add(face.u.clone().multiplyScalar((rng() - 0.5) * 1.6 * HALF))
        .add(face.v.clone().multiplyScalar((rng() - 0.5) * 1.6 * HALF));
      const dir = face.n
        .clone()
        .add(new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).multiplyScalar(1.8))
        .normalize();
      const ccr = Math.pow(rng(), 0.7) * (rng() < 0.15 ? 2.3 : 1.25);
      const ccd = new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).normalize();
      out.push({
        pos,
        outPos: pos.clone().add(dir.multiplyScalar(2.1 + rng() * 3.2)),
        clusterPos: new THREE.Vector3(ccd.x * 1.2 * ccr, ccd.y * 1.05 * ccr, ccd.z * 0.85 * ccr),
        rot: new THREE.Euler(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI),
        s: 0.4 + rng() * 0.9,
        d0: rng() * 0.5,
        ph: rng() * Math.PI * 2,
      });
    }
    return { bases: out, dummy: new THREE.Object3D() };
  }, [count]);

  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    mesh.visible = rig.burst > 0.05;
    if (!mesh.visible) return;
    const t = drift ? clock.getElapsedTime() : 0;
    const px = followRef.current.x;
    const py = -followRef.current.y;
    bases.forEach((b, i) => {
      const d = stage(rig.burst, b.d0, Math.min(b.d0 + 0.38, 1));
      dummy.position.lerpVectors(b.pos, b.outPos, d);
      dummy.position.lerp(b.clusterPos, rig.pull);
      if (drift && rig.pull > 0.01) {
        const align = Math.min(1, Math.max(0, (b.clusterPos.x * px) / 1.2 + (b.clusterPos.y * py) / 1.05));
        const w = 0.18 + 0.82 * align;
        dummy.position.x += px * 0.95 * w * rig.pull;
        dummy.position.y += py * 0.65 * w * rig.pull;
      }
      const br = d * (1 + 0.9 * rig.pull);
      dummy.position.x += Math.sin(t * (0.26 + (i % 6) * 0.05) + b.ph) * 0.09 * br;
      dummy.position.y += Math.cos(t * (0.21 + (i % 4) * 0.07) + b.ph * 1.4) * 0.08 * br;
      dummy.position.z += Math.sin(t * (0.17 + (i % 5) * 0.04) + b.ph * 0.6) * 0.06 * br;
      dummy.rotation.set(b.rot.x + t * 0.1 * d + d * 2.1, b.rot.y + d * 1.3, b.rot.z);
      dummy.scale.setScalar(b.s * (0.25 + 0.75 * d));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, undefined, count]}
      material={splinterGlass}
      visible={false}
    />
  );
}

export default function Cluster({ drift, lowPower }: { drift: boolean; lowPower: boolean }) {
  const group = useRef<THREE.Group>(null);
  const shell = useRef<THREE.Group>(null);
  const fragRefs = useRef<(THREE.Group | null)[]>([]);
  const follow = useRef({ x: 0, y: 0 });
  const pointerNdc = useRef({ x: 0, y: 0 });
  const spin = useRef(0);

  // Track the pointer on window, not the canvas: once the hero copy is
  // on screen it overlays most of the viewport and would starve the
  // canvas of pointermove events.
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointerNdc.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerNdc.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  const frags = useMemo(() => buildFrags(), []);

  useFrame(({ clock }, delta) => {
    const g = group.current;
    if (!g) return;
    const t = clock.getElapsedTime();
    const burst = rig.burst;
    const pointer = pointerNdc.current;

    // One continuous root motion for cube AND shards: a slow tumble that
    // relaxes into the organism's sway as the mass shatters. The spin is
    // integrated, so the hand-over never jumps.
    if (drift) {
      // Snappier pointer tracking once the type is on screen.
      const k = 1 - Math.exp(-delta * (1.9 + 4.2 * rig.pull));
      const f = follow.current;
      f.x += (pointer.x - f.x) * k;
      f.y += (-pointer.y - f.y) * k;
      spin.current += delta * (0.14 * (1 - burst) + 0.012 * burst);
      g.rotation.y =
        spin.current + f.x * (1.1 - 0.85 * burst + 0.25 * rig.pull) + Math.sin(t * 0.05) * 0.14 * burst;
      g.rotation.x =
        0.35 * (1 - 0.85 * burst) +
        Math.sin(t * 0.09) * 0.08 * (1 - burst) +
        f.y * (0.7 - 0.5 * burst) +
        Math.sin(t * 0.08) * 0.03 * burst;
      g.rotation.z = Math.sin(t * 0.07) * 0.05 * (1 - burst);
      // Settled state: the whole body gently levitates and clearly
      // follows the cursor, on top of the per-shard response below.
      g.position.x =
        f.x * 0.8 * burst * (1 - 0.3 * rig.pull) + Math.sin(t * 0.07 + 1.3) * 0.06 * rig.pull;
      g.position.y =
        f.y * 0.5 * burst * (1 - 0.3 * rig.pull) +
        Math.sin(t * 0.11) * 0.05 * burst +
        Math.sin(t * 0.14) * 0.08 * rig.pull;
    } else {
      g.rotation.set(0.42, 0.72, 0);
    }

    // Directional cursor response in the settled cluster: shards on the
    // mouse's side lean toward it, the far side barely stirs. px/py is
    // the damped pointer in world direction (f.y stores inverted Y).
    const f2 = follow.current;
    const px = f2.x;
    const py = -f2.y;

    // Every shard detaches on its own beat and sails to its wide position.
    if (shell.current) shell.current.visible = burst > 0.05;
    if (burst > 0.05) {
      frags.forEach((fr, i) => {
        const m = fragRefs.current[i];
        if (!m) return;
        const d = stage(burst, fr.d0, Math.min(fr.d0 + 0.38, 1));
        // Shell -> wide blast, then the squeeze pulls every shard into its
        // place in the dense cluster composition.
        m.position.lerpVectors(fr.pos, fr.outPos, d);
        m.position.lerp(fr.clusterPos, rig.pull);
        m.quaternion.slerpQuaternions(fr.quat, fr.outQuat, d);
        m.quaternion.slerp(fr.clusterQuat, rig.pull);
        if (drift && d > 0.001) {
          // Inner breathing — detached shards float against each other,
          // swelling a touch once the cluster has settled.
          const br = d * (1 + 0.9 * rig.pull);
          m.position.x += Math.sin(t * (0.23 + (i % 5) * 0.06) + i * 1.73) * 0.07 * br;
          m.position.y += Math.cos(t * (0.31 + (i % 3) * 0.08) + i * 2.2) * 0.06 * br;
          m.position.z += Math.sin(t * (0.19 + (i % 4) * 0.05) + i * 1.2) * 0.05 * br;
          m.rotateZ(Math.sin(t * 0.21 + i) * 0.015 * br);
          if (rig.pull > 0.01) {
            // Same-side weighting: alignment of the shard's cluster seat
            // with the pointer direction, clamped to [0, 1].
            const align = Math.min(
              1,
              Math.max(0, (fr.clusterPos.x * px) / 1.15 + (fr.clusterPos.y * py) / 1.0)
            );
            const w = 0.18 + 0.82 * align;
            m.position.x += px * 0.95 * w * rig.pull;
            m.position.y += py * 0.65 * w * rig.pull;
          }
        }
      });
    }
  });

  return (
    <group ref={group}>
      <CubeArtifact lowPower={lowPower} />
      <group ref={shell} visible={false}>
        {frags.map((frag, i) => (
          <group
            key={i}
            ref={(el) => {
              fragRefs.current[i] = el;
            }}
            position={frag.pos}
            quaternion={frag.quat}
          >
            <Shard frag={frag} />
          </group>
        ))}
        <Splinters drift={drift} followRef={follow} count={lowPower ? 22 : 40} />
      </group>
    </group>
  );
}
