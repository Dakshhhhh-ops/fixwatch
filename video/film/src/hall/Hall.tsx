import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, Freeze, useCurrentFrame, useDelayRender, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { P, T } from "../theme";
import { D, fill } from "../data";
import { ramp, envelope } from "../lib/anim";
import { Flap, useFontsReady } from "../world/flap";
import { Chip } from "../world/ui";
import { BoardGroup, BOARD } from "../scenes/Board";
import { WallGroup } from "../scenes/Wall";
import { ProbesGroup } from "../scenes/Probes";
import { FlapBoardGroup } from "../scenes/FlapTitle";
import { Refusal, RefusalGroup } from "../scenes/Refusal";
import { Stack, GAP, W3, H3 } from "../scenes/Arch3D";
import { Ledger } from "../scenes/Ledger";
import { EndCard } from "../scenes/EndCard";
import { HallArch } from "./Arch";
import { LineStatic, StationSigns  } from "./Line";
import { Train } from "./Train";
import { applyPose, Panel, poseAt, St, toW, V3 } from "./cam";
import { CssPanel, CssStage } from "./css3d";
import { SCREEN_PX, ScreenPanel } from "./ScreenPanel";
import * as L from "./plan";
import { Post } from "./Post";

const PC = L.PC;
const sec = (s: number) => Math.round(s * 30);

/** Runs its children on a local clock: frame = hall frame − start, held at 0 before and at dur−1 after. */
const Local: React.FC<{ start: number; dur: number; children: React.ReactNode }> = ({ start, dur, children }) => {
  const f = useCurrentFrame();
  return <Freeze frame={Math.min(Math.max(0, f - start), Math.max(0, dur - 1))}>{children}</Freeze>;
};
const inWin = (t: number, ...w: [number, number][]) => w.some(([a, b]) => t >= a && t <= b);
const G: React.FC<{ st: St; children: React.ReactNode; flip?: boolean }> = ({ st, children, flip }) => (
  <group position={st.p} rotation={[0, st.ry + (flip ? Math.PI : 0), 0]} scale={st.s}><group position={[0, 0, flip !== undefined ? 0.5 : 0]}>{children}</group></group>
);

/** A physical screen: bezel + stand behind a CSS panel, and the light it throws. */
const Bezel: React.FC<{ pn: Panel; stand?: boolean; glow?: number; hang?: boolean }> = ({ pn, stand = true, glow = 1, hang }) => {
  const h = (pn.w * pn.ph) / pn.pw;
  const n: V3 = [Math.sin(pn.ry), 0, Math.cos(pn.ry)];
  return (
    <group>
      <group position={pn.p} rotation={[0, pn.ry, 0]}>
        <mesh position={[0, 0, -0.07]}><boxGeometry args={[pn.w + 0.16, h + 0.16, 0.1]} /><meshStandardMaterial color="#17191c" roughness={0.5} metalness={0.3} /></mesh>
        {stand && <mesh position={[0, -(pn.p[1]) / 2 - h / 4, -0.16]}><boxGeometry args={[0.22, pn.p[1] - h / 2 + 0.1, 0.22]} /><meshStandardMaterial color="#202226" roughness={0.6} /></mesh>}
        {stand && <mesh position={[0, -pn.p[1] + 0.03, -0.16]}><boxGeometry args={[1.3, 0.06, 0.8]} /><meshStandardMaterial color="#202226" roughness={0.6} /></mesh>}
        {hang && [-1, 1].map((s) => <mesh key={s} position={[s * pn.w * 0.4, h / 2 + 3, -0.05]}><cylinderGeometry args={[0.008, 0.008, 6, 6]} /><meshBasicMaterial color="#3a3d42" /></mesh>)}
      </group>
      {glow > 0 && <pointLight position={[pn.p[0] + n[0] * 1.6, pn.p[1], pn.p[2] + n[2] * 1.6]} color="#eef2ff" intensity={9 * glow} distance={9} decay={1.6} />}
    </group>
  );
};

/** Ambient departure boards over the hall: real rows from the dashboard; every status flips to FIXED on "All". */
const Ambient: React.FC<{ at: V3; idx: number; camZ: number }> = ({ at, idx, camZ }) => {
  const rows = D.dash.rows.slice(idx * 5 + 3, idx * 5 + 8);
  const delay = Math.round(Math.abs(at[2] - camZ) * 0.35 + idx * 2);
  const face = (flip: boolean) => (
    <group rotation={[0, flip ? Math.PI : 0, 0]} position={[0, 0, flip ? -0.07 : 0.07]}>
      {rows.map((r, i) => (
        <group key={r.n} position={[0, 0.72 - i * 0.36, 0]}>
          <Flap seq={[{ label: `#${r.n}`, at: -99 }]} size={[0.66, 0.3]} position={[-1.12, 0, 0]} />
          <Flap seq={[{ label: "AWAITING RELEASE", at: -99 }, { label: `FIXED ${r.first ?? ""}`.trim(), at: sec(L.T_ALL) + delay + i * 2 }]}
            size={[2.2, 0.3]} position={[0.36, 0, 0]} flipFrames={6} />
        </group>
      ))}
    </group>
  );
  return (
    <group position={at}>
      <mesh><boxGeometry args={[3.15, 1.95, 0.1]} /><meshStandardMaterial color={P.ink} roughness={0.85} /></mesh>
      {face(false)}{face(true)}
      {[-1.3, 1.3].map((x) => <mesh key={x} position={[x, 4.4, 0]}><cylinderGeometry args={[0.01, 0.01, 7, 6]} /><meshBasicMaterial color="#45484d" /></mesh>)}
    </group>
  );
};

