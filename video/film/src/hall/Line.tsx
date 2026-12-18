import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { P } from "../theme";
import { D } from "../data";
import { Flap } from "../world/flap";
import { HALL } from "./Arch";
import * as L from "./plan";

/** The line: track, platforms, catenary, lamps, benches, footbridges, a sign per station (the wheel's name and
 *  whether #384's fix is aboard yet), and the one train that runs down it for the whole film. */
const sec = (s: number) => Math.round(s * 30);
type V = [number, number, number];

const Inst: React.FC<{ geo: THREE.BufferGeometry; mat: THREE.Material; at: V[]; rot?: V }> = ({ geo, mat, at, rot }) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(geo, mat, at.length);
    const o = new THREE.Object3D();
    at.forEach((p, i) => { o.position.set(...p); if (rot) o.rotation.set(...rot); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.instanceMatrix.needsUpdate = true;
    return m;
  }, [geo, mat, at, rot]);
  return <primitive object={mesh} />;
};

const along = (step: number, from = HALL.zNear - 1, to = HALL.zFar + 1, off = 0) => {
  const a: number[] = [];
  for (let z = from - off; z > to; z -= step) a.push(z);
  return a;
};

/** Everything that stands still. */
export const LineStatic: React.FC = () => {
  const m = useMemo(() => ({
    stone: new THREE.MeshStandardMaterial({ color: "#75747b", roughness: 0.6, metalness: 0.02 }),
    face: new THREE.MeshStandardMaterial({ color: "#6f7076", roughness: 0.8 }),
    edge: new THREE.MeshStandardMaterial({ color: "#cbbd9c", roughness: 0.7 }),
    ballast: new THREE.MeshStandardMaterial({ color: "#5f5d60", roughness: 1 }),
    sleeper: new THREE.MeshStandardMaterial({ color: "#45434a", roughness: 0.9 }),
    rail: new THREE.MeshStandardMaterial({ color: "#b4b8bd", roughness: 0.3, metalness: 0.8 }),
    steel: new THREE.MeshStandardMaterial({ color: "#2c3648", roughness: 0.5, metalness: 0.35 }),
    wire: new THREE.MeshBasicMaterial({ color: "#3b3f45" }),
    globe: new THREE.MeshBasicMaterial({ color: "#ffe3b3", toneMapped: false }),
    bench: new THREE.MeshStandardMaterial({ color: "#7a5a3c", roughness: 0.7 }),
    joint: new THREE.MeshBasicMaterial({ color: "#000", transparent: true, opacity: 0.06 }),
  }), []);
  const g = useMemo(() => ({
    sleeper: new THREE.BoxGeometry(2.6, 0.1, 0.24),
    mast: new THREE.BoxGeometry(0.22, 6.2, 0.22),
    beam: new THREE.BoxGeometry(5.6, 0.18, 0.18),
    post: new THREE.CylinderGeometry(0.055, 0.07, 3.3, 8),
    globe: new THREE.SphereGeometry(0.2, 14, 10),
    seat: new THREE.BoxGeometry(1.9, 0.08, 0.5),
    back: new THREE.BoxGeometry(1.9, 0.5, 0.06),
    joint: new THREE.PlaneGeometry(19.8, 0.03), leg: new THREE.BoxGeometry(0.44, 0.42, 0.07),
  }), []);
  const zMid = (HALL.zNear + HALL.zFar) / 2, len = HALL.zNear - HALL.zFar;
  const sleepers = useMemo(() => along(0.65).map((z) => [0, 0.06, z] as V), []);
  const masts = useMemo(() => along(14, 2, HALL.zFar, 21).flatMap((z) => [[-2.65, L.PLAT_Y + 3.1, z], [2.65, L.PLAT_Y + 3.1, z]] as V[]), []);
  const beams = useMemo(() => along(14, 2, HALL.zFar, 21).map((z) => [0, L.PLAT_Y + 5.9, z] as V), []);
  const lampZ = useMemo(() => along(12, 4), []);
  const lampOk = (p: V) => !L.NO_LAMP.some(([sd, z]) => Math.sign(p[0]) === sd && p[2] === z);
  const posts = useMemo(() => lampZ.flatMap((z) => [[-9.6, L.PLAT_Y + 1.65, z], [9.6, L.PLAT_Y + 1.65, z - 6]] as V[]).filter(lampOk), [lampZ]);
  const globes = useMemo(() => lampZ.flatMap((z) => [[-9.6, L.PLAT_Y + 3.45, z], [9.6, L.PLAT_Y + 3.45, z - 6]] as V[]).filter(lampOk), [lampZ]);
  const benchZ = useMemo(() => along(24, -3), []); // the stack stands where one right-hand bench would
  const seats = useMemo(() => benchZ.flatMap((z) => [[-6.2, L.PLAT_Y + 0.45, z - 24], [6.2, L.PLAT_Y + 0.45, z - 12]] as V[]).filter((p) => p[0] < 0 || Math.abs(p[2] - L.ARCH.p[2]) > 5), [benchZ]);
  const legs = useMemo(() => seats.flatMap(([x, y, z]) => [-0.72, 0.72].map((d) => [x, y - 0.24, z + d] as V)), [seats]);
  const backs = useMemo(() => benchZ.flatMap((z) => [[-6.45, L.PLAT_Y + 0.75, z - 24], [6.45, L.PLAT_Y + 0.75, z - 12]] as V[]).filter((p) => p[0] < 0 || Math.abs(p[2] - L.ARCH.p[2]) > 5), [benchZ]);
  const joints = useMemo(() => along(4).flatMap((z) => [[-12.05, L.PLAT_Y + 0.004, z], [12.05, L.PLAT_Y + 0.004, z]] as V[]), []);
  return (
    <group>
      {/* track bed, sleepers, rails */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, zMid]} material={m.ballast}><planeGeometry args={[4.2, len]} /></mesh>
      <Inst geo={g.sleeper} mat={m.sleeper} at={sleepers} />
      {[-0.72, 0.72].map((x) => <mesh key={x} position={[x, 0.19, zMid]} material={m.rail}><boxGeometry args={[0.09, 0.15, len]} /></mesh>)}
      {/* platforms: polished stone, a pale edge strip, a darker face */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * (2.1 + (HALL.x - 2.1) / 2), L.PLAT_Y / 2, zMid]} material={m.stone}><boxGeometry args={[HALL.x - 2.1, L.PLAT_Y, len]} /></mesh>
          <mesh position={[s * 2.1, L.PLAT_Y / 2, zMid]} rotation={[0, s * Math.PI / 2, 0]} material={m.face}><planeGeometry args={[len, L.PLAT_Y]} /></mesh>
          <mesh position={[s * 2.42, L.PLAT_Y + 0.004, zMid]} rotation={[-Math.PI / 2, 0, 0]} material={m.edge}><planeGeometry args={[0.5, len]} /></mesh>
        </group>
      ))}
      <Inst geo={g.joint} mat={m.joint} at={joints} rot={[-Math.PI / 2, 0, 0]} />
      {/* catenary: masts on the platform edges, a beam over the line, the contact wire */}
      <Inst geo={g.mast} mat={m.steel} at={masts} />
      <Inst geo={g.beam} mat={m.steel} at={beams} />
      <mesh position={[0, L.PLAT_Y + 4.6, zMid]} material={m.wire}><boxGeometry args={[0.025, 0.025, len]} /></mesh>
      <mesh position={[0, L.PLAT_Y + 5.0, zMid]} material={m.wire}><boxGeometry args={[0.02, 0.02, len]} /></mesh>
      {/* lamps and benches */}
      <Inst geo={g.post} mat={m.steel} at={posts} />
      <Inst geo={g.globe} mat={m.globe} at={globes} />
      <Inst geo={g.leg} mat={m.steel} at={legs} />
      <Inst geo={g.seat} mat={m.bench} at={seats} rot={[0, Math.PI / 2, 0]} />
      <Inst geo={g.back} mat={m.bench} at={backs} rot={[0, Math.PI / 2, 0]} />
      {/* footbridges */}
      {L.BRIDGES.map((z) => (
        <group key={z} position={[0, 0, z]}>
          <mesh position={[0, 5.3, 0]} material={m.steel}><boxGeometry args={[17, 0.35, 2.4]} /></mesh>
          {[-1.15, 1.15].map((dz) => <mesh key={dz} position={[0, 6.4, dz]} material={m.steel}><boxGeometry args={[17, 0.06, 0.06]} /></mesh>)}
          {[-1.15, 1.15].flatMap((dz) => [-8, -4, 0, 4, 8].map((x) => <mesh key={`${dz}${x}`} position={[x, 5.95, dz]} material={m.steel}><boxGeometry args={[0.05, 0.9, 0.05]} /></mesh>))}
          {[-1, 1].map((s) => <mesh key={s} position={[s * 10.4, 3.3, 0]} rotation={[0, 0, s * 0.62]} material={m.steel}><boxGeometry args={[6.6, 0.3, 2.2]} /></mesh>)}
        </group>
      ))}
    </group>
  );
};

