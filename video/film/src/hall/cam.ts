import * as THREE from "three";
import { INOUT, OUT } from "../lib/anim";

/** The one camera of the hall. Keys are in hall seconds (0 = S01 start). A key may carry `via`, a bezier control point
 *  for the path that arrives at it, so a move can arc round a pillar or crane over a board without stopping halfway. */
export type V3 = [number, number, number];
export type Ease = "io" | "out" | "in" | "dec" | "lin"; // dec mirrors in, so a move can pass through a key at speed
export type Key = { t: number; pos: V3; look: V3; fov?: number; via?: V3; ease?: Ease; shake?: number; hand?: number };

const E: Record<Ease, (x: number) => number> = { io: INOUT, out: OUT, in: (x) => x * x * x, dec: (x) => 1 - (1 - x) ** 3, lin: (x) => x };

export const lerp3 = (a: V3, b: V3, e: number): V3 => [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e];
const bez = (a: V3, c: V3, b: V3, e: number): V3 => lerp3(lerp3(a, c, e), lerp3(c, b, e), e);

/** Smooth noise from summed sines (deterministic, no Math.random). */
const n1 = (t: number, s: number) => Math.sin(t * 0.61 + s) * 0.5 + Math.sin(t * 1.37 + s * 2.1) * 0.3 + Math.sin(t * 2.93 + s * 3.7) * 0.2;

export type Pose = { pos: V3; look: V3; fov: number; shake: number; hand: number; speed: number };

const raw = (keys: Key[], t: number): { pos: V3; look: V3; fov: number; shake: number; hand: number } => {
  let i = 0;
  while (i < keys.length - 1 && t >= keys[i + 1].t) i++;
  const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
  if (a === b || t <= a.t) return { pos: a.pos, look: a.look, fov: a.fov ?? 34, shake: a.shake ?? 0, hand: a.hand ?? 1 };
  const x = Math.min(1, (t - a.t) / Math.max(1e-6, b.t - a.t));
  const e = E[b.ease ?? "io"](x);
  return {
    pos: b.via ? bez(a.pos, b.via, b.pos, e) : lerp3(a.pos, b.pos, e),
    look: lerp3(a.look, b.look, e),
    fov: (a.fov ?? 34) + ((b.fov ?? 34) - (a.fov ?? 34)) * e,
    shake: (a.shake ?? 0) + ((b.shake ?? 0) - (a.shake ?? 0)) * e,
    hand: (a.hand ?? 1) + ((b.hand ?? 1) - (a.hand ?? 1)) * e,
  };
};

/** Pose at hall second t: the keyed path + a light handheld drift (scaled to the distance, so a push-in on a screen
 *  wobbles a few pixels, not metres) + slow lens breathing. */
export const poseAt = (keys: Key[], t: number): Pose => {
  const r = raw(keys, t);
  const r2 = raw(keys, t + 1 / 30);
  const d = Math.hypot(r.pos[0] - r.look[0], r.pos[1] - r.look[1], r.pos[2] - r.look[2]);
  const a = 0.0045 * d * r.hand;
  const pos: V3 = [r.pos[0] + n1(t, 1) * a, r.pos[1] + n1(t, 2) * a * 0.7, r.pos[2] + n1(t, 3) * a * 0.5];
  const look: V3 = [r.look[0] + n1(t * 0.8, 4) * a * 0.6, r.look[1] + n1(t * 0.8, 5) * a * 0.5, r.look[2]];
  if (r.shake > 0) {
    pos[0] += Math.sin(t * 61) * r.shake; pos[1] += Math.cos(t * 47) * r.shake;
  }
  const speed = Math.hypot(r2.pos[0] - r.pos[0], r2.pos[1] - r.pos[1], r2.pos[2] - r.pos[2]) * 30 / Math.max(0.5, d);
  return { pos, look, fov: r.fov * (1 + 0.007 * Math.sin(t * 0.73)), shake: r.shake, hand: r.hand, speed };
};

export const applyPose = (cam: THREE.PerspectiveCamera, p: Pose) => {
  cam.position.set(...p.pos);
  cam.fov = p.fov;
  cam.near = 0.05; cam.far = 400;
  cam.updateProjectionMatrix();
  cam.lookAt(...p.look);
  cam.updateMatrixWorld(true);
  cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
};

// ---------- stations: local frames placed in the hall ----------
export type St = { p: V3; ry: number; s: number };
/** local → world (rotation about y, uniform scale, then translate; same as a three group). */
export const toW = (st: St, v: V3): V3 => {
  const c = Math.cos(st.ry), s = Math.sin(st.ry);
  return [st.p[0] + st.s * (v[0] * c + v[2] * s), st.p[1] + st.s * v[1], st.p[2] + st.s * (-v[0] * s + v[2] * c)];
};
export const keyW = (st: St, k: Key): Key => ({ ...k, pos: toW(st, k.pos), look: toW(st, k.look), via: k.via ? toW(st, k.via) : undefined });

/** A flat panel (CSS) of pw × ph px whose centre sits at `p`, facing its +z (rotated ry), `w` metres wide. */
export type Panel = { p: V3; ry: number; pw: number; ph: number; w: number; rx?: number };
export const panelSt = (pn: Panel): St => ({ p: pn.p, ry: pn.ry, s: pn.w / pn.pw });
/** Panel px (from its top-left) → world. */
export const panelPt = (pn: Panel, x: number, y: number, z = 0): V3 => toW(panelSt(pn), [x - pn.pw / 2, pn.ph / 2 - y, z / (pn.w / pn.pw)]);

const FOV = 34, VH = 1080;
/** Camera key framing a px box of a panel so that 1 panel px = `mag` screen px. yaw/pitch (radians) swing the camera
 *  off the normal for real perspective; `dx`/`dy` (screen px) shift the framing. */
export const frame = (pn: Panel, box: { x: number; y: number; w: number; h: number }, mag: number, t: number,
  o: { yaw?: number; pitch?: number; fov?: number; ease?: Ease; via?: V3; hand?: number } = {}): Key => {
  const fov = o.fov ?? FOV;
  const s = pn.w / pn.pw;
  const Hv = (s * VH) / mag;
  const d = Hv / (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)));
  const target = panelPt(pn, box.x + box.w / 2, box.y + box.h / 2);
  const yaw = pn.ry + (o.yaw ?? 0), pitch = o.pitch ?? 0;
  const dir: V3 = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  return { t, pos: [target[0] + dir[0] * d, target[1] + dir[1] * d, target[2] + dir[2] * d], look: target, fov, ease: o.ease, via: o.via, hand: o.hand };
};