const CamSet: React.FC<{ cam: THREE.PerspectiveCamera }> = ({ cam }) => {
  const { set, advance } = useThree();
  useLayoutEffect(() => set({ camera: cam }), [cam, set]);
  // a fresh tab's first frame comes out black (the composer and reflector targets are not ready on the first
  // advance): render a few warm-up frames before the first screenshot is allowed
  const { delayRender, continueRender } = useDelayRender();
  useLayoutEffect(() => {
    const h = delayRender("warm up the hall canvas");
    let n = 0;
    const tick = () => { advance(performance.now()); if (++n < 4) requestAnimationFrame(tick); else continueRender(h); };
    requestAnimationFrame(tick);
  }, [advance, delayRender, continueRender]);
  return null;
};

export const Hall: React.FC = () => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const ready = useFontsReady();
  const t = f / 30;
  const cam = useMemo(() => new THREE.PerspectiveCamera(34, W / H, 0.05, 400), [W, H]);
  const pose = poseAt(L.KEYS, t);
  const p2 = poseAt(L.KEYS, t + 1 / 30);
  applyPose(cam, pose);
  const dir = (p: typeof pose) => new THREE.Vector3(p.look[0] - p.pos[0], p.look[1] - p.pos[1], p.look[2] - p.pos[2]).normalize();
  const ang = dir(pose).angleTo(dir(p2)) * 30; // rad/s
  const blur = Math.min(2.2, Math.max(0, (ang - 1.0) * 2.2) + Math.max(0, (pose.speed - 1.2) * 1.2));
  const focus0 = Math.hypot(pose.pos[0] - pose.look[0], pose.pos[1] - pose.look[1], pose.pos[2] - pose.look[2]);
  const focus = focus0 + (204 - focus0) * L.joinAt(t); // the hook ends focused on the far headlamp
  const dark = L.darkAt(t);

  // --- per-beat state ---
  const r = PC.r.props, slamT = PC.r.t0 + r.slamAt;
  const lit = ramp(f, sec(slamT) - 3, 6);
  const fixWLight = envelope(f, sec(PC.t.t0), sec(PC.b.t0 + 0.6), 15, 18);
  const board = { preset: "wide" as const, focus: 384, rowFlipAt: 2.25, rowStagger: 0.13, introAt: 0,
    statusAt: L.T_ALL - PC.b.t0, skipsAt: PC.w.t0 + 2.37 - PC.b.t0, dur: PC.w.f0 + PC.w.df - PC.b.f0 };
  const W_ = PC.wl.props, PR = PC.p.props, A = PC.a.props;
  const riseAt = (A.layers as { id: string }[]).map((l) => sec(A.cues[l.id]));
  const blockIdx = (A.layers as { id: string }[]).findIndex((l) => l.id === A.blockedAt);
  const doneAt = riseAt[riseAt.length - 1] + 18;
  const dangerStart = sec(A.blockAt) - 14 * (blockIdx + 1);
  const dangerStop = dangerStart + 14 * (blockIdx + 1);

  return (
    <AbsoluteFill style={{ background: "#0b0c0e" }}>
      <AbsoluteFill style={{ filter: blur > 0.3 ? `blur(${blur.toFixed(2)}px)` : undefined }}>
        {ready && (
          <ThreeCanvas width={W} height={H} gl={{ antialias: true, toneMapping: THREE.NoToneMapping }} camera={{ fov: 34 }}>
            <CamSet cam={cam} />
            {/* S01 opens in the hook's blue dusk fog and eases into the hall's warm haze as the train comes in */}
            <fogExp2 attach="fog" args={[new THREE.Color("#b39aa0").lerp(new THREE.Color("#141a24"), L.duskAt(t)), 0.0068 + 0.0042 * L.duskAt(t)]} />
            <HallArch dark={dark} camZ={pose.pos[2]} lampZ={pose.pos[2] + Math.max(-12, Math.min(12, pose.look[2] - pose.pos[2])) * 0.8} dusk={L.duskAt(t)} join={L.joinAt(t)} />
            {/* a soft work light on whatever the camera looks at, so boards and signs read against the night */}
            <pointLight position={pose.look.map((v, i) => v + (pose.pos[i] - v) * 0.55 + [0, 1.6, 0][i]) as V3} color="#e9efff" decay={1} distance={60}
              intensity={WORK.reduce((a, [p, k]) => Math.max(a, k * envelope(f, p.f0, p.f0 + p.df + 24, 24, 24)), 0.12) * (1 - L.joinAt(t)) * (3 + 1.5 * Math.min(22, focus0))} />
            <LineStatic />
            <StationSigns camZ={pose.pos[2]} />
            <Train />
            {AMBIENT_BOARDS(pose.pos[2])}
            {/* the dashboard screen with the entrance board above it (double-sided) */}
            <Bezel pn={L.DASH} glow={1 - dark} />
            <Bezel pn={L.DASH2} glow={1} />
            {/* dev's board; while the camera is down at the last two pages it makes way for the closing board */}
            {inWin(t, [135, PC.end.t0]) && <>
              <pointLight position={[L.ENTR.p[0], L.ENTR.p[1] - 1, L.ENTR.p[2] + 5]} color="#fff6e6" intensity={50} distance={14} />
              <G st={L.ENTR} flip={false}><Local start={0} dur={L.HALL_FRAMES}><FlapBoardGroup lines={ENTR_LINES} dur={L.HALL_FRAMES} /></Local></G>
              <G st={L.ENTR} flip><Local start={0} dur={L.HALL_FRAMES}><FlapBoardGroup lines={ENTR_LINES} dur={L.HALL_FRAMES} /></Local></G>
            </>}
            {/* the wordmark board hanging over the hall */}
            {inWin(t, [0, 60]) && <G st={L.FIXW}><Local start={0} dur={L.HALL_FRAMES}><FlapBoardGroup lines={FIXW_LINES} dur={L.HALL_FRAMES} /></Local></G>}
            <pointLight position={[0, 8.4, -32.5]} intensity={60 * fixWLight} distance={14} color="#fff6e6" />
            {/* the main board on the left wall, its header and the typed-reason board */}
            {inWin(t, [0, 62]) && <>
              <G st={L.BOARDST}><Local start={PC.b.f0} dur={board.dur + 600}><BoardGroup {...board} /></Local></G>
              <G st={L.HEAD}><Local start={0} dur={L.HALL_FRAMES}><FlapBoardGroup lines={HEAD_LINES} dur={L.HALL_FRAMES} /></Local></G>
              <pointLight position={L.HEAD.p.map((v, i) => v + [-3, -2, 0][i]) as V3} color={P.ok} intensity={30 * ramp(f, sec(L.T_ALL), 40) * (1 - ramp(f, sec(L.T_ALL + 4), 60))} distance={14} />
            </>}
            <Bezel pn={L.G3} glow={1 - dark} />
            {/* the refusal alcove */}
            {inWin(t, [40, 84]) && <>
              <G st={L.RIG}><Local start={PC.r.f0} dur={PC.r.df + 900}><RefusalGroup {...r} lightScale={0.2} dur={PC.r.df} /></Local></G>
              <G st={L.RIG}>
                <mesh position={[0.57, -0.08, -0.25]}><boxGeometry args={[8.4, 6.2, 0.3]} /><meshStandardMaterial color="#5b5f66" roughness={0.6} /></mesh>
                <mesh position={[0.57, -5.6, -0.6]}><boxGeometry args={[0.6, 5, 0.6]} /><meshStandardMaterial color="#4a4e55" /></mesh>
              </G>
              <pointLight position={toW(L.RIG, [7.7, 0, 4])} color={P.ok} intensity={14 * lit} distance={6} />
              <Bezel pn={L.DIGEST} glow={0.6} />
            </>}
            <Bezel pn={L.G4} glow={1} stand={false} />
            <Bezel pn={L.G2} glow={1} stand={false} />
            {inWin(t, [70, 112]) && <G st={L.WALLST}><Local start={PC.wl.f0} dur={PC.wl.df}><WallGroup {...W_} dur={PC.wl.df} /></Local></G>}
            <Bezel pn={L.G1} glow={1} />
            {inWin(t, [90, 130]) && <G st={L.PROBEST}><Local start={PC.p.f0} dur={PC.p.df}><ProbesGroup {...PR} dur={PC.p.df} /></Local></G>}
            {inWin(t, [104, 142]) && <G st={L.ARCH}><Local start={PC.a.f0} dur={PC.a.df + 600}>
              <Stack {...A} noCam dur={PC.a.df} y0={L.ARCH_Y0} riseAt={riseAt} doneAt={doneAt} blockIdx={blockIdx} humanIdx={-1}
                dangerStart={dangerStart} dangerStop={dangerStop} humanPulse={-1} />
              <mesh position={[0, L.ARCH_Y0 - 1.0, 0]}><cylinderGeometry args={[2.7, 2.9, 0.5, 48]} /><meshStandardMaterial color="#2b3340" roughness={0.8} /></mesh>
            </Local></G>}
            <Bezel pn={L.TABLE} glow={1} />
            {[0, 1, 2].map((i) => {
              const b = L.banner(i);
              return [-1, 1].map((s) => <mesh key={`${i}${s}`} position={[b.p[0] + s * b.w * 0.42, b.p[1] + 5.5, b.p[2]]}><cylinderGeometry args={[0.008, 0.008, 10, 5]} /><meshBasicMaterial color="#45484d" /></mesh>);
            })}
            <Bezel pn={L.PAIR_L} glow={1} stand={false} />
            <Bezel pn={L.PAIR_R} glow={1} stand={false} />
            <Post focus={focus} dark={dark} />
          </ThreeCanvas>
        )}
        <CssStage cam={cam} focus={focus} dark={dark}>
          <CssPanel pn={L.DASH}>
            <ScreenPanel shot="D1" url="dakshhhhh-ops.github.io/fixwatch" start={PC.d1.f0} dur={PC.d1.df + PC.t.df} trimBefore={0} glow={1} />
          </CssPanel>
          <CssPanel pn={L.DASH2}>
            <ScreenPanel shot="D1" url="dakshhhhh-ops.github.io/fixwatch" start={PC.d.f0} dur={PC.d.df} trimBefore={PC.d.props.trimBefore ?? 0} glow={1} />
            {t > PC.d.t0 && t < PC.w.t0 + 6 && <Badge t={t} />}
          </CssPanel>
          <CssPanel pn={L.TICKER} opacity={ramp(f, sec(PC.t.t0 + 0.5), 12)}><Ticker /></CssPanel>
          {inWin(t, [12, 26]) && <CssPanel pn={CONTROL_TAG} lit={1} opacity={envelope(f, sec(PC.b.t0 + 8.05), sec(PC.b.t0 + 10.3), 8, 8)}>
            <Tag text={fill("BUG on {row.control} · the control", { row: D.dash.rows.find((x) => x.n === 384) ?? {} })} tone="bug" />
          </CssPanel>}
          <CssPanel pn={L.G3}><ScreenPanel shot="G3" url="github.com/Dakshhhhh-ops/fixwatch/actions" start={PC.g3.f0} dur={PC.g3.df} glow={1 - dark} /></CssPanel>
          {inWin(t, [44, 80]) && <CssPanel pn={L.RIG_HTML}><Local start={PC.r.f0} dur={PC.r.df}><Refusal {...r} layer="html" dur={PC.r.df} /></Local></CssPanel>}
          {inWin(t, [44, 80]) && <CssPanel pn={L.DIGEST}><Page><Local start={PC.l.f0} dur={PC.l.df}><Ledger {...PC.l.props} dur={PC.l.df} /></Local>
            <div style={{ position: "absolute", inset: 0, background: "#0c0d0f", opacity: 0.94 * (1 - ramp(f, PC.l.f0 - 6, 10)) }} /></Page></CssPanel>}
          <CssPanel pn={L.G4}><ScreenPanel shot="G4" url="github.com/openminion/openminion/issues/1217" start={PC.q.f0} dur={PC.q.df} />
            <Marker on={ramp(f, sec(PC.q.t0 + 5.61), 12)} off={t > PC.q.t1 + 1} /></CssPanel>
          <CssPanel pn={L.G2}><ScreenPanel shot="G2" url="github.com/Dakshhhhh-ops/fixwatch/blob/main/CHECKLIST_MAP.md" start={PC.g2.f0} dur={PC.g2.df} /></CssPanel>
          {inWin(t, [80, 104]) && <WallSigns f={f} />}
          <CssPanel pn={L.G1}><ScreenPanel shot="G1" url="github.com/Dakshhhhh-ops/fixwatch/blob/main/BLOCKS_MATRIX.md" start={PC.g1.f0} dur={PC.g1.df} trimBefore={PC.g1.props.trimBefore ?? 0} /></CssPanel>
          {inWin(t, [95, 125]) && <ProbeSigns f={f} />}
          {inWin(t, [108, 140]) && <ArchSigns f={f} riseAt={riseAt} dangerStop={dangerStop} doneAt={doneAt} />}
          <CssPanel pn={L.TABLE}><Page><Local start={PC.tb.f0} dur={PC.tb.df}><Ledger {...PC.tb.props} dur={PC.tb.df} /></Local></Page></CssPanel>
          {inWin(t, [134, 152]) && [0, 1, 2].map((i) => <CssPanel key={i} pn={L.banner(i)} lit={0.6}><Banner i={i} /></CssPanel>)}
          {inWin(t, [134, 152]) && <CssPanel pn={TAG766} lit={0.6} opacity={envelope(f, sec(PC.k.t0 + 4.69), sec(PC.k.t0 + 4.69 + 2.72 + 3), 9, 12)}>
            <Tag text={fill("#766 · script READY, matrix {agents.hosted.r766.verdict}")} tone="bug" size={52} />
          </CssPanel>}
          {inWin(t, [PC.k0.t1 - 1, PC.end.t0]) && <CssPanel pn={{ p: toW(L.ENTR, [0, -2.0, 0.2]), ry: 0, pw: 1500, ph: 100, w: 4.2 }}>
            <Tag text={fill("{dash.counts.labelled} issues labelled awaiting release on {readme.snapshot}")} tone="ink" size={44} /></CssPanel>}
          {inWin(t, [140, 160]) && <CssPanel pn={L.NOTICE} lit={0.8}><Notice f={f} /></CssPanel>}
          <CssPanel pn={L.PAIR_L}><Crop x={150}><ScreenPanel shot="G5" url="github.com/cortensor/community-projects/pull/210" start={PC.pair.f0} dur={PC.pair.df + 60} /></Crop></CssPanel>
          <CssPanel pn={L.PAIR_R}><Crop x={150}><ScreenPanel shot="G4" url="github.com/openminion/openminion/issues/1217" start={PC.pair.f0} dur={PC.pair.df} trimBefore={4} /></Crop></CssPanel>
          {inWin(t, [150, 175]) && <PairPlaques f={f} />}
          <CssPanel pn={L.ENDP} opacity={f >= PC.end.f0 ? 1 : 0}><Local start={PC.end.f0} dur={PC.end.df}>
            <EndCard name={PC.end.props.name} tagline={PC.end.props.tagline} links={PC.end.props.links} dur={PC.end.df} />
          </Local></CssPanel>
        </CssStage>
      </AbsoluteFill>
      {/* flat, always legible: provenance only */}
      <Provenance t={t} f={f} />
      {inWin(t, [PC.r.t0 - 0.5, PC.l.t0 + 0.4]) && <AbsoluteFill style={{ opacity: envelope(f, PC.r.f0 + 20, PC.l.f0 + 10, 10, 10) }}>
        <Local start={PC.r.f0} dur={PC.r.df}><Refusal {...r} layer="strip" dur={PC.r.df} /></Local>
      </AbsoluteFill>}
    </AbsoluteFill>
  );
};

