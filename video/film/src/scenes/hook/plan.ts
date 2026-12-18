import * as THREE from "three";
import { P, T } from "../../theme";
import { styleFor } from "../../world/flap";
import planJson from "./plan.json";

/** The flip plan (scripts/hook_plan.py) and the split-flap state machine.
 *  A unit is a real Solari mechanism: a fixed top half, a fixed bottom half and a leaf hinged on the centre line.
 *  Flipping A → B: the leaf (front = A top, back = B bottom) falls 0 → 180° towards the viewer, uncovering B's top
 *  on the fixed top half and landing over A's bottom. */
export type Kind = "char" | "status" | "num";
export type Flip = [number, number, number, number]; // t (s), label index, duration (s), kind (2 = falls, catches half-way, hangs)
export type Unit = { k: Kind; x: number; y: number; w: number; i0: number; f: Flip[] };
export const plan = planJson as unknown as {
  labels: string[]; units: Unit[]; hero: number; catch: number; settled: number;
  head: { TW: number; TH: number; PX: number; PY: number; NUMW: number; STW: number; CHW: number; headY: number; numX: number; stX: number; yTop: number; yBot: number };
};
export const TH = plan.head.TH;

/** top / bottom fixed halves, leaf front / back (label indices) and the leaf angle (0 = up, PI = landed) */
export type FS = { top: number; bot: number; lf: number; lb: number; th: number };

// the unresolved leaf: it lets go, falls a quarter turn, catches on something and hangs there, trembling slightly
export const CATCH_AT = 0.46 * Math.PI;
const hang = (tau: number) =>
  tau < 0.2 ? CATCH_AT * (tau / 0.2) ** 2
  : CATCH_AT * (1 - 0.13 * Math.exp(-(tau - 0.2) * 6) * Math.cos((tau - 0.2) * 28)) + 0.008 * Math.sin(tau * 17) * Math.exp(-(tau - 0.2) * 0.8);

export const unitState = (u: Unit, t: number): FS => {
  const f = u.f;
  let i = -1;
  for (let k = 0; k < f.length && f[k][0] <= t; k++) i = k;
  if (i < 0) return { top: u.i0, bot: u.i0, lf: u.i0, lb: u.i0, th: 0 };
  const [t0, lab, d, kind] = f[i];
  const prev = i > 0 ? f[i - 1][1] : u.i0;
  const p = (t - t0) / d;
  if (kind === 2) return { top: lab, bot: prev, lf: prev, lb: lab, th: hang(t - t0) };
  if (p < 1) return { top: lab, bot: prev, lf: prev, lb: lab, th: Math.PI * p * p }; // gravity: θ ∝ t²
  const b = t - t0 - d; // a small rebound off the stop
  const bounce = b < 0.1 ? 0.22 * Math.sin((Math.PI * b) / 0.1) * (1 - b / 0.1) : 0;
  return { top: lab, bot: lab, lf: lab, lb: lab, th: bounce > 0.002 ? Math.PI - bounce : 0 };
};

// ---------- one atlas for every face of every unit (instanced meshes pick their cell per instance) ----------
const ASPECT: Record<string, number> = { char: plan.head.CHW / TH, status: plan.head.STW / TH, num: plan.head.NUMW / TH };
const CH = 144, GUT = 6;

