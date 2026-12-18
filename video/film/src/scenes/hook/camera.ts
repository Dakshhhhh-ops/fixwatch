import * as THREE from "three";
import { plan } from "./plan";
import { HANDOFF } from "./handoff";

/** One continuous camera take: a Catmull-Rom path through keys, with time → path parameter mapped by a monotone
 *  cubic, so position, aim and velocity are all continuous (no cuts, no stops except the final landing). */
const HX = plan.head.stX, HY = plan.head.yTop; // #384's status unit: the macro subject and the leaf that hangs
const W = HANDOFF.wall, A = W.arch, AZ = (A.zFrom + A.zTo) / 2, AY = A.yFrom + 2.2;
const END = HANDOFF.camera;

type Key = { t: number; pos: [number, number, number]; look: [number, number, number]; fov: number; range: number; bokeh: number };
/** the pull-back: one straight dolly out, #384's status sliding to the top right as the titles come in. Distance grows by a
 *  steady ratio per second (eased at both ends), so it never lurches the way a linear move off a macro does. */
const D0 = 1.35, D1 = 22, PULL = [0.1, 3.9];
const pull = (t: number): Key => {
  const x = Math.min(1, Math.max(0, (t - PULL[0]) / (PULL[1] - PULL[0])));
  const d = D0 * (D1 / D0) ** (x * x * (3 - 2 * x) * 0.65 + x * 0.35), k = (d - D0) / (D1 - D0);
  const mix = (a: number[], b: number[]) => a.map((v, i) => v + (b[i] - v) * k) as [number, number, number];
  return { t, pos: mix([HX - 0.75, HY - 0.2, D0], [4.4, HY - 8.4, D1]), look: mix([HX - 0.2, HY, 0], [1.9, HY - 6.8, 0]), fov: 30 + 10 * k, range: 0.3 + 14 * k, bokeh: 6.5 - 4.5 * k };
};
export const KEYS: Key[] = [
  // macro on #384's flap, already easing back; the voice comes in at 1.3 s: "Sixty-eight OpenMinion issues are ..."
  ...[0, 0.5, 1, 1.4, 1.8, 2.2, 2.6, 3, 3.4, 3.9].map(pull),
  // the hold: the titles of real issues, every row awaiting release; a slow drift in along the rows
  { t: 5.9, pos: [3.4, HY - 7, 21], look: [1.9, HY - 5.7, 0], fov: 40, range: 14, bokeh: 1.6 },
  // "... already in the package you installed?": in along the heading to LATEST RELEASE 0.1.27
  { t: 7.15, pos: [8.6, HY - 0.4, 9.2], look: [8.8, HY + 0.1, 0], fov: 38, range: 6, bokeh: 2.5 },
  // ... and onto #384, which lets go on "installed?" and hangs
  { t: 8.1, pos: [HX - 1.0, HY + 0.5, 4.5], look: [HX - 0.15, HY + 0.05, 0], fov: 34, range: 2.2, bokeh: 3.5 },
  { t: 9.1, pos: [HX - 0.5, HY + 0.4, 3.7], look: [HX, HY, 0], fov: 34, range: 1.8, bokeh: 3.5 },
  // a calm move away from the question: back and round to the right, through the hall's arch, out to the platform
  { t: 10.1, pos: [HX + 2.6, HY - 0.3, 10], look: [HX + 3.4, HY - 0.5, 0], fov: 38, range: 12, bokeh: 1.8 },
  { t: 11.0, pos: [HX + 8, AY + 0.6, AZ + 2], look: [HX + 15.6, AY + 0.3, 0], fov: 40, range: 14, bokeh: 1.5 },
  { t: 11.8, pos: [W.x + 1.2, AY + 0.1, AZ + 0.8], look: [W.x + 12, AY - 0.3, -6], fov: 40, range: 20, bokeh: 1.4 },
  { t: 13.0, pos: [...END.pos], look: [...END.look], fov: END.fov, range: 60, bokeh: 1.2 },
];

const posC = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k.pos)), false, "centripetal");
const lookC = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k.look)), false, "centripetal");
const optC = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(k.fov, k.range, k.bokeh)), false, "catmullrom", 0.5);

// monotone cubic (Fritsch–Carlson) from time to key index; zero slope at the end so the camera lands softly
const ts = KEYS.map((k) => k.t), n = KEYS.length;
const sec = ts.slice(0, -1).map((t, i) => 1 / (ts[i + 1] - t));
const m = ts.map((_, i) => (i === 0 ? sec[0] : i === n - 1 ? 0 : Math.min((sec[i - 1] + sec[i]) / 2, 3 * sec[i - 1], 3 * sec[i])));
const toU = (t: number) => {
  if (t <= 0) return 0;
  if (t >= ts[n - 1]) return n - 1;
  let i = 0;
  while (ts[i + 1] < t) i++;
  const h = ts[i + 1] - ts[i], s = (t - ts[i]) / h;
  const h00 = 2 * s ** 3 - 3 * s ** 2 + 1, h10 = s ** 3 - 2 * s ** 2 + s, h01 = -2 * s ** 3 + 3 * s ** 2, h11 = s ** 3 - s ** 2;
  return h00 * i + h10 * h * m[i] + h01 * (i + 1) + h11 * h * m[i + 1];
};

export const camAt = (t: number) => {
  const u = Math.min(1, Math.max(0, toU(t) / (n - 1)));
  const o = optC.getPoint(u);
  return { pos: posC.getPoint(u), look: lookC.getPoint(u), fov: o.x, range: Math.max(0.15, o.y), bokeh: Math.max(0, o.z) };
};

// self-check: the camera goes through the arch opening, not the wall
for (let t = 11.0; t < 13.0; t += 0.01) {
  const p = camAt(t).pos;
  if (Math.abs(p.x - HANDOFF.wall.x) < HANDOFF.wall.thickness && (p.z < A.zFrom + 0.6 || p.z > A.zTo - 0.6 || p.y < A.yFrom + 0.5 || p.y > A.yTop - 0.5))
    console.warn(`hook camera clips the arch at ${t.toFixed(2)}s`, p);
}