/** how much of the work light each beat needs: boards a lot, screens (lit by themselves) next to none */
const WORK: [typeof PC.b, number][] = [[PC.t, 0.5], [PC.b, 1], [PC.w, 1], [PC.r, 0.5], [PC.wl, 0.8], [PC.p, 0.9], [PC.a, 0.45], [PC.k, 0.35], [PC.k0, 0.35], [PC.f, 0.8]];
const AMBIENT_BOARDS = (camZ: number) => L.AMBIENT.map((a, i) => <Ambient key={i} at={a} idx={i} camZ={camZ} />);

// --- flap texts, every number from data.json ---
const ENTR_LINES = [
  { states: [{ text: "AWAITING", at: L.ENTR_AT < 0 ? -99 : PC.d1.t0 + L.ENTR_AT }, { text: "{dash.counts.checkable} EVIDENCE", at: PC.f.t0 + 3.94 }] },
  { states: [{ text: "RELEASE", at: L.ENTR_AT < 0 ? -99 : PC.d1.t0 + L.ENTR_AT + 0.21 }, { text: "{dash.skips.length} TYPED REASON", at: PC.f.t0 + 5.18 }] },
];
const FIXW_LINES = [{ states: [{ text: "FIXWATCH", at: PC.t.t0 + 0.2 }] }];
const HEAD_LINES = [{ states: [{ text: "{readme.repeats} RUNS PER CELL", at: PC.b.t0 }, { text: "{dash.counts.checkable} OF {dash.counts.labelled} CHECKABLE", at: PC.w.t0 + 0.3 },
  { text: "{dash.counts.shipped}/{dash.counts.checkable} SHIPPED", at: L.T_ALL }] }];