let atlas: { tex: THREE.CanvasTexture; rect: Map<string, [number, number, number, number]> } | null = null;
export const getAtlas = () => {
  if (atlas) return atlas;
  const need = new Map<string, { cls: string; label: string }>();
  for (const u of plan.units) {
    const cls = u.k;
    for (const li of [u.i0, ...u.f.map((x) => x[1])]) need.set(`${cls}|${li}`, { cls, label: plan.labels[li] });
  }
  const W = 4096;
  const items = [...need.entries()].sort((a, b) => ASPECT[b[1].cls] - ASPECT[a[1].cls]);
  const pos: [string, number, number, number][] = [];
  let x = 0, y = 0;
  for (const [key, v] of items) {
    const w = Math.round(CH * ASPECT[v.cls]) + GUT * 2;
    if (x + w > W) { x = 0; y += CH + GUT * 2; }
    pos.push([key, x, y, w]); x += w;
  }
  const H = Math.pow(2, Math.ceil(Math.log2(y + CH + GUT * 2)));
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  const rect = new Map<string, [number, number, number, number]>();
  for (const [key, px, py, pw] of pos) {
    const { cls, label } = need.get(key)!;
    const st = styleFor(cls === "char" ? "" : label); // a title's "~" is a letter, not a verdict
    g.fillStyle = st.bg; g.fillRect(px, py, pw, CH + GUT * 2);
    const x0 = px + GUT, y0 = py + GUT, w = pw - GUT * 2;
    const gr = g.createLinearGradient(0, y0, 0, y0 + CH);
    gr.addColorStop(0, "rgba(255,255,255,0.10)"); gr.addColorStop(0.49, "rgba(0,0,0,0)"); gr.addColorStop(0.51, "rgba(0,0,0,0.06)"); gr.addColorStop(1, "rgba(0,0,0,0.16)");
    g.fillStyle = gr; g.fillRect(x0, y0, w, CH);
    if (label) {
      g.fillStyle = st.fg; g.textAlign = "center"; g.textBaseline = "middle";
      let px2 = CH * (cls === "char" ? 0.74 : cls === "num" ? 0.7 : 0.56);
      g.font = `600 ${px2}px ${T.monoFont}`;
      const mw = g.measureText(label).width;
      if (mw > w * 0.9) { px2 *= (w * 0.9) / mw; g.font = `600 ${px2}px ${T.monoFont}`; }
      g.fillText(label, x0 + w / 2, y0 + CH / 2 + px2 * 0.04);
    }
    // bevels: a lit top edge, a dark bottom edge, and the split each half meets at
    g.fillStyle = "rgba(255,255,255,0.22)"; g.fillRect(x0, y0, w, 3);
    g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(x0, y0 + CH - 3, w, 3);
    g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(x0, y0 + CH / 2 - 2, w, 4);
    rect.set(key, [x0 / W, 1 - (y0 + CH) / H, w / W, CH / H]);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  atlas = { tex, rect };
  return atlas;
};
export const rectOf = (u: Unit, li: number) => getAtlas().rect.get(`${u.k}|${li}`)!;

/** Patch a standard/physical material so each instance samples its own atlas cell (attribute aRect = u0 v0 du dv). */
export const atlasMaterial = <M extends THREE.MeshStandardMaterial>(m: M, tag: string) => {
  m.onBeforeCompile = (s) => {
    s.vertexShader = "attribute vec4 aRect;\n" + s.vertexShader.replace("#include <uv_vertex>", "#include <uv_vertex>\nvMapUv = aRect.xy + uv * aRect.zw;");
  };
  m.customProgramCacheKey = () => "atlas-" + tag;
  return m;
};

// ---------- unit geometry (normalised: scale x by width, y by height) ----------
export const GAP = 0.018; // the dark split between the halves
const half = (top: boolean, z: number) => {
  const g = new THREE.PlaneGeometry(1, 0.5 - GAP / 2);
  g.translate(0, top ? 0.25 + GAP / 4 : -0.25 - GAP / 4, z);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setY(i, top ? 0.5 + uv.getY(i) * 0.5 : uv.getY(i) * 0.5);
  return g;
};
export const LEAF_T = 0.012; // leaf thickness (world units, z is not scaled)
export const geos = () => {
  const leafBack = half(false, LEAF_T / 2);
  leafBack.rotateX(Math.PI); // the back of the leaf carries the NEXT face's bottom half, upright once it has fallen
  const edge = new THREE.BoxGeometry(1, 0.5 - GAP / 2, LEAF_T * 0.9);
  edge.translate(0, 0.25 + GAP / 4, 0);
  return { top: half(true, -0.035), bot: half(false, -0.012), leafFront: half(true, LEAF_T / 2), leafBack, edge };
};

export const ink = new THREE.Color(P.ink);
