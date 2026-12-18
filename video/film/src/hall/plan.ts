import { film, type Scene } from "../filmData";
import { D } from "../data";
import { boardLayout, BOARD } from "../scenes/Board";
import { frame, Key, Panel, St, keyW, toW, V3 } from "./cam";
import { SCREEN_PX, CHROME } from "./ScreenPanel";
import { GAP } from "../scenes/Arch3D";

/** Where everything stands in the hall, when each beat plays (hall seconds: 0 = S01 start), and the one camera path. */
export const FPS = 30;
const scenes = film.scenes;
const HOOK = scenes[0];
export const HALL_FROM = Math.round(HOOK.duration * FPS); // hall frame 0 in film frames

type Piece = { t0: number; t1: number; f0: number; df: number; props: any };
const sceneF0: Record<string, number> = {};
{
  let acc = 0;
  scenes.slice(1).forEach((s) => { sceneF0[s.id] = acc; acc += Math.round(s.duration * FPS); });
  sceneF0.__end = acc;
}
export const HALL_FRAMES = sceneF0.__end;

/** A group of shots inside a multi scene, exactly as Film's Multi cut them (edges by share, rounded to frames). */
const group = (id: string, g: string): Piece => {
  const s = scenes.find((x) => x.id === id)! as Extract<Scene, { type: "multi" }>;
  const dur = Math.round(s.duration * FPS);
  const tot = s.shots.reduce((a, x) => a + x.share, 0);
  const edges = [0]; let acc = 0;
  s.shots.forEach((x, i) => { acc += x.share; edges.push(i === s.shots.length - 1 ? dur : Math.round((acc / tot) * dur)); });
  const idx = s.shots.map((x, i) => ((x.group ?? `_${i}`) === g ? i : -1)).filter((i) => i >= 0);
  const a = edges[idx[0]], b = edges[idx[idx.length - 1] + 1];
  const f0 = sceneF0[id] + a;
  return { f0, df: b - a, t0: f0 / FPS, t1: (f0 + b - a) / FPS, props: s.shots[idx[0]] };
};
const whole = (id: string): Piece => {
  const s = scenes.find((x) => x.id === id)!;
  const f0 = sceneF0[id], df = Math.round(s.duration * FPS);
  return { f0, df, t0: f0 / FPS, t1: (f0 + df) / FPS, props: s };
};

export const PC = {
  d1: group("S01", "d1"), t: group("S02", "t"), b: group("S03", "b"), d: group("S04", "d"),
  w: group("S05", "w"), g3: group("S05", "g3"), r: group("S06", "r"), l: group("S07", "l"),
  q: group("S08", "q"), g2: group("S08", "g2"), wl: group("S08", "wl"), g1: group("S09", "_0"), p: group("S09", "p"),
  a: group("S10", "a"), tb: group("S10", "t"), k: group("S11", "k"), k0: group("S12", "_0"), f: group("S12", "f"),
  pair: group("S12", "_3"), end: whole("END"),
};