const CONTROL_TAG: Panel = (() => {
  const yRow = L.BL.y(0);
  return { p: toW(L.BOARDST, [L.BL.x(1.5), yRow - BOARD.PY, 0.12]), ry: L.BOARDST.ry, pw: 980, ph: 84, w: 1.0 };
})();
const TAG766: Panel = { ...L.banner(1), p: [L.banner(1).p[0], 4.72, L.banner(1).p[2] - 0.05], pw: 1760, ph: 104, w: 6.4 };

/** A narrower cut of a capture, so its text stands larger on the same screen. */
const Crop: React.FC<{ x: number; children: React.ReactNode }> = ({ x, children }) => (
  <div style={{ width: 1300, height: SCREEN_PX.h, overflow: "hidden", borderRadius: 22 }}><div style={{ marginLeft: -x, width: SCREEN_PX.w }}>{children}</div></div>
);
// --- small HTML pieces in the world ---
const Page: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ position: "relative", width: 1920, height: 1080, background: P.bg, overflow: "hidden", borderRadius: 18,
    boxShadow: "0 0 120px rgba(235,240,255,.5), 0 0 0 10px #16181b" }}>{children}</div>
);
const Tag: React.FC<{ text: string; tone: "bug" | "ok" | "ink"; size?: number }> = ({ text, tone, size = 40 }) => {
  const [bg, fg] = tone === "bug" ? [P.bugBg, P.bug] : tone === "ok" ? [P.okBg, P.ok] : [P.ink, P.bg];
  return <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: bg, color: fg,
    fontFamily: T.monoFont, fontWeight: 700, fontSize: size, borderRadius: 10, boxShadow: "0 10px 30px rgba(0,0,0,.25)", whiteSpace: "nowrap" }}>{text}</div>;
};

