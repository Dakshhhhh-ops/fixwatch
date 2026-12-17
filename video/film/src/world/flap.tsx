import React, { useEffect, useMemo, useState } from "react";
import { continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { P, T } from "../theme";
import { INOUT } from "../lib/anim";

/** The film's world: split-flap tiles that really flip (two static halves + a hinged leaf with a front and a back),
 *  the off-white hall they hang in, and a camera that follows keyframes. Everything is a function of the frame. */

// ---------- fonts must be loaded before any canvas texture is drawn ----------
export const useFontsReady = () => {
  const [ready, setReady] = useState(false);
  const [h] = useState(() => delayRender("flap fonts"));
  useEffect(() => {
    const fam = T.monoFont.split(",")[0].replace(/"/g, "").trim();
    Promise.all([700, 500].map((w) => document.fonts.load(`${w} 64px "${fam}"`)))
      .then(() => document.fonts.ready)
      .then(() => setReady(true))
      .catch(() => setReady(true));
  }, [h]);
  useEffect(() => {
    if (!ready) return;
    // let the ThreeCanvas mount and take its own delayRender before this one is released
    const id = requestAnimationFrame(() => requestAnimationFrame(() => continueRender(h)));
    return () => cancelAnimationFrame(id);
  }, [ready, h]);
  return ready;
};

// ---------- faces ----------
export type Face = { label: string; bg?: string; fg?: string; size?: number; align?: "center" | "left"; res?: number };

/** Dashboard colours for a status word; anything else is a near-black flap with off-white type. */
export const styleFor = (label: string): { bg: string; fg: string } => {
  const l = label.trim();
  if (l === "BUG" || l === "FAIL" || l === "GAP") return { bg: P.bugBg, fg: P.bug };
  if (l === "ok" || l === "PASS" || l.startsWith("FIXED") || l === "COVERED") return { bg: P.okBg, fg: P.ok };
  if (l === "n/a" || l === "err" || l === "inst" || l === "~" || l === "HOLD") return { bg: P.errBg, fg: P.err };
  return { bg: P.ink, fg: P.bg };
};

const texCache = new Map<string, THREE.CanvasTexture>();
/** One canvas texture per (label, colours, aspect). The hairline split and a soft top-light are painted in. */
export const faceTex = (f: Face, aspect: number): THREE.CanvasTexture => {
  const st = styleFor(f.label);
  const bg = f.bg ?? st.bg, fg = f.fg ?? st.fg;
  const key = `${f.label}|${bg}|${fg}|${aspect.toFixed(3)}|${f.size ?? 0}|${f.align ?? "c"}|${f.res ?? 192}`;
  const hit = texCache.get(key);
  if (hit) return hit;
  const H = f.res ?? 192, W = Math.min(4096, Math.round(H * aspect));
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // matte grain + top light, so faces don't read as flat UI
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "rgba(255,255,255,0.07)"); grad.addColorStop(0.5, "rgba(0,0,0,0.0)"); grad.addColorStop(1, "rgba(0,0,0,0.10)");
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  if (f.label) {
    const fam = T.monoFont;
    let px = f.size ? f.size * H : H * (f.label.length === 1 ? 0.66 : 0.56);
    g.font = `600 ${px}px ${fam}`;
    const maxW = W * 0.88;
    const w = g.measureText(f.label).width;
    if (w > maxW) { px *= maxW / w; g.font = `600 ${px}px ${fam}`; }
    g.fillStyle = fg; g.textBaseline = "middle";
    g.textAlign = f.align === "left" ? "left" : "center";
    g.fillText(f.label, f.align === "left" ? W * 0.06 : W / 2, H / 2 + px * 0.04);
  }
  // the hairline split across the middle
  g.fillStyle = "rgba(0,0,0,0.55)"; g.fillRect(0, H / 2 - H / 96, W, H / 48);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  texCache.set(key, t);
  return t;
};

// half-plane geometries with UVs mapped to the top / bottom half of a face texture
const geoCache = new Map<string, THREE.PlaneGeometry>();
const halfGeo = (w: number, h: number, half: "top" | "bot" | "full") => {
  const key = `${w.toFixed(4)}|${h.toFixed(4)}|${half}`;
  const hit = geoCache.get(key);
  if (hit) return hit;
  const g = new THREE.PlaneGeometry(w, half === "full" ? h : h / 2);
  if (half !== "full") {
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setY(i, half === "top" ? 0.5 + uv.getY(i) * 0.5 : uv.getY(i) * 0.5);
    uv.needsUpdate = true;
  }
  geoCache.set(key, g);
  return g;
};

const matCache = new Map<THREE.Texture, THREE.MeshStandardMaterial>();
const mat = (t: THREE.Texture) => {
  let m = matCache.get(t);
  if (!m) { m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.82, metalness: 0 }); matCache.set(t, m); }
  return m;
};