// ---------------- the line and what stands along it ----------------
// One railway line runs from the departures hall down a long lit train shed (−z is forward). Each station is a released
// wheel. Track centre x = 0; platforms either side (top at PLAT_Y). Product captures stand on the platform edges facing
// outward, so the camera (on the platform) sees the line, the moving train and the far platform behind every page.
export const PLAT_Y = 1.0;
export const STATION_NAMES = D.dash.versions;                      // 0.1.10 … 0.1.27, dev
export const STATION_Z = [-20, -41, -62, -83, -104, -125, -146, -167, -188, -209, -230, -251, -265, -279, -293, -307, -321, -335, -362];
export const LINE_END = -372;                                      // buffer stops
const scr = (p: V3, ry: number, w: number): Panel => ({ p, ry, pw: SCREEN_PX.w, ph: SCREEN_PX.h, w });
const L_ = -Math.PI / 2, R_ = Math.PI / 2;                          // left-edge pages face −x, right-edge pages face +x
const EDGE = 3.4, PY = 4.2;
export const DASH = scr([-9.6, PY, 2], -0.25, 4.6);                   // 0.1.10's board: the live dashboard, just out of the hook's last frame (left)
export const DASH2 = scr([EDGE, PY, -63], R_, 4.6);                 // 0.1.12's board: the same page, #384 open
export const ENTR: St = { p: [8.2, 9.2, -364], ry: 0, s: 0.36 };    // dev's departures board
export const FIXW: St = { p: [0, 8.7, -34], ry: 0, s: 0.6 };        // the wordmark on a gantry over the line
export const TICKER: Panel = { p: [0, 7.35, -33.9], ry: 0, pw: 3000, ph: 110, w: 7.2 };
export const BOARDST: St = { p: [-4.6, 6.0, -50], ry: L_, s: 0.25 };  // the timetable: rows = issues, columns = stations
export const BL = boardLayout(D.dash.versions.length, D.dash.rows.length);
export const BOARD_CX = (BL.numX - BOARD.NUMW / 2 + BL.stX + BOARD.STW / 2) / 2;
export const HEAD: St = { p: toW(BOARDST, [BOARD_CX, BL.yTop + BOARD.PY * 4.15, 0.15]), ry: BOARDST.ry, s: 0.27 };
export const G3 = scr([-EDGE, PY, -84], L_, 4.6);                   // 0.1.13: CI
export const RIG: St = { p: [5.0, PLAT_Y + 1.85, -105], ry: R_ - 0.3, s: 0.3 };  // 0.1.14: the agent's terminal and flap
const rigPanel = (x: number, y: number, z: number, pw: number, ph: number, wLocal: number): Panel => ({ p: toW(RIG, [x, y, z]), ry: RIG.ry, pw, ph, w: wLocal * RIG.s });
// the old refusal frame (1920×1080 at the flap's depth, seen from local (3.2, 0.2, 15.4) at fov 30) placed in the rig
export const RIG_HTML = rigPanel(3.2, 0.2 - 0.2, 0, 1920, 1080, 2 * 15.4 * Math.tan((15 * Math.PI) / 180) * (1920 / 1080));
export const DIGEST = rigPanel(21.5, 0.7, -3.5, 1920, 1080, 12.5);
export const G4 = scr([EDGE, PY + 0.2, -146], R_, 4.8);             // 0.1.16: upstream
export const G2 = scr([EDGE, PY + 0.2, -154], R_, 4.8);
export const WALLST: St = { p: [-4.4, PLAT_Y + 3.3, -173], ry: L_, s: 0.5 };   // 0.1.17: the checklist wall
export const G1 = scr([-EDGE, PY, -189], L_, 4.6);                  // 0.1.18: the SDK's probe page
export const PROBEST: St = { p: [-4.6, PLAT_Y + 4.6, -210], ry: L_, s: 0.32 };  // 0.1.19: the probe board
export const ARCH: St = { p: [5.6, PLAT_Y + 2.7, -232], ry: R_, s: 0.85 };       // 0.1.20: what it stands on
export const TABLE: Panel = { p: [EDGE, PY + 0.2, -252], ry: R_, pw: 1920, ph: 1080, w: 5.0 };  // 0.1.21
export const BANNER_Z = [-266, -280, -294];
export const banner = (i: number): Panel => ({ p: [i === 1 ? 9.4 : 9.0, 5.7, BANNER_Z[i]], ry: 0, pw: 2400, ph: 330, w: 7.6 });
export const NOTICE: Panel = { p: [11, PLAT_Y + 2.05, -320 + 0.67], ry: 0, pw: 900, ph: 720, w: 1.12 };
export const PAIR_L: Panel = { p: [6.0, 4.5, -373], ry: 0, pw: 1300, ph: SCREEN_PX.h, w: 5.6 };
export const PAIR_R: Panel = { p: [12.2, 4.5, -373], ry: 0, pw: 1300, ph: SCREEN_PX.h, w: 5.6 };
export const ENDP: Panel = { p: [6.6, 7.2, -364], ry: 0, pw: 1920, ph: 920, w: 8.0 };
/** Departure boards hanging over the line and the right platform: [x, y, z]. They flip to FIXED on the word "All". */
export const AMBIENT: V3[] = [[0, 7.6, -9], [8.5, 7.4, -29], [0, 7.8, -43], [8.5, 7.4, -58], [0, 7.6, -74], [8.5, 7.5, -96]];
/** Lamps left out because a page or the camera stands there: [side, z]. */
export const NO_LAMP: [number, number][] = [[-1, 4], [1, -110], [1, -254], [1, -362]];
/** Footbridges over the line (z): the camera crosses on them. */
export const BRIDGES = [-93, -161];