const Ticker: React.FC = () => {
  const f = useCurrentFrame();
  const names = D.dash.versions.filter((v) => v !== "dev").map((v) => `openminion-${v}-py3-none-any.whl`);
  return (
    <div style={{ width: 3000, height: 110, background: "#101113", overflow: "hidden", borderRadius: 8, display: "flex", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 70, translate: `${-((f * 5) % (names.length * 900))}px 0`, whiteSpace: "nowrap" }}>
        {[...names, ...names, ...names].map((n, i) => <span key={i} style={{ fontFamily: T.monoFont, fontSize: 58, color: "#f2c66d" }}>{n}</span>)}
      </div>
    </div>
  );
};

/** S04: the count lands on the dashboard page itself, as a toast in the page. */
const Badge: React.FC<{ t: number }> = ({ t }) => {
  const a = Math.min(1, Math.max(0, (t - (PC.d.t0 + 8.35)) / 0.3));
  const b = Math.min(1, Math.max(0, (t - (PC.d.t0 + 8.6)) / 0.3));
  if (a <= 0) return null;
  return (
    <div style={{ position: "absolute", left: L.BADGE.x, top: L.BADGE.y, width: L.BADGE.w, padding: "18px 26px", background: "#fff", borderRadius: 14,
      border: `2px solid ${P.ok}`, boxShadow: "0 20px 50px rgba(20,83,45,.25)", opacity: a, translate: `0 ${(1 - a) * 12}px` }}>
      <div style={{ fontFamily: T.font, fontSize: 28, color: P.muted }}>Each released wheel is hash-checked against PyPI before install</div>
      <div style={{ fontFamily: T.monoFont, fontWeight: 700, fontSize: 40, color: P.ok, opacity: b, marginTop: 8 }}>
        {D.readme.runsLabel} / {D.readme.runsLabel} released-wheel runs, sha256 matched</div>
    </div>
  );
};

