import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { rand } from "../lib/anim";
import { STATION_Z } from "./plan";
import { glowTex } from "../scenes/hook/glow";

/** The shed the line runs through: the departures hall at the near end, then a long lit train shed. Light plaster,
 *  a colonnade on the platforms, skylights, a band of windows onto a warm evening sky and skyline, haze and dust. */
export const HALL = { x: 22, zNear: 10, zFar: -384, h: 17 };
const BAY = 14;
export const PILLARS: [number, number][] = [];
for (let z = 2; z > HALL.zFar + 4; z -= BAY) for (const x of [-11, 11]) if (x > 0 || z < 0) PILLARS.push([x, z]); // the first left one would stand in front of 0.1.10's board

/** a warm sky band with a soft skyline, drawn once */
const skyTexture = () => {
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 256;
  const g = c.getContext("2d")!;
  const sky = g.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, "#1f4077"); sky.addColorStop(0.4, "#6a74a8"); sky.addColorStop(0.66, "#e79a72"); sky.addColorStop(0.85, "#ffcf8f"); sky.addColorStop(1, "#ffe3b0");
  g.fillStyle = sky; g.fillRect(0, 0, 1024, 256);
  // far skyline, then a nearer one
  for (const [base, tone, n, seed] of [[196, "rgba(88,84,120,.75)", 40, 1], [218, "rgba(38,44,74,.92)", 26, 2]] as const) {
    g.fillStyle = tone;
    let x = 0, i = 0;
    while (x < 1024) {
      const w = 18 + rand(seed * 99 + i) * (1024 / n);
      const h = 18 + rand(seed * 37 + i * 1.7) * 70;
      g.fillRect(x, base - h, w - 3, 256 - base + h);
      // a few lit windows
      g.save(); g.fillStyle = "rgba(255,214,150,.75)";
      for (let k = 0; k < 6; k++) if (rand(seed * 13 + i * 7 + k) > 0.55) g.fillRect(x + 4 + rand(i + k * 3.3) * (w - 12), base - h + 8 + rand(i * 2 + k) * (h - 6), 3, 3);
      g.restore();
      x += w; i++;
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

/** the terminus window: one big arch onto the same evening sky, with its mullions, drawn once */
const endWindow = () => {
  const W = 1600, H = 800, c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d")!, cx = W / 2, base = H - 20, r = 700;
  const arch = (k: number) => { g.beginPath(); g.ellipse(cx, base, r * k * 1.1, r * k, 0, Math.PI, 0); g.closePath(); };
  arch(1.06); g.fillStyle = "#4a4f5c"; g.fill();
  g.save(); arch(1); g.clip();
  g.drawImage(skyTexture().image as HTMLCanvasElement, 0, 0, 512, 256, 0, 60, W, H - 60);
  g.fillStyle = "#1f4077"; g.fillRect(0, 0, W, 62);
  g.strokeStyle = "#2c3648"; g.lineWidth = 12;
  for (let i = 1; i < 12; i++) { const a = (Math.PI * i) / 12; g.beginPath(); g.moveTo(cx - Math.cos(a) * 250, base - Math.sin(a) * 227); g.lineTo(cx - Math.cos(a) * 900, base - Math.sin(a) * 820); g.stroke(); }
  for (const k of [0.325, 0.66]) { arch(k); g.stroke(); }
  g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};

const Instanced: React.FC<{ geo: THREE.BufferGeometry; mat: THREE.Material; at: [number, number, number][] }> = ({ geo, mat, at }) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(geo, mat, at.length);
    const o = new THREE.Object3D();
    at.forEach((p, i) => { o.position.set(...p); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.instanceMatrix.needsUpdate = true;
    return m;
  }, [geo, mat, at]);
  return <primitive object={mesh} />;
};

/** Film blue first, then a few tile colours, so each stop reads as its own place. */
const TILES = ["#1f55a6", "#1d7a78", "#b5532e", "#7a4470", "#2f6d46", "#c08a2d"];
export const stationColor = (i: number) => TILES[i % TILES.length];
const nearestStation = (z: number) => STATION_Z.reduce((b, s, i) => (Math.abs(s - z) < Math.abs(STATION_Z[b] - z) ? i : b), 0);

export const HallArch: React.FC<{ dark: number; camZ: number; lampZ: number; dusk?: number; join?: number }> = ({ camZ, lampZ, dusk = 0, join = 0 }) => {
  const up = 1 - 0.75 * join, lum = (1 - 0.82 * dusk) * up; // the hook's dusk: the hall's lamps come up as the train arrives
  const f = useCurrentFrame();
  const t = f / 30;
  const zMid = (HALL.zNear + HALL.zFar) / 2, len = HALL.zNear - HALL.zFar;
  const m = useMemo(() => {
    const plaster = new THREE.MeshStandardMaterial({ color: "#d9cfc3", roughness: 0.94 });
    const sky = skyTexture();
    sky.repeat.set(len / 60, 1);
    return {
      plaster, sky, end: new THREE.MeshBasicMaterial({ map: endWindow(), transparent: true, toneMapped: false }),
      skyMat: new THREE.MeshBasicMaterial({ map: sky, toneMapped: false }),
      light: new THREE.MeshBasicMaterial({ color: "#fffef8", toneMapped: false }),
      mullion: new THREE.MeshStandardMaterial({ color: "#2c3648", roughness: 0.6, metalness: 0.3 }),
      pillarGeo: new THREE.BoxGeometry(1.3, HALL.h, 1.3), capGeo: new THREE.BoxGeometry(1.8, 0.5, 1.8),
      mullGeo: new THREE.BoxGeometry(0.16, 6.8, 0.16), skyGeo: new THREE.PlaneGeometry(9, 3.2),
    };
  }, [len]);
  const pillars = useMemo(() => PILLARS.map(([x, z]) => [x, HALL.h / 2, z] as [number, number, number]), []);
  const caps = useMemo(() => PILLARS.flatMap(([x, z]) => [[x, 1.25, z], [x, HALL.h - 0.25, z]] as [number, number, number][]), []);
  const mulls = useMemo(() => {
    const a: [number, number, number][] = [];
    for (let z = HALL.zNear - 2; z > HALL.zFar; z -= 3.5) for (const x of [-HALL.x + 0.1, HALL.x - 0.1]) a.push([x, 11.9, z]);
    return a;
  }, []);
  const skylights = useMemo(() => {
    const a: [number, number, number][] = [];
    for (let z = HALL.zNear - 7; z > HALL.zFar; z -= BAY) a.push([0, HALL.h - 0.02, z]);
    return a;
  }, []);
  const skyQ = useMemo(() => { const g = m.skyGeo.clone(); g.rotateX(Math.PI / 2); return g; }, [m]);
  // dust in a box that follows the camera in 60 m steps (two copies, so a step never empties the frame)
  const dust = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const n = 1500, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = (rand(i * 3.1) - 0.5) * 40; a[i * 3 + 1] = 1 + rand(i * 7.7) * 12; a[i * 3 + 2] = -rand(i * 5.3) * 60; }
    g.setAttribute("position", new THREE.BufferAttribute(a, 3));
    return g;
  }, []);
  const dustMat = useMemo(() => new THREE.PointsMaterial({ map: glowTex, color: "#fff7e6", size: 0.05, transparent: true, opacity: 0.45, depthWrite: false, sizeAttenuation: true }), []);
  const z0 = Math.ceil(camZ / 60) * 60 + 30;
  const drift: [number, number, number] = [Math.sin(t * 0.13) * 0.6, Math.sin(t * 0.21) * 0.3 - (t * 0.04) % 1, 0];
  const C = (a: string, b: string) => new THREE.Color(a).lerp(new THREE.Color(b), dusk);
  m.skyMat.color.copy(C("#ffffff", "#26324c")).multiplyScalar(up); m.light.color.copy(C("#c4d8ff", "#33405e"));
  return (
    <group>
      <hemisphereLight args={[C("#c9d6f2", "#6f86c4"), C("#8c7a68", "#2c3858"), 1.15 * lum]} />
      <directionalLight position={[-12, 30, 16]} intensity={1.7 * lum} color={C("#ffc391", "#7f95d8")} />
      <directionalLight position={[16, 10, -40]} intensity={0.3 * lum} color={C("#eef2ff", "#7f95d8")} />
      {/* walls: plaster below and above a band of windows onto the evening sky */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * HALL.x, 4.6, zMid]} rotation={[0, -s * Math.PI / 2, 0]} material={m.plaster}><planeGeometry args={[len, 7.2]} /></mesh>
          <mesh position={[s * HALL.x, 11.9, zMid]} rotation={[0, -s * Math.PI / 2, 0]} material={m.skyMat}><planeGeometry args={[len, 6.6]} /></mesh>
          <mesh position={[s * HALL.x, 16.1, zMid]} rotation={[0, -s * Math.PI / 2, 0]} material={m.plaster}><planeGeometry args={[len, 1.8]} /></mesh>
          <mesh position={[s * (HALL.x - 0.15), 8.55, zMid]}><boxGeometry args={[0.3, 0.3, len]} /><meshStandardMaterial color="#5d6066" roughness={0.6} /></mesh>
          <mesh position={[s * (HALL.x - 0.15), 15.25, zMid]}><boxGeometry args={[0.3, 0.3, len]} /><meshStandardMaterial color="#5d6066" roughness={0.6} /></mesh>
        </group>
      ))}
      <Instanced geo={m.mullGeo} mat={m.mullion} at={mulls} />
      <mesh position={[0, HALL.h / 2, HALL.zFar]} material={m.plaster}><planeGeometry args={[HALL.x * 2, HALL.h]} /></mesh>
      <mesh position={[2, 8.6, HALL.zFar + 0.1]} material={m.end}><planeGeometry args={[32, 16]} /></mesh>
      <mesh position={[0, HALL.h / 2, HALL.zNear]} rotation={[0, Math.PI, 0]} material={m.plaster}><planeGeometry args={[HALL.x * 2, HALL.h]} /></mesh>
      {/* ceiling + skylights */}
      <mesh position={[0, HALL.h, zMid]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[HALL.x * 2, len]} /><meshStandardMaterial color="#8f98ab" roughness={0.95} side={THREE.DoubleSide} /></mesh>
      <Instanced geo={skyQ} mat={m.light} at={skylights} />
      {/* each station has its own colour: a tiled band on both walls and a cloth on the pillars */}
      {STATION_Z.map((z, i) => [-1, 1].map((s) => (
        <mesh key={`${i}${s}`} position={[s * (HALL.x - 0.04), 2.9, z + 3]} rotation={[0, -s * Math.PI / 2, 0]}><planeGeometry args={[i > 11 ? 13.4 : 20, 2.9]} /><meshStandardMaterial color={stationColor(i)} roughness={0.5} /></mesh>
      )))}
      {PILLARS.map(([x, z], i) => Math.abs(z - camZ) < 110 && (
        <mesh key={i} position={[x, 6.6, z]}><boxGeometry args={[0.95, 3.6, 1.36]} /><meshStandardMaterial color={stationColor(nearestStation(z))} roughness={0.85} /></mesh>
      ))}
      {/* pools of light under the platform lamps nearest the camera (weights reach zero before a slot changes lamp) */}
      {[-1, 1].flatMap((s) => [-2, -1, 0, 1, 2].map((k) => {
        const off = s < 0 ? 4 : -2, n = Math.round((off - lampZ) / 12) + k, z = off - n * 12;
        const w = Math.max(0, 1 - Math.abs(z - lampZ) / 24);
        return <pointLight key={`${s}${k}`} position={[s * 9.0, 4.0, z]} color="#ffd9ae" intensity={(10 + 34 * (1 - dusk)) * w * up} distance={13} decay={1.5} />;
      }))}
      {/* colonnade on the platforms */}
      <Instanced geo={m.pillarGeo} mat={m.plaster} at={pillars} />
      <Instanced geo={m.capGeo} mat={m.plaster} at={caps} />
      <points geometry={dust} material={dustMat} position={[drift[0], drift[1], z0]} />
      <points geometry={dust} material={dustMat} position={[drift[0], drift[1], z0 - 60]} />
    </group>
  );
};