// ---------------- the train ----------------
// front z over hall time: it arrives at a station when the story reaches that wheel (see TRAIN_KEYS below)
// ---------------- timing helpers ----------------
const T = (pc: Piece, s: number) => pc.t0 + s;
const k = 0.82; // the old window scale: mag = S × k
const mag = (S: number) => S * k;
const box = (x: number, y: number, w: number, h: number) => ({ x, y: y + CHROME, w, h });

// capture boxes (from capture events) used below
const D1_STATS = box(247, 198, 356, 140), D1_STRIP = box(247.5, 198.75, 1425, 140.5);
const D1_HOVER = box(696.7, 520.4, 54, 40), D1_CLICK = box(248.75, 521, 338.75, 37.5);
const D1_Z = [box(776.25, 307.9, 607.5, 30), box(776.25, 387.9, 607.5, 122.3), box(776.25, 520.2, 607.5, 30)];
export const BADGE = { x: 1090, y: 930 + CHROME, w: 760, h: 150 };
const G3_RUN = box(902.7, 397.2, 69.2, 26.3);
const G4_A = box(211.25, 500.1, 1097.5, 79.8), G4_B = box(211.25, 506.2, 1097.5, 78.75);
const G2_A = box(528.1, 524.5, 1265, 30), G2_B = box(528.75, 486.4, 1263.75, 106.25);
const fitS = (b: { w: number; h: number }, zmin: number) => Math.max(zmin, Math.min(zmin + 0.6, Math.min(960 / (b.w * k), 540 / (b.h * k))));

// board-local helpers
const V = D.dash.versions, R = D.dash.rows;
const yF = BL.y(Math.max(0, R.findIndex((r) => r.n === 384)));
const rowMid = (BL.numX - BOARD.NUMW / 2 + BL.x(V.length - 1) + BOARD.TW / 2) / 2;
const bW = (k: Key) => keyW(BOARDST, k);

// probes
const B = D.blocks;
const pY0 = ((B.probes.length - 1) * 0.5) / 2;
export const PROBE_FAIL = B.alwaysFail.map((n) => B.probes.findIndex((p) => p.name === n));
const prW = (k: Key) => keyW(PROBEST, k);

// wall
export const WALL = (() => {
  const n = D.checklist.total;
  let best = { c: Math.ceil(Math.sqrt(n * 2.4)), r: 0, err: 9 };
  for (let c = 16; c <= 48; c++) if (n % c === 0) { const e = Math.abs(c / (n / c) - 2.4); if (e < best.err) best = { c, r: n / c, err: e }; }
  const cols = best.c, rows = best.r || Math.ceil(n / best.c);
  return { cols, rows, x0: -((cols - 1) * 0.62) / 2, y0: ((rows - 1) * 0.48) / 2 };
})();
const wW = (k: Key) => keyW(WALLST, k);

// arch
const archN = 6;
export const ARCH_Y0 = -((archN - 1) * GAP) / 2 - 0.2;
const aW = (k: Key) => keyW(ARCH, k);
const orbit = (deg: number, r: number, y: number, lookY: number, t: number, lookX = 0.6): Key => {
  const a = (deg * Math.PI) / 180;
  return aW({ t, pos: [Math.sin(a) * r + lookX, y, Math.cos(a) * r], look: [lookX, lookY, 0], fov: 32 });
};

// ---------------- the path ----------------
const P = PC;
const keys: Key[] = [];
const add = (...k: Key[]) => keys.push(...k);
const FULL = { x: 0, y: CHROME, w: 1920, h: 1080 };
const d1Dur = P.t.t0 - P.d1.t0;
/** the dev board already reads AWAITING RELEASE (it only flips at the close) */
export const ENTR_AT = -99;