/** S08: a marker stroke on the maintainer's line, on the page itself. */
const Marker: React.FC<{ on: number; off: boolean }> = ({ on, off }) => off || on <= 0 ? null : (
  <div style={{ position: "absolute", left: 621, top: 56 + 528, width: 321 * on, height: 27, background: "rgba(250,204,21,.45)", mixBlendMode: "multiply", borderRadius: 4 }} />
);

const stencil = (sz: number, color = P.ink): React.CSSProperties => ({ fontFamily: T.monoFont, fontWeight: 700, fontSize: sz, color, letterSpacing: -1, whiteSpace: "nowrap" });

/** S08: the wall's numbers painted on the plaster beside the flaps. */
const WallSigns: React.FC<{ f: number }> = ({ f }) => {
  const C = D.checklist, cu = PC.wl.props.cues as Record<string, number>;
  const top: Panel = { p: toW(L.WALLST, [L.WALL.x0 + 3.6, L.WALL.y0 + 1.25, 0.02]), ry: L.WALLST.ry, pw: 1400, ph: 170, w: 3.4 };
  const bottom: Panel = { p: toW(L.WALLST, [0, -L.WALL.y0 - 1.3, 0.02]), ry: L.WALLST.ry, pw: 2500, ph: 150, w: 9.4 };
  const looks = [["covered", "covered", P.ok], ["partial", "partial", P.okBg], ["gap", "gaps", P.bugBg], ["hold", "on hold", P.errBg]] as const;
  const s0 = PC.wl.f0;
  return (
    <>
      <CssPanel pn={top} lit={1} dof={false}>
        <div style={{ ...stencil(150), display: "flex", alignItems: "baseline", gap: 30, opacity: ramp(f, s0 + 4, 8), width: "fit-content", padding: "0 36px", background: "#f7f5ee", borderRadius: 14, boxShadow: "0 12px 34px rgba(0,0,0,.35)" }}>
          {Math.round(C.total * ramp(f, s0 + 4, 30))}<span style={{ fontFamily: T.font, fontWeight: 600, fontSize: 70, color: P.muted }}>checklist items</span></div>
      </CssPanel>
      <CssPanel pn={bottom} lit={1} dof={false}>
        <div style={{ display: "flex", justifyContent: "space-between", height: 150, alignItems: "center", padding: "0 50px", boxSizing: "border-box", background: "#f7f5ee", borderRadius: 14, boxShadow: "0 12px 34px rgba(0,0,0,.35)" }}>
          {looks.map(([k, name, bg]) => {
            const a = ramp(f, s0 + sec(cu[k]), 9);
            return <div key={k} style={{ display: "flex", alignItems: "center", gap: 22, opacity: 0.45 + 0.55 * a }}>
              <span style={{ width: 70, height: 70, borderRadius: 10, background: bg, border: `4px solid ${P.ink}` }} />
              <span style={stencil(96)}>{a > 0 ? Math.round(C[k] * ramp(f, s0 + sec(cu[k]), 24)) : "–"}</span>
              <span style={{ fontFamily: T.font, fontWeight: 600, fontSize: 64, color: P.muted }}>{name}</span>
            </div>;
          })}
        </div>
      </CssPanel>
    </>
  );
};

/** S09: the probe board's own labels: its title above, the newest column's pass count below, each broken row named. */
const ProbeSigns: React.FC<{ f: number }> = ({ f }) => {
  const B = D.blocks, s0 = PC.p.f0, pr = PC.p.props;
  const y0 = ((B.probes.length - 1) * 0.5) / 2, x0 = -((B.versions.length - 1) * 1.0) / 2;
  const newestCol = B.versions.indexOf(B.newest);
  const sweepDone = s0 + sec(pr.sweepAt) + newestCol * 4 + 6;
  const title: Panel = { p: toW(L.PROBEST, [x0 - 0.4 + 7.5, y0 + 1.9, 0.02]), ry: L.PROBEST.ry, pw: 1900, ph: 150, w: 15 * L.PROBEST.s };
  const pass: Panel = { p: toW(L.PROBEST, [x0 + newestCol - 2.6, -y0 - 1.15, 0.02]), ry: L.PROBEST.ry, pw: 1100, ph: 110, w: 8.6 * L.PROBEST.s };
  const active = (pr.cues as number[]).reduce((a: number, c: number, i: number) => (f >= s0 + sec(c) ? i : a), -1);
  return (
    <>
      <CssPanel pn={title} lit={1}><div style={{ ...stencil(110), opacity: ramp(f, s0, 10) * (1 - ramp(f, s0 + sec(pr.cues[0] - 1.1), 12)), width: "fit-content", padding: "0 30px", background: "#f7f5ee", borderRadius: 14, boxShadow: "0 12px 34px rgba(0,0,0,.35)" }}>{B.count}<span style={{ fontFamily: T.font, fontWeight: 600, fontSize: 64, color: P.muted }}> probes, on every release</span></div></CssPanel>
      <CssPanel pn={pass} lit={1}><div style={{ ...stencil(76, P.ok), textAlign: "center", padding: "4px 0", opacity: ramp(f, sweepDone, 9), background: "#f7f5ee", borderRadius: 14, boxShadow: "0 12px 34px rgba(0,0,0,.35)" }}>{B.passNewest}/{B.count} PASS on {B.newest} ↑</div></CssPanel>
      {active >= 0 && (pr.cues as number[]).map((c: number, i: number) => {
        if (i > active) return null;
        const ri = L.PROBE_FAIL[i];
        const text = `${B.probes[ri].name} · FAIL ${B.versions[0]} → ${B.versions[B.versions.length - 1]}`;
        const pn: Panel = { p: toW(L.PROBEST, [0, y0 - ri * 0.5 - 0.5, 0.06]), ry: L.PROBEST.ry, pw: 1700, ph: 80, w: 13 * L.PROBEST.s };
        return <CssPanel key={i} pn={pn} lit={0.3} opacity={i === active ? ramp(f, s0 + sec(c) + 4, 9) : 0}>
          <Tag text={text} tone="bug" size={Math.min(46, 1620 / (text.length * 0.6))} />
        </CssPanel>;
      })}
    </>
  );
};

