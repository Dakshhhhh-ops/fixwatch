import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { rand } from "../lib/anim";
import { T } from "../theme";
import { useFontsReady } from "../world/flap";
import { Glow } from "../scenes/hook/Line";
import { glowTex } from "../scenes/hook/glow";
import * as L from "./plan";

/** The one train of the film: three streamlined cars in the film's blue, a cream line, lit windows with people in
 *  them, doors, bogies, a raked nose with a windscreen and a lit destination. z = 0 is a car's front, +z its back. */
const CAR = L.CAR, GAP = L.CAR_GAP, NOSE = 2.6, HW = 1.38, Y0 = 0.6, Y1 = 3.6;
type Ring = { w: number; top: number };
const ring = (d: number): Ring => { const e = d >= NOSE ? 1 : Math.sqrt(1 - (1 - d / NOSE) ** 2); return { w: HW * (0.7 + 0.3 * e), top: Y0 + (Y1 - Y0) * (0.5 + 0.5 * e) }; };
// half profile from the keel up, as [x share, y share, colour]; a doubled point makes a hard colour edge
const BLUE = "#1d56ad", CREAM = "#f3e7c8", SKIRT = "#1a1f29", ROOF = "#c3ccd8";
const HALF: [number, number, string][] = [[0.86, 0, SKIRT], [0.99, 0.1, SKIRT], [1, 0.2, SKIRT], [1, 0.2, CREAM], [1, 0.26, CREAM], [1, 0.26, BLUE],
  [1, 0.74, BLUE], [0.975, 0.84, BLUE], [0.93, 0.9, BLUE], [0.93, 0.9, ROOF], [0.8, 0.96, ROOF], [0.5, 0.995, ROOF], [0, 1, ROOF]];