// S01: on 0.1.10's platform edge, looking back up the line at the headlamp in the haze; the train glides in beside
// us and the camera turns with it onto the station's board: the live dashboard, with the train standing behind it
// frame 0 = the hook's last frame (src/scenes/hook/handoff.ts) moved into the hall: same offsets from the track centre and
// rail top (hook 38.65 / 20.45, ours 0 / 0.265), same fov, no handheld, so the cut is invisible
add({ t: 0, pos: [-4.45, 2.815, 6], look: [0, 1.415, -88], fov: 40, hand: 0 });
add({ t: T(P.d1, 2.7), pos: [-5.2, 2.9, 8.8], look: [-8.9, 3.5, -10], fov: 39, ease: "io", hand: 0.3 });
add({ t: T(P.d1, 5.4), pos: [-7.2, 2.8, 9.4], look: [-8.3, 3.2, -10], fov: 38, ease: "io", hand: 0.4 }); // the page on the left, the train running in on the right
add({ ...frame(DASH, FULL, 0.62, T(P.d1, d1Dur - 1.3), { yaw: -0.3, ease: "io" }) });
// S02: crane up and round to the wordmark on its gantry over the line
add({ t: T(P.t, 1.5), pos: [-5.5, 7.6, -14], look: [0, 8.5, -34], fov: 36, via: [-12.5, 10, 5], ease: "io" });
add({ t: T(P.t, 4.4), pos: [-3.6, 8.4, -21.2], look: [0, 8.6, -34], fov: 35, ease: "io" });
// S03: whip-pan left onto the timetable as its rows wake; track row #384 across the stations; push to the control cells
add({ t: T(P.b, 0.55), pos: [-6.2, 7.4, -28], look: [-4.6, 6.6, -45], fov: 36, ease: "io", hand: 0.4 });
add(bW({ t: T(P.b, 1.95), pos: [BL.x(2) - 2, yF - 0.5, 14], look: [BL.x(3), yF - 0.5, 0], fov: 34, ease: "out" }));
[0.33, 0.66, 1].forEach((q) => {
  const c = Math.round((V.length - 1) * q);
  add(bW({ t: T(P.b, 2.25 + V.length * 0.13 * q), pos: [BL.x(c) - 3.5, yF - 0.5, 14], look: [BL.x(c) - 1.5, yF - 0.5, 0], fov: 34, ease: "lin" }));
});
add(bW({ t: T(P.b, 5.9), pos: [rowMid, yF - 2.6, 30], look: [rowMid, yF - 1.8, 0], fov: 34 }));
add(bW({ t: T(P.b, 7.75), pos: [BL.x(0.5) + 1.6, yF - 1.0, 10.5], look: [BL.x(0.6), yF - 0.6, 0], fov: 34 }));
add(bW({ t: T(P.b, 9.8), pos: [BL.x(1) + 1.0, yF - 1.0, 9.6], look: [BL.x(1), yF - 0.6, 0], fov: 34, ease: "lin" }));
// S04: dolly forward over the line (a catenary mast wipes the frame) to 0.1.12's board on the far platform
// round the far end of the timetable, not through it
add({ t: T(P.d, 0.3), pos: [-1.8, 8.6, -58], look: [-0.2, 7, -60.5], fov: 37, via: [-8.2, 10.6, -58.6], ease: "in" });
add({ ...frame(DASH2, D1_HOVER, mag(1.7), T(P.d, 0.95), { yaw: -0.12, via: [4.4, 6.9, -57.2] }), ease: "dec" });
add(frame(DASH2, D1_CLICK, mag(1.6), T(P.d, 1.2), { yaw: -0.1 }));
[[2.716, 0], [5.155, 1], [8.0, 2]].forEach(([at, i], j) => {
  const b = D1_Z[i];
  add(frame(DASH2, i === 0 ? D1_CLICK : { ...D1_Z[i - 1], x: D1_Z[i - 1].x - 75 }, mag(fitS(i === 0 ? D1_CLICK : D1_Z[i - 1], 1.5)) * (i ? 1.07 : 1), T(P.d, at - 0.5), { yaw: i ? (j % 2 ? -0.06 : 0.06) : -0.08, ease: "lin" })); // the hold keeps drifting
  add(frame(DASH2, b, mag(fitS(b, 1.5)), T(P.d, at), { yaw: j % 2 ? -0.08 : 0.06 }));
});
add(frame(DASH2, D1_Z[2], mag(1.55), T(P.d, 8.45), { yaw: -0.06 }));
add(frame(DASH2, BADGE, 1.25, T(P.d, 8.95), { yaw: 0.05 }));
add(frame(DASH2, BADGE, 1.3, T(P.d, 10.7), { yaw: 0.02 }));
// S05: crane back over the line and up to the whole timetable; on "All" it resolves; then drift in on its head sign
add({ ...bW({ t: T(P.w, 1.4), pos: [-8, 11, 52], look: [1, 8.5, 0], fov: 38 }), via: [0.5, 14, -46] });
add(bW({ t: T(P.w, 4.6), pos: [3, 10, 49], look: [4, 8, 0], fov: 38, ease: "io" }));
// after the clatter settles, the camera drifts in on the head sign until 53/53 reads on its own (no card, no hit)
add(bW({ t: T(P.w, 7.4), pos: [BOARD_CX + 4, BL.yTop + 1.5, 29], look: [BOARD_CX + 1, BL.yTop - 3, 0], fov: 37, ease: "io" }));
// S05 CI page: arc down the platform to 0.1.13's board
add({ ...frame(G3, G3_RUN, mag(1.15), T(P.g3, 0.8), { yaw: 0.1, via: [-5.5, 6.6, -58] }) });
add(frame(G3, G3_RUN, mag(1.4), T(P.g3, 3.2), { yaw: 0.04 }));
// S06: walk over the footbridge and down onto 0.1.14's platform, where the agent's terminal stands
const rk = (x: number, y: number, z: number, lx: number, ly: number, t: number, ease?: Key["ease"]): Key => keyW(RIG, { t, pos: [x, y, z], look: [lx, ly, 0], fov: 30, ease });
// on the bridge: the train runs out from under our feet, down the line
add({ t: T(P.r, 0.1), pos: [-2.8, 7.5, -92.8], look: [-0.4, 2.6, -107], fov: 40, ease: "io", hand: 0.8 });
add({ t: T(P.r, 1.9), pos: [0.9, 7.6, -93.3], look: [0.8, 2.4, -109], fov: 39, ease: "io", hand: 0.8 });
add({ ...rk(3.2, 0.3, 17.5, 3.2, 0, T(P.r, 3.6), "out"), via: [9.2, 4.4, -97.5] });
add(rk(2.7, 0.3, 14.2, 2.7, 0.05, T(P.r, 8.6), "lin"));
add(rk(0.9, 0.7, 10.8, 0.7, 0.5, T(P.r, 9.3)));
add(rk(1.1, 0.6, 10.3, 0.9, 0.45, T(P.r, 10.5), "lin"));
add(rk(6.4, 0.2, 9.8, 7.7, -0.1, T(P.r, 11.0)));
add(rk(6.8, 0.1, 9.2, 7.7, -0.1, T(P.r, 16.0), "lin"));
add(rk(3.4, 0.25, 14.8, 3.6, 0, T(P.r, 16.9)));
add(rk(3.8, 0.2, 14.2, 3.9, 0, T(P.r, 19.4), "lin"));
add({ ...rk(6.3, 0.05, 10.2, 7.7, -0.1, T(P.r, 19.95)), ease: "out" });
add(rk(6.5, 0.05, 9.7, 7.7, -0.1, T(P.r, 21.9), "lin"));
// S07: rack focus from the landed flap to the digest screen further down the platform, then push in
add({ ...rk(8.6, 0.1, 10.6, 21.5, 0.7, T(P.l, 0.9)), look: toW(RIG, [21.5, 0.7, -3.5]) });
add({ ...frame(DIGEST, { x: 0, y: 0, w: 1920, h: 1080 }, 0.86, T(P.l, 2.0), { yaw: 0.12 }) });
add(frame(DIGEST, { x: 0, y: 0, w: 1920, h: 1080 }, 0.9, P.q.t0 - 0.0005, { yaw: 0.06 }));
// S08: a hard cut on "Upstream" to 0.1.16's board; crab along to the checklist map; over the bridge; dolly the wall
// the page stands in the station and the train runs past behind it; the camera goes in only for the line being named
const wide = (b: { x: number; y: number; w: number; h: number }, dx: number) => ({ ...b, x: b.x + dx });
add({ ...frame(G4, FULL, 0.6, T(P.q, 0), { yaw: 0.34 }), ease: "lin" });
add(frame(G4, FULL, 0.64, T(P.q, 1.3), { yaw: 0.26 }));
add(frame(G4, wide(G4_A, -210), 1.12, T(P.q, 2.5), { yaw: 0.2 }));
add(frame(G4, wide(G4_A, -210), 1.16, T(P.q, 4.5), { yaw: 0.14 }));
add(frame(G4, wide(G4_B, -190), 1.22, T(P.q, 5.6), { yaw: 0.02 }));
add(frame(G4, wide(G4_B, -190), 1.25, T(P.q, 6.9), { yaw: -0.02 }));
add(frame(G2, FULL, 0.62, T(P.g2, 0.8), { yaw: 0.16 }));
add(frame(G2, wide(G2_A, 190), 1.12, T(P.g2, 2.2), { yaw: 0.08 }));
add(frame(G2, wide(G2_A, 190), 1.18, T(P.g2, 4.4), { yaw: 0 }));
add({ t: T(P.wl, 0.95), pos: [0.4, 7.9, -160.6], look: [-6, 4.4, -171], fov: 37, via: [6.2, 11, -157], ease: "io" });
add(wW({ t: T(P.wl, 2.2), pos: [WALL.x0 - 2, 0.6, 7.5], look: [WALL.x0 + 6, 0, 0], fov: 36, via: [WALL.x0 + 22, 1.5, 9] }));
add(wW({ t: T(P.wl, 5.4), pos: [WALL.x0 + WALL.cols * 0.62 * 0.62, 0.2, 9], look: [WALL.x0 + WALL.cols * 0.62 * 0.7, 0, 0], fov: 36, ease: "io" }));
add(wW({ t: T(P.wl, 7.0), pos: [0, -0.4, 17.5], look: [0, -0.4, 0], fov: 36 }));
add(wW({ t: T(P.wl, 8.4), pos: [0.3, -0.4, 17.2], look: [0.1, -0.4, 0], fov: 36, ease: "lin" }));
// S09: glide down the platform beside the train to 0.1.18's board; turn and rack onto the probe board; each broken row
add({ ...frame(G1, { x: 0, y: 0, w: 1920, h: 1136 }, 0.6, T(P.g1, 0.8), { yaw: -0.3, via: [-5.6, 3.6, -174] }) });
add(frame(G1, { x: 0, y: 0, w: 1920, h: 1136 }, 0.68, T(P.g1, 2.1), { yaw: -0.2 }));
// between the pillars, wide enough for the whole board and its title
add({ ...prW({ t: T(P.p, 1.2), pos: [-1, 0.2, 19.2], look: [0, 1.2, 0], fov: 62 }), via: [-8.4, 5.4, -203] });
add(prW({ t: T(P.p, 5.0), pos: [-0.4, 0.6, 18.4], look: [0, 1.2, 0], fov: 62, ease: "lin" }));
[6.34, 8.76, 11.92].forEach((c, i) => {
  const y = pY0 - PROBE_FAIL[i] * 0.5;
  add(prW({ t: T(P.p, c), pos: [i % 2 ? 1.5 : -1.5, y - 1.0, 17], look: [0, y - 0.6, 0], fov: 36 }));
  add(prW({ t: T(P.p, Math.min(c + 2.0, i < 2 ? [8.76, 11.92][i] - 0.5 : 13.0)), pos: [i % 2 ? 1.1 : -1.1, y - 1.0, 16.4], look: [0.3, y - 0.6, 0], fov: 36, ease: "lin" }));
});
// S10: crane up over the line and round onto the stack at 0.1.20; follow each slab as it is named
add({ ...orbit(-16, 11.5, 1.5, 0.3, T(P.a, 1.1)), via: [4, 19.5, -212] });
const cues = PC.a.props.cues as Record<string, number>;
const order = ["gh", "venv", "checks", "agents", "gate", "ci"];
order.forEach((id, i) => {
  const y = ARCH_Y0 + i * GAP;
  const t = Math.max(T(P.a, 1.4), T(P.a, cues[id] + 0.25));
  add(orbit(-12 + i * 3.6, 8.9, y + 1.3, y + 0.2, t, 1.5));
});
add(orbit(8, 12.5, 2.4, 0, T(P.a, 13.6)));
add(orbit(12, 12.2, 2.2, 0, T(P.a, 14.7), 0.6));
// S10 table: orbit on past the stack to 0.1.21's board
add({ ...frame(TABLE, { x: 0, y: 0, w: 1920, h: 1080 }, 0.72, T(P.tb, 1.0), { yaw: -0.08, via: [11.5, 5.2, -240.5] }) });
// lean in on the hosted model's row while it is named, then ease back to the whole table
add(frame(TABLE, { x: 0, y: 330, w: 1920, h: 300 }, 0.8, T(P.tb, 2.9), { yaw: -0.1, ease: "io" }));
add(frame(TABLE, { x: 0, y: 330, w: 1920, h: 300 }, 0.92, T(P.tb, 6.4), { yaw: 0.04, ease: "lin" }));
add(frame(TABLE, { x: 0, y: 0, w: 1920, h: 1080 }, 0.74, T(P.tb, 9.75), { yaw: -0.05, ease: "io" }));
// S11: turn down the platform and walk at eye height under the banners, the train running on beside us
const bk = (i: number, t: number, dz: number, x = 9.2): Key => ({ t, pos: [x, PLAT_Y + 1.75, BANNER_Z[i] + dz], look: [banner(i).p[0] - 1.6, 5.0, BANNER_Z[i]], fov: 42 });
add({ ...bk(0, T(P.k, 0.75), 9.4, 8.0), via: [10.5, 3.4, -256.5] });
add(bk(0, T(P.k, 3.6), 7.8, 8.6));
add(bk(1, T(P.k, 4.85), 8.6, 8.3));
add(bk(1, T(P.k, 7.0), 7.6, 8.2));
add(bk(2, T(P.k, 8.2), 8.8, 8.0));
add(bk(2, T(P.k, 10.6), 7.4, 8.2));
// S12: up to the notice pinned on a pillar; crane round dev's departures board; the train pulls into dev and the last
// flap lands; then the two pages at the end of the line, and the card above them
add({ ...frame(NOTICE, { x: 0, y: 0, w: 900, h: 720 }, 0.82, T(P.k0, 1.4), { yaw: 0.25, pitch: -0.12, via: [8.4, 3.0, -306] }), hand: 1.6 });
add({ ...frame(NOTICE, { x: 0, y: 0, w: 900, h: 720 }, 0.88, T(P.k0, 5.4), { yaw: 0.18, pitch: -0.1 }), hand: 1.6 });
const nE: V3 = [Math.sin(ENTR.ry), 0, Math.cos(ENTR.ry)];
const eC = toW(ENTR, [0, 0.3, 0]);
add({ t: T(P.f, 0.5), pos: [7.6, 3.4, -317], look: [7.8, 5, -340], fov: 40, ease: "io" });
add({ t: T(P.f, 2.1), pos: [eC[0] - 1.1, 8.2, eC[2] + 7.2], look: [eC[0] - 0.1, eC[1] - 0.1, eC[2]], fov: 36, via: [6.4, 4.6, -340] });
add({ t: T(P.f, 6.5), pos: [eC[0] - 0.7, 8.4, eC[2] + 6.4], look: [eC[0], eC[1] - 0.1, eC[2]], fov: 36, ease: "lin" });
// the train pulls in under the dev sign, on "Fixwatch."; then on to the two pages at the end of the line
add({ t: T(P.pair, -0.5), pos: [6.2, 4.3, -350.5], look: [2.6, 4.3, -366], fov: 41, ease: "io" });
add({ t: T(P.pair, 0.9), pos: [6.0, 4.1, -351.5], look: [3.0, 4.3, -367], fov: 40, ease: "lin" });
add({ t: T(P.pair, 2.1), pos: [8.9, 4.5, -361.2], look: [9.1, 4.35, -373], fov: 38, ease: "io" });
add({ t: T(P.end, 0.4), pos: [9.1, 4.5, -361.9], look: [9.1, 4.35, -373], fov: 38, ease: "lin" });
// back up the platform beside the standing train: the closing board over the platform, the last pages lit below it
add({ t: T(P.end, 1.5), pos: [5.4, 4.6, -353.8], look: [5.4, 5.9, -364], fov: 38, via: [7.0, 4.2, -356], ease: "io" });
add({ t: T(P.end, 5.0), pos: [5.3, 4.6, -354.2], look: [5.4, 5.95, -364], fov: 38, ease: "lin" });