/** S10: each slab's plate, lit as it rises; the satellite and the blocked packet's verdict. */
const ArchSigns: React.FC<{ f: number; riseAt: number[]; dangerStop: number; doneAt: number }> = ({ f, riseAt, dangerStop, doneAt }) => {
  const A = PC.a.props, s0 = PC.a.f0;
  const active = riseAt.reduce((a, r, i) => (f - s0 >= r ? i : a), -1);
  return (
    <>
      {(A.layers as { id: string; label: string; sub?: string }[]).map((l, i) => {
        if (f - s0 < riseAt[i] + 4) return null;
        const pn: Panel = { p: toW(L.ARCH, [W3 / 2 + 0.25 + 1.55, L.ARCH_Y0 + i * GAP + H3 / 2, 0.6]), ry: L.ARCH.ry, pw: 860, ph: 120, w: 2.7 };
        const o = ramp(f - s0, riseAt[i] + 4, 9) ;
        return <CssPanel key={l.id} pn={pn} lit={0.5}>
          <div style={{ opacity: o, translate: `${(1 - ramp(f - s0, riseAt[i] + 4, 10)) * 30}px 0`, borderLeft: `6px solid ${i === active ? T.accent : P.muted}`, padding: "8px 22px", background: "#f7f5ee", borderRadius: "0 12px 12px 0", boxShadow: "0 12px 34px rgba(0,0,0,.35)" }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 16 }}>
              <span style={{ fontFamily: T.monoFont, fontSize: 32, color: T.accent }}>{String(i + 1).padStart(2, "0")}</span>
              <span style={{ fontFamily: T.font, fontWeight: 650, fontSize: 46, color: P.ink }}>{fill(l.label)}</span>
            </div>
            {l.sub && <div style={{ fontFamily: T.font, fontSize: 34, color: P.muted, marginLeft: 54 }}>{fill(l.sub)}</div>}
          </div>
        </CssPanel>;
      })}
      {(A.satellites ?? []).map((s: { id: string; label: string }, i: number) => {
        const n = A.layers.length;
        const pn: Panel = { p: toW(L.ARCH, [-W3 / 2 - 2.6, L.ARCH_Y0 + (i + 0.5) * ((n * GAP) / A.satellites.length) - 0.55, -1.4]), ry: L.ARCH.ry, pw: 700, ph: 60, w: 1.9 };
        return <CssPanel key={s.id} pn={pn} lit={0.5}><div style={{ ...stencil(40, T.accent), textAlign: "center", opacity: ramp(f - s0, doneAt - 9 + i * 4 + 6, 10), background: "#f7f5ee", borderRadius: 14, boxShadow: "0 12px 34px rgba(0,0,0,.35)" }}>{fill(s.label)}</div></CssPanel>;
      })}
      {f - s0 >= dangerStop && (() => {
        const bi = (A.layers as { id: string }[]).findIndex((l) => l.id === A.blockedAt);
        const pn: Panel = { p: toW(L.ARCH, [0.4, L.ARCH_Y0 + bi * GAP + 0.75, 1.5]), ry: L.ARCH.ry, pw: 760, ph: 76, w: 1.75 };
        return <CssPanel pn={pn} lit={0.2} opacity={ramp(f - s0, dangerStop, 6)}><Tag text={`✕ ${fill(A.blockedText)}`} tone="ink" size={40} /></CssPanel>;
      })()}
    </>
  );
};

/** S11: hanging cloth banners, one per recap line, its key words underlined as the voice reaches them. */
const Banner: React.FC<{ i: number }> = ({ i }) => {
  const f = useCurrentFrame();
  const k = PC.k.props;
  const line = fill(k.lines[i]);
  const at = sec(PC.k.t0 + k.lineAt[i]);
  const em = (w: string) => (k.emphasis as string[]).some((e) => w.replace(/[^\w%$.-]/g, "").toLowerCase() === e.toLowerCase());
  const sway = Math.sin(f / 37 + i) * 0.6;
  return (
    <div style={{ width: 2400, height: 330, background: "#f4f2ea", borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center",
      boxShadow: "0 30px 60px rgba(0,0,0,.18), inset 0 -18px 30px rgba(0,0,0,.05)", rotate: `${sway}deg`, transformOrigin: "50% 0%",
      backgroundImage: "repeating-linear-gradient(90deg, rgba(0,0,0,.018) 0 2px, transparent 2px 7px)" }}>
      <div style={{ display: "flex", gap: "0 0.28em", flexWrap: "nowrap", fontFamily: T.font, fontWeight: 650, fontSize: Math.min(92, 2260 / (line.length * 0.5)), letterSpacing: -2, color: P.ink }}>
        {line.split(" ").map((w, wi) => {
          const u = ramp(f, at + wi * 2 + 8, 12);
          return <span key={wi} style={{ display: "inline-block", position: "relative", color: em(w) ? P.ok : P.ink }}>
            {w}{em(w) && <span style={{ position: "absolute", left: 0, bottom: 2, height: 7, width: `${u * 100}%`, background: P.ok, borderRadius: 4 }} />}
          </span>;
        })}
      </div>
    </div>
  );
};