export type Step = Face & { at: number }; // at: frame the flap starts flipping to this face

/** Where a flap is at frame f: the old face, the new face and the leaf angle (0 = flat, PI = landed). */
export const flapState = (seq: Step[], f: number, flipFrames: number) => {
  let i = -1;
  for (let k = 0; k < seq.length; k++) if (seq[k].at <= f) i = k;
  if (i < 0) return { from: seq[0], to: seq[0], theta: 0, flipping: false, idx: -1 };
  const from = i > 0 ? seq[i - 1] : { label: "", at: 0 };
  const p = (f - seq[i].at) / flipFrames;
  if (p >= 1) {
    // a small mechanical bounce after landing
    const b = (f - seq[i].at - flipFrames);
    const bounce = b < 5 ? Math.sin((b / 5) * Math.PI) * 0.16 * (1 - b / 5) : 0;
    return { from: seq[i], to: seq[i], theta: bounce > 0.001 ? Math.PI - bounce : 0, flipping: bounce > 0.001, idx: i, bounceOf: seq[i] };
  }
  return { from, to: seq[i], theta: Math.PI * p * p, flipping: true, idx: i };
};

/** A split-flap tile. size [w, h] in world units. Not flipping → one mesh (cheap); flipping → halves + a leaf. */
export const Flap: React.FC<{ seq: Step[]; size: [number, number]; position: [number, number, number];
  rotation?: [number, number, number]; flipFrames?: number; blank?: Face; solid?: boolean }> = ({
  seq, size, position, rotation, flipFrames = 6, blank = { label: "" }, solid = false }) => {
  const f = useCurrentFrame();
  const [w, h] = size;
  const aspect = w / h;
  const s = flapState(seq, f, flipFrames);
  const before = s.idx < 0;
  const toFace = before ? blank : s.to;
  const fromFace = before ? blank : (s.from.label === "" && s.idx === 0 ? blank : s.from);
  const tTo = faceTex(toFace, aspect);
  const body = (
    <mesh position={[0, 0, -0.02]}>
      <boxGeometry args={[w * 1.02, h * 1.02, 0.03]} />
      <meshStandardMaterial color={P.ink} roughness={0.9} />
    </mesh>
  );
  if (!s.flipping) {
    // at rest: one face mesh (the board's backing shows in the gaps), so a 1,000-tile board stays cheap
    return (
      <group position={position} rotation={rotation}>
        {solid && body}
        <mesh geometry={halfGeo(w, h, "full")} material={mat(tTo)} />
      </group>
    );
  }
  const tFrom = faceTex(s.bounceOf ? s.bounceOf : fromFace, aspect);
  const gap = h * 0.012;
  return (
    <group position={position} rotation={rotation}>
      {body}
      {/* static top half: the NEW face, revealed as the leaf falls */}
      <mesh geometry={halfGeo(w, h, "top")} material={mat(tTo)} position={[0, h / 4 + gap / 2, 0]} />
      {/* static bottom half: the OLD face, until the leaf lands on it */}
      <mesh geometry={halfGeo(w, h, "bot")} material={mat(s.bounceOf ? tTo : tFrom)} position={[0, -h / 4 - gap / 2, 0]} />
      {/* the leaf, hinged at the split: front = old top half, back = new bottom half */}
      <group position={[0, 0, 0.004]} rotation={[s.theta, 0, 0]}>
        <mesh geometry={halfGeo(w, h, "top")} material={mat(tFrom)} position={[0, h / 4 + gap / 2, 0]} />
        <mesh geometry={halfGeo(w, h, "bot")} material={mat(tTo)} position={[0, h / 4 + gap / 2, -0.001]} rotation={[Math.PI, 0, 0]} />
      </group>
    </group>
  );
};

// ---------- camera ----------
export type CamKey = { t: number; pos: [number, number, number]; look: [number, number, number]; fov?: number };