/** One sign per station, hung over the line: the wheel's name, and #384's state once the train has called there. */
export const StationSigns: React.FC<{ camZ: number }> = ({ camZ }) => {
  const r384 = D.dash.rows.find((r) => r.n === 384)!;
  const arrive = useMemo(() => L.STATION_Z.map((z) => sec(L.trainAt(z + 5))), []);
  return (
    <>
      {L.STATION_Z.map((z, i) => {
        if (Math.abs(z - camZ) > 80) return null;
        const bug = r384.cells[i] === "BUG";
        const state = { label: bug ? "BUG" : "FIXED", bg: bug ? P.bugBg : P.okBg, fg: bug ? P.bug : P.ok, at: arrive[i] };
        const face = (flip: boolean) => (
          <group rotation={[0, flip ? Math.PI : 0, 0]} position={[0, 0, flip ? -0.06 : 0.06]}>
            <Flap seq={[{ label: L.STATION_NAMES[i], at: -99 }]} size={[2.3, 0.5]} position={[0, 0.3, 0]} />
            <Flap seq={[{ label: "#384", at: -99 }]} size={[0.95, 0.36]} position={[-0.68, -0.18, 0]} />
            <Flap seq={[{ label: "·", at: -99 }, state]} size={[1.3, 0.36]} position={[0.5, -0.18, 0]} flipFrames={7} />
          </group>
        );
        return (
          <group key={i} position={[0, L.PLAT_Y + 5.75, z]}>
            <mesh><boxGeometry args={[2.55, 1.15, 0.08]} /><meshStandardMaterial color={P.ink} roughness={0.85} /></mesh>
            {face(false)}{face(true)}
            {[-1.1, 1.1].map((x) => <mesh key={x} position={[x, 0.75, 0]}><cylinderGeometry args={[0.012, 0.012, 0.4, 6]} /><meshBasicMaterial color="#45484d" /></mesh>)}
          </group>
        );
      })}
    </>
  );
};