keys.sort((a, b) => a.t - b.t);
export const KEYS = keys;

/** Kept for the old dark refusal; the line stays lit throughout now. */
export const darkAt = (_t: number) => 0;
export const T_ALL = P.w.t0 + 4.86;

// ---------------- the hook's dusk, easing into the hall's warm light ----------------
/** the film stays in the hook's night: 1 at S01's first frame (its exact dusk and fog), easing to NIGHT as the hall's lamps take over */
const NIGHT = 0.7;
export const duskAt = (t: number) => NIGHT + (1 - NIGHT) * joinAt(t);
/** 1 at the join with the hook, 0 from ~3.2 s on */
export const joinAt = (t: number) => { const x = Math.min(1, Math.max(0, t / 3.2)); return 1 - x * x * (3 - 2 * x); };
export const HOOK_LAMP_Z0 = 6 - 70;   // the headlamp's z at S01 frame 0 (70 ahead of the camera, as in the hook)

// ---------------- the train's schedule ----------------
const st = (i: number) => STATION_Z[i];
export const CAR = 11, CAR_GAP = 0.5;
export const TRAIN_LEN = 3 * CAR + 2 * CAR_GAP;
export const T_STAND = T(P.d1, Math.max(1.2, d1Dur - 1.6));
/** before this the train runs reversed (cab at +z, coming up the line towards the hall's start); at the stand the
 *  crew change ends: headlamps and tail lamps swap and it leaves down the line (−z) */