export const camAt = (keys: CamKey[], sec: number) => {
  const k = keys.length ? keys : [{ t: 0, pos: [0, 0, 10], look: [0, 0, 0] } as CamKey];
  let i = 0;
  while (i < k.length - 1 && sec >= k[i + 1].t) i++;
  const a = k[i], b = k[Math.min(i + 1, k.length - 1)];
  const span = Math.max(1e-6, b.t - a.t);
  const e = a === b ? 0 : INOUT(Math.min(1, Math.max(0, (sec - a.t) / span)));
  const L = (x: number[], y: number[]) => x.map((v, j) => v + (y[j] - v) * e) as [number, number, number];
  return { pos: L(a.pos, b.pos), look: L(a.look, b.look), fov: (a.fov ?? 34) + ((b.fov ?? 34) - (a.fov ?? 34)) * e };
};

/** Sets the R3F camera from keyframes every frame (no useFrame). */
export const CamRig: React.FC<{ keys: CamKey[]; shake?: number }> = ({ keys, shake = 0 }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { camera } = useThree();
  const c = camAt(keys, f / fps);
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(c.pos[0] + Math.sin(f * 2.1) * shake, c.pos[1] + Math.cos(f * 2.7) * shake, c.pos[2]);
  cam.fov = c.fov; cam.updateProjectionMatrix();
  cam.lookAt(...c.look); cam.updateMatrixWorld();
  return null;
};

/** Same camera outside the canvas, to pin HTML labels to world points. */
export const useProjector = (keys: CamKey[]) => {
  const f = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const cam = useMemo(() => new THREE.PerspectiveCamera(34, W / H, 0.1, 400), [W, H]);
  const c = camAt(keys, f / fps);
  cam.fov = c.fov; cam.position.set(...c.pos); cam.lookAt(...c.look); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  return (x: number, y: number, z: number): [number, number] => {
    const q = new THREE.Vector3(x, y, z).project(cam);
    return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H];
  };
};

// ---------- the hall ----------
/** Off-white plaster hall lit like a page in daylight; `dark` drops it to one key light (the refusal). */
export const Hall: React.FC<{ dark?: number; floorY?: number; wallZ?: number; spill?: { color: string; amount: number; pos: [number, number, number] } }> = ({ dark = 0, floorY = -7.5, wallZ = -3, spill }) => {
  const wall = useMemo(() => new THREE.Color(P.bg).lerp(new THREE.Color("#0e0f11"), dark), [dark]);
  return (
    <>
      <hemisphereLight args={[P.bg, P.line, 1.6 * (1 - dark * 0.85)]} />
      <directionalLight position={[-8, 14, 12]} intensity={1.5 * (1 - dark * 0.3)} color="#fffaf2" />
      <directionalLight position={[10, 4, 8]} intensity={0.35 * (1 - dark)} />
      {spill && spill.amount > 0 && <pointLight position={spill.pos} color={spill.color} intensity={40 * spill.amount} distance={18} />}
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, floorY, 0]}>
        <planeGeometry args={[240, 240]} />
        <meshStandardMaterial color={wall} roughness={0.95} />
      </mesh>
      {/* far wall */}
      <mesh position={[0, floorY + 40, wallZ]}>
        <planeGeometry args={[240, 80]} />
        <meshStandardMaterial color={wall} roughness={0.97} />
      </mesh>
      {/* side pillars */}
      {[-1, 1].map((sd) => Array.from({ length: 4 }).map((_, i) => (
        <mesh key={`${sd}${i}`} position={[sd * 34, floorY + 22, 6 + i * 14]}>
          <boxGeometry args={[1.6, 44, 1.6]} />
          <meshStandardMaterial color={wall} roughness={0.9} />
        </mesh>
      )))}
    </>
  );
};

/** A board frame: near-black backing with a thin off-white rule, behind a grid of flaps. */
export const BoardFrame: React.FC<{ w: number; h: number; position: [number, number, number]; rotation?: [number, number, number] }> = ({ w, h, position, rotation }) => (
  <group position={position} rotation={rotation}>
    <mesh position={[0, 0, -0.08]}>
      <boxGeometry args={[w + 0.6, h + 0.6, 0.12]} />
      <meshStandardMaterial color={P.ink} roughness={0.85} />
    </mesh>
    <mesh position={[0, -h / 2 - 0.42, 0.0]}>
      <boxGeometry args={[w + 0.6, 0.04, 0.02]} />
      <meshBasicMaterial color={P.bg} />
    </mesh>
  </group>
);

/** Glass-free canvas defaults for every 3D scene: flat colour (no tone mapping) so the palette matches the dashboard. */
export const canvasGl = { antialias: true, toneMapping: THREE.NoToneMapping } as const;
