// Dumps the hall camera path (every 0.05 s) and piece starts, for audio/hall_sfx.py to place sounds in the room.
// npx esbuild scripts/hall_cam.ts --bundle --platform=node --outfile=out/hall_cam.cjs && node out/hall_cam.cjs > ../audio/hall_cam.json
import { KEYS, PC, HALL_FRAMES, HALL_FROM, T_ALL, AMBIENT, BOARDST, ENTR, FIXW, WALLST, PROBEST, RIG, ARCH, darkAt, trainZ, trainAt, STATION_Z, STATION_NAMES, DASH, DASH2 } from "../src/hall/plan";
import { poseAt } from "../src/hall/cam";
const dur = HALL_FRAMES / 30, cam: number[][] = [];
for (let t = 0; t <= dur + 1e-6; t += 0.05) { const p = poseAt(KEYS, t); cam.push([+t.toFixed(2), ...p.pos.map((v) => +v.toFixed(3)), ...p.look.map((v) => +v.toFixed(3)), +darkAt(t).toFixed(3), +trainZ(t).toFixed(3)]); }
const pc = Object.fromEntries(Object.entries(PC).map(([k, v]) => [k, +v.t0.toFixed(3)]));
console.log(JSON.stringify({ from: HALL_FROM / 30, dur, tAll: T_ALL, pc, props: { r: PC.r.props, a: PC.a.props, p: PC.p.props, wl: PC.wl.props, k: PC.k.props, k0: PC.k0.props },
  stations: STATION_Z.map((z, i) => ({ z, name: STATION_NAMES[i], arrive: +trainAt(z + 5).toFixed(3) })),
  src: { dash: DASH.p, dash2: DASH2.p, board: BOARDST.p, entr: ENTR.p, fixw: FIXW.p, wall: WALLST.p, probe: PROBEST.p, rig: RIG.p, arch: ARCH.p, ambient: AMBIENT }, cam }));