export const T_REV = T(P.t, 0.6);
// S01's stand has the far cab at z ≈ 3.6; after that it is always on the move: behind the timetable, out under the bridge,
// past every page, and into dev
const STAND = 3.6 - TRAIN_LEN;
const TK: [number, number][] = [
  [T_STAND, STAND], [T(P.t, 1.2), STAND], [T(P.t, 4.5), -36], [T(P.b, 6), -45], [T(P.d, 3.2), -60], [T(P.w, 0.5), -64],
  [T_ALL, -74], [T(P.w, 7.8), -81], [T(P.g3, 3.2), -90], [T(P.r, 0.3), -95], [T(P.r, 2.4), -109], [T(P.r, 9), -116],
  [T(P.r, 21), -120], [T(P.l, 3), -126], [T(P.q, 0.2), -134], [T(P.q, 6), -158], [T(P.g2, 3), -168], [T(P.wl, 4), -174],
  [T(P.wl, 7.6), -184], [T(P.g1, 2.2), -203], [T(P.p, 5), -209], [T(P.p, 13), -222], [T(P.a, 0.8), -236], [T(P.a, 5), -242],
  [T(P.a, 14), -250], [T(P.tb, 3), -264], [T(P.tb, 9), -280], [T(P.k, 1.5), -286], [T(P.k, 5.5), -298], [T(P.k, 9.5), -312],
  [T(P.k0, 2), -326], [T(P.k0, 5.5), -333], [T(P.f, 3), -339], [T(P.f, 5.8), -345], [T(P.pair, 0.0), -356],
  [T(P.pair, 1.1), -366], [HALL_FRAMES / FPS + 1, -366],
];
const lin = (t: number) => {
  if (t <= TK[0][0]) return TK[0][1];
  for (let i = 1; i < TK.length; i++) if (t <= TK[i][0]) {
    const [a, za] = TK[i - 1], [b, zb] = TK[i];
    return za + (zb - za) * ((t - a) / (b - a));
  }
  return TK[TK.length - 1][1];
};
/** front of the train (z) at hall second t: the schedule, smoothed so it eases through stations instead of jerking */
export const trainZ = (t: number) => {
  if (t < T_STAND) { // S01: the hook's headlamp comes up the line (+z) at 12 u/s and brakes into 0.1.10 (cubic Hermite)
    const s = t / T_STAND, z0 = HOOK_LAMP_Z0 - TRAIN_LEN, z1 = STAND;
    return (2 * s ** 3 - 3 * s ** 2 + 1) * z0 + (s ** 3 - 2 * s ** 2 + s) * 12 * T_STAND + (-2 * s ** 3 + 3 * s ** 2) * z1;
  }
  let a = 0, w = 0;
  for (let k = -6; k <= 6; k++) { const g = Math.exp(-(k * k) / 12); a += lin(t + k * 0.15) * g; w += g; }
  return a / w;
};
/** hall second at which the train's front reaches z (first time) */
export const trainAt = (z: number) => {
  for (let t = T_STAND; t < HALL_FRAMES / FPS; t += 1 / FPS) if (trainZ(t) <= z) return t;
  return 1e9;
};