/** S12: a paper notice pinned to a pillar — what is not done yet. */
const Notice: React.FC<{ f: number }> = ({ f }) => {
  const k = PC.k0.props, s0 = PC.k0.f0;
  return (
    <div style={{ width: 900, height: 720, background: "#fbfaf4", padding: "90px 70px", boxSizing: "border-box", rotate: "-1.2deg",
      boxShadow: "0 20px 40px rgba(0,0,0,.22)", fontFamily: T.font, color: P.ink, position: "relative" }}>
      {[[60, 40], [780, 40]].map(([x, y], i) => <span key={i} style={{ position: "absolute", left: x, top: y, width: 26, height: 26, borderRadius: 13, background: P.bug }} />)}
      <div style={{ ...stencil(54, T.accent), letterSpacing: 6, textTransform: "uppercase", opacity: ramp(f, s0 + 6, 10) }}>{k.kicker}</div>
      <div style={{ height: 6, width: 160, background: P.ink, margin: "34px 0 40px" }} />
      {(k.lines as string[]).map((l, i) => (
        <div key={i} style={{ fontSize: 66, fontWeight: 650, lineHeight: 1.12, letterSpacing: -1.5, marginBottom: 46,
          opacity: 0.4 + 0.6 * ramp(f, s0 + sec(k.lineAt[i]), 10) }}>– {fill(l)}</div>
      ))}
    </div>
  );
};

const PairPlaques: React.FC<{ f: number }> = ({ f }) => {
  const pr = PC.pair.props, s0 = PC.pair.f0;
  const plaque = (pn: Panel, text: string, at: number) => (
    <CssPanel pn={{ p: [pn.p[0], pn.p[1] - 2.82, pn.p[2] + 0.02], ry: pn.ry, pw: 1000, ph: 92, w: 5.6 }} lit={0.4}>
      <div style={{ ...stencil(40), textAlign: "center", padding: "12px 0", opacity: ramp(f, at, 10), background: "#f7f5ee", borderRadius: 14, boxShadow: "0 12px 34px rgba(0,0,0,.35)" }}>{text}</div>
    </CssPanel>
  );
  return (
    <>
      {plaque(L.PAIR_L, fill(pr.left.label), s0)}
      {plaque(L.PAIR_R, fill(pr.right.label), s0 + 6)}
      <CssPanel pn={{ p: [(L.PAIR_L.p[0] + L.PAIR_R.p[0]) / 2, L.PAIR_L.p[1] + 2.95, L.PAIR_L.p[2] + 0.02], ry: 0, pw: 2400, ph: 100, w: 11.4 }} lit={0.3}>
        <div style={{ fontFamily: T.font, fontWeight: 600, fontSize: 64, color: P.ink, textAlign: "center", padding: "8px 0", background: "#f7f5ee", borderRadius: 14, boxShadow: "0 12px 34px rgba(0,0,0,.35)", opacity: envelope(f, s0 + 9, s0 + PC.pair.df + 20, 10, 12) }}>
          {fill(pr.overlays[0].text)}</div>
      </CssPanel>
    </>
  );
};

/** Flat provenance chips, only while their page is what the camera looks at. */
const Provenance: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const items: [number, number, string][] = [
    [PC.d1.t0 + 2.8, PC.d1.t0 + 6.2, `live page · captured ${D.captures.D1?.date}`],
    [PC.d.t0 + 0.9, PC.d.t1 + 0.6, `live page · captured ${D.captures.D1?.date}`],
    [PC.g3.t0 + 0.6, PC.g3.t1 - 0.2, fill("CI run {readme.g3Run} · captured {captures.G3.date}")],
    [PC.q.t0, PC.q.t1, fill("live page · captured {captures.G4.date} · cites CI run {readme.prevRun}")],
    [PC.g2.t0 + 0.6, PC.g2.t1 - 0.3, fill("live page · captured {captures.G2.date}")],
    [PC.g1.t0 + 0.6, PC.g1.t1 - 0.2, fill("live page · captured {captures.G1.date}")],
    [PC.l.t0 + 1.0, PC.l.t1 - 0.4, "recorded agent run · data/summarize_log.json"],
    [PC.tb.t0 + 1.0, PC.tb.t1 - 0.5, "from README.md, results/ and the recorded runs"],
    [PC.pair.t0 + 0.9, PC.pair.t1 - 0.3, fill("live pages · captured {captures.G5.date}")],
  ];
  return <>{items.map(([a, b, text], i) => (t >= a - 0.1 && t <= b + 0.4)
    ? <Chip key={i} text={text} x={1920 - 48} y={1008} at={sec(a)} until={sec(b)} anchor="right" tone="plain" size={26} /> : null)}</>;
};