/** Body shell: the profile swept along the car, narrowing and dropping into the nose when it leads. */
const shell = (nose: boolean) => {
  const prof = [...HALF.map(([x, y, c]) => [x, y, c] as const), ...HALF.slice(0, -1).reverse().map(([x, y, c]) => [-x, y, c] as const)];
  const ds = nose ? [0, 0.08, 0.22, 0.45, 0.8, 1.25, 1.8, NOSE, CAR] : [0, CAR];
  const pos: number[] = [], col: number[] = [], idx: number[] = [], c = new THREE.Color(), n = prof.length;
  ds.forEach((d) => { const r = nose ? ring(d) : ring(NOSE); prof.forEach(([x, y, k]) => { pos.push(x * r.w, Y0 + (r.top - Y0) * y, d); c.set(k); col.push(c.r, c.g, c.b); }); });
  for (let i = 0; i < ds.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  for (const i of [0, ds.length - 1]) { // end caps (own vertices, so the edge stays crisp)
    const o = pos.length / 3, r = nose ? ring(ds[i]) : ring(NOSE);
    prof.forEach(([x, y, k]) => { pos.push(x * r.w, Y0 + (r.top - Y0) * y, ds[i]); c.set(k); col.push(c.r, c.g, c.b); });
    for (let j = 1; j < n - 1; j++) idx.push(o, o + j, o + j + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
};
/** the windscreen: a patch that follows the nose's upper surface */
const screen = () => {
  const pos: number[] = [], idx: number[] = [], ds = [0.06, 0.14, 0.28, 0.5, 0.8, 1.2], xs = [-0.78, -0.5, 0, 0.5, 0.78];
  ds.forEach((d) => { const r = ring(d); xs.forEach((x) => { const s = 1 - 0.04 * (Math.abs(x) / 0.78) ** 2; pos.push(x * r.w, Y0 + (r.top - Y0) * s + 0.02, d - 0.02); }); });
  for (let i = 0; i < ds.length - 1; i++) for (let j = 0; j < xs.length - 1; j++) { const a = i * xs.length + j, b = a + xs.length; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
};

/** One side of a car, drawn: lit windows with passengers, cream doors, the line's name. `px` = 100 px a metre. */
const sideTexture = (len: number, seed: number, cab: boolean) => {
  const c = document.createElement("canvas"), px = 100; c.width = Math.round(len * px); c.height = 230;
  const g = c.getContext("2d")!;
  const rr = (x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const doors = cab ? [c.width * 0.3, c.width * 0.8] : [c.width * 0.22, c.width * 0.78];
  const slots: [number, number][] = []; let x0 = 18;
  [...doors, c.width + 62].forEach((d) => { const a = x0, b = d - 80, n = Math.max(1, Math.round((b - a) / 130)); for (let i = 0; i < n; i++) slots.push([a + ((b - a) / n) * i + 7, (b - a) / n - 14]); x0 = d + 80; });
  slots.forEach(([x, w], i) => {
    if (w < 34) return;
    const lg = g.createLinearGradient(0, 26, 0, 116); lg.addColorStop(0, "#fff0c9"); lg.addColorStop(1, "#f5bd6b");
    g.fillStyle = "#0f1626"; rr(x - 4, 22, w + 8, 98, 16); g.fillStyle = lg; rr(x, 26, w, 90, 12);
    g.save(); g.beginPath(); g.roundRect(x, 26, w, 90, 12); g.clip(); // who is on board
    for (let k = 0; k < 2; k++) if (rand(seed * 31 + i * 7 + k) > 0.42) {
      const hx = x + w * (0.28 + 0.44 * k), hy = 78 + rand(seed + i * 3 + k) * 12; g.fillStyle = k ? "#5b3c2a" : "#3a3340";
      g.beginPath(); g.arc(hx, hy, 11, 0, 7); g.fill(); rr(hx - 18, hy + 12, 36, 50, 14);
    }
    g.fillStyle = "rgba(255,255,255,.55)"; g.fillRect(x, 32, w, 4); g.restore();
  });
  doors.forEach((d) => {
    g.fillStyle = "#0f1626"; rr(d - 62, 14, 124, 214, 10); g.fillStyle = CREAM; rr(d - 57, 19, 55, 206, 7); rr(d + 2, 19, 55, 206, 7);
    g.fillStyle = "#f9cd83"; rr(d - 46, 34, 34, 92, 8); rr(d + 12, 34, 34, 92, 8);
  });
  g.fillStyle = CREAM; g.font = `700 34px ${T.font}`; g.textBaseline = "middle"; g.textAlign = "center";
  g.fillText("RELEASE LINE", c.width * (cab ? 0.55 : 0.5), 152);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
const destTexture = () => {
  const c = document.createElement("canvas"); c.width = 420; c.height = 110; const g = c.getContext("2d")!;
  g.fillStyle = "#0b0d12"; g.fillRect(0, 0, 420, 110); g.fillStyle = "#ffc251"; g.font = `700 74px ${T.monoFont}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("→ dev", 210, 58);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};

export const Train: React.FC = () => {
  const ready = useFontsReady();
  const f = useCurrentFrame(), t = f / 30;
  const zF = L.trainZ(t), spin = -zF / 0.42;
  const g = useMemo(() => ({ lead: shell(true), mid: shell(false), glass: screen(), wheel: new THREE.CylinderGeometry(0.42, 0.42, 0.12, 20).rotateZ(Math.PI / 2) }), []);
  const m = useMemo(() => ({
    body: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.08, side: THREE.DoubleSide }),
    glass: new THREE.MeshStandardMaterial({ color: "#101a2b", roughness: 0.12, metalness: 0.2, emissive: "#3a2c14", side: THREE.DoubleSide }),
    under: new THREE.MeshStandardMaterial({ color: "#14171d", roughness: 0.9 }),
    wheel: new THREE.MeshStandardMaterial({ color: "#8d949e", roughness: 0.4, metalness: 0.5 }),
    lamp: new THREE.MeshBasicMaterial({ color: "#fffaf0", toneMapped: false }),
    tail: new THREE.MeshBasicMaterial({ color: "#ff3b2f", toneMapped: false }),
    spill: new THREE.MeshBasicMaterial({ color: "#ffc877", transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending }),
  }), []);
  const tex = useMemo(() => {
    const side = (len: number, seed: number, cab: boolean) => new THREE.MeshBasicMaterial({ map: sideTexture(len, seed, cab), transparent: true, alphaTest: 0.4, toneMapped: false });
    return { end: side(CAR - NOSE - 0.3, 2, true), mid: side(CAR - 0.4, 5, false), dest: new THREE.MeshBasicMaterial({ map: destTexture(), toneMapped: false }) };
  }, [ready]);
  const n0 = ring(0);
  const car = (i: number) => {
    const end = i !== 1, len = end ? CAR - NOSE - 0.3 : CAR - 0.4, z = i * (CAR + GAP);
    // the last car is the first one turned round, so either end can lead
    return (
      <group key={i} position={[0, 0, i === 2 ? z + CAR : z]} rotation={[0, i === 2 ? Math.PI : 0, 0]}>
        <mesh geometry={end ? g.lead : g.mid} material={m.body} />
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[s * (HW + 0.012), 2.2, CAR - 0.2 - len / 2]} rotation={[0, (s * Math.PI) / 2, 0]} material={end ? tex.end : tex.mid}><planeGeometry args={[len, 2.3]} /></mesh>
            <mesh position={[s * 2.95, L.PLAT_Y + 0.012, CAR / 2 + (end ? 1 : 0)]} rotation={[-Math.PI / 2, 0, 0]} material={m.spill}><planeGeometry args={[1.5, CAR - (end ? 3 : 1)]} /></mesh>
          </group>
        ))}
        {[2.3, CAR - 2.1].map((bz) => (
          <group key={bz} position={[0, 0, bz]}>
            <mesh position={[0, 0.66, 0]} material={m.under}><boxGeometry args={[1.9, 0.34, 2.5]} /></mesh>
            {[-0.8, 0.8].flatMap((dz) => [-0.74, 0.74].map((x) => <mesh key={`${dz}${x}`} geometry={g.wheel} material={m.wheel} position={[x, 0.68, dz]} rotation={[spin, 0, 0]} />))}
          </group>
        ))}
        {i < 2 && <mesh position={[0, 2, CAR + GAP / 2]} material={m.under}><boxGeometry args={[1.9, 2.5, GAP + 0.1]} /></mesh>}
        {end && <>
          <mesh geometry={g.glass} material={m.glass} />
          <mesh position={[0, 1.66, -0.02]} rotation={[0, Math.PI, 0]} material={tex.dest}><planeGeometry args={[1.25, 0.33]} /></mesh>
          {[-0.66, 0.66].map((x) => <mesh key={x} position={[x * n0.w, 1.12, -0.01]} rotation={[Math.PI / 2, 0, 0]} material={i === 0 ? m.lamp : m.tail}><cylinderGeometry args={[0.15, 0.15, 0.06, 20]} /></mesh>)}
        </>}
      </group>
    );
  };
  // S01: reversed (cab at +z) coming up the line; its headlamp is the hook's, a glow that resolves into the train as it nears
  const rev = t < L.T_REV, mid = zF + L.TRAIN_LEN / 2, front = zF + L.TRAIN_LEN;
  const far = rev ? Math.min(1, Math.max(0, (L.KEYS[0].pos[2] - front - 14) / 46)) : 0; // full at the join, where the hook's lamp hands over
  const nz = rev ? front + 0.1 : zF - 0.1;
  return (
    <group>
      <group position={[0, 0, mid]} rotation={[0, rev ? Math.PI : 0, 0]}><group position={[0, 0, zF - mid]}>{[0, 1, 2].map(car)}</group></group>
      {[-1, 1].map((s) => <Glow key={s} p={[s * 0.64, 1.12, nz]} s={1.5} color="#fff0cf" o={0.75} fog={false} />)}
      <pointLight position={[0, 2.4, nz + (rev ? 4 : -4)]} color="#fff0d8" intensity={26} distance={22} decay={1.5} />
      {far > 0 && <group position={[0, 2.115, front + 0.4]}>
        <mesh><sphereGeometry args={[0.32, 16, 12]} /><meshBasicMaterial color="#fff4dc" fog={false} toneMapped={false} transparent opacity={far} /></mesh>
        <Glow p={[0, 0, 0]} s={18} color="#fff4dc" o={1.0 * far} fog={false} glare />
        <Glow p={[0, 0, 0.5]} s={60} color="#9fb0d0" o={0.27 * far} fog={false} glare />
        {/* its streak along the polished platform */}
        <group position={[-2.75, L.PLAT_Y - 2.1, 30]} rotation={[-Math.PI / 2, 0, 0]}><mesh><planeGeometry args={[1.5, 58]} />
          <meshBasicMaterial map={glowTex} color="#ffe9c4" transparent opacity={0.5 * far} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} toneMapped={false} /></mesh></group>
      </group>}
    </group>
  );
};
