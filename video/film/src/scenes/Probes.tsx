import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { P, T } from "../theme";
import { D } from "../data";
import { ramp } from "../lib/anim";
import { BoardFrame, CamKey, CamRig, Flap, Hall, useFontsReady } from "../world/flap";

/** S09: the 36-probe board (BLOCKS_MATRIX.md, generated from results/blocks). The releases sweep in column by
 *  column; most rows turn PASS along the way; the always-FAIL rows never turn. The camera pushes to each of those
 *  rows on its cue and its name is pinned beside it. */
export type ProbesProps = { sweepAt?: number; cues: number[]; dur: number };

export const Probes: React.FC<ProbesProps> = ({ sweepAt = 0.4, cues, dur }) => {
  const f = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const ready = useFontsReady();
  const B = D.blocks;
  const PXp = 1.0, PYp = 0.5, TW = 0.92, TH = 0.42;
  const cols = B.versions.length, rows = B.probes.length;
  const x0 = -((cols - 1) * PXp) / 2, y0 = ((rows - 1) * PYp) / 2;
  const sec = (s: number) => Math.round(s * fps);
  const fail = B.alwaysFail.map((n) => B.probes.findIndex((p) => p.name === n));
  const durS = dur / fps;
  const cam: CamKey[] = [
    { t: 0, pos: [0, 0, 30], look: [0, 0, 0], fov: 36 },
    { t: Math.max(0.6, (cues[0] ?? 2) - 0.8), pos: [0, 0, 27], look: [0, 0, 0], fov: 36 },
  ];
  fail.forEach((ri, i) => {
    const y = y0 - ri * PYp;
    const t = cues[i] ?? 2 + i * 2;
    cam.push({ t, pos: [0, y - 1.0, 17], look: [0, y - 0.6, 0], fov: 36 });
    cam.push({ t: t + 1.2, pos: [0.3, y - 1.0, 16.6], look: [0.3, y - 0.6, 0], fov: 36 });
  });
  cam.push({ t: durS, pos: [0, 0, 28], look: [0, 0, 0], fov: 36 });
  cam.sort((a, b) => a.t - b.t);
  const active = cues.reduce((a, c, i) => (f >= sec(c) ? i : a), -1);
  const pulse = active >= 0 ? Math.max(0, 1 - (f - sec(cues[active])) / sec(0.8)) : 0;
  const newestCol = B.versions.indexOf(B.newest);
  const passShown = B.probes.filter((p) => p.cells[newestCol] === "PASS").length;
  const sweepDone = sec(sweepAt) + Math.round(newestCol * 4) + 6;
  return (
    <AbsoluteFill style={{ backgroundColor: P.bg }}>
      {ready && (
        <ThreeCanvas width={W} height={H} flat gl={{ antialias: true }} camera={{ fov: 36, near: 0.1, far: 300, position: [0, 0, 30] }}>
          <CamRig keys={cam} />
          <Hall floorY={-y0 - 3} wallZ={-1} spill={{ color: P.bug, amount: pulse, pos: [0, active >= 0 ? y0 - fail[active] * PYp : 0, 4] }} />
          <BoardFrame w={cols * PXp} h={rows * PYp + 0.8} position={[0, 0.3, 0]} />
          {B.versions.map((v, ci) => <Flap key={v} seq={[{ label: v, at: -99 }]} size={[TW, TH * 0.9]} position={[x0 + ci * PXp, y0 + PYp * 1.1, 0]} />)}
          {B.probes.map((p, ri) => p.cells.map((c, ci) => (
            <Flap key={`${ri}-${ci}`} seq={[{ label: "", at: -99 }, { label: c, at: sec(sweepAt) + Math.round(ci * 4 + ri * 0.15) }]}
              size={[TW, TH]} position={[x0 + ci * PXp, y0 - ri * PYp, 0]} flipFrames={5} />
          )))}
          {active >= 0 && [0.27, -0.27].map((dy) => (
            <mesh key={dy} position={[0, y0 - fail[active] * PYp + dy, 0.03]}>
              <boxGeometry args={[cols * PXp, 0.05, 0.02]} />
              <meshBasicMaterial color={P.bug} />
            </mesh>
          ))}
        </ThreeCanvas>
      )}
      <div style={{ position: "absolute", left: T.safeX, top: 50, display: "flex", alignItems: "baseline", gap: 18, opacity: ramp(f, 0, 9),
        background: P.panel, padding: "10px 28px", borderRadius: 14, boxShadow: "0 12px 34px rgba(28,30,33,.2)" }}>
        <span style={{ fontFamily: T.monoFont, fontWeight: 700, fontSize: 64, color: P.ink }}>{B.count}</span>
        <span style={{ fontFamily: T.font, fontWeight: 600, fontSize: 40, color: P.muted }}>probes on every release</span>
        <span style={{ marginLeft: 30, fontFamily: T.monoFont, fontWeight: 700, fontSize: 48, color: P.ok, opacity: ramp(f, sweepDone, 9) }}>
          {passShown}/{B.count} PASS on {B.newest}</span>
      </div>
      {/* the always-FAIL probe the camera is on, named in a lower third (pinned labels would cover the row) */}
      {active >= 0 && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 120, display: "flex", justifyContent: "center" }}>
          <div key={active} style={{ background: P.bugBg, color: P.bug, fontFamily: T.monoFont, fontWeight: 600, fontSize: 36, padding: "14px 28px",
            borderRadius: 12, boxShadow: "0 12px 34px rgba(28,30,33,.25)", opacity: ramp(f, sec(cues[active]) + 4, 9),
            translate: `0 ${(1 - ramp(f, sec(cues[active]) + 4, 9)) * 12}px` }}>
            {B.probes[fail[active]].name} · FAIL {B.versions[0]} → {B.versions[cols - 1]}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

/** 3D content only (no canvas, camera or hall), for the continuous hall. */
export const ProbesGroup: React.FC<ProbesProps> = ({ sweepAt = 0.4, cues, dur }) => {
  const f = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const ready = true;
  const B = D.blocks;
  const PXp = 1.0, PYp = 0.5, TW = 0.92, TH = 0.42;
  const cols = B.versions.length, rows = B.probes.length;
  const x0 = -((cols - 1) * PXp) / 2, y0 = ((rows - 1) * PYp) / 2;
  const sec = (s: number) => Math.round(s * fps);
  const fail = B.alwaysFail.map((n) => B.probes.findIndex((p) => p.name === n));
  const durS = dur / fps;
  const cam: CamKey[] = [
    { t: 0, pos: [0, 0, 30], look: [0, 0, 0], fov: 36 },
    { t: Math.max(0.6, (cues[0] ?? 2) - 0.8), pos: [0, 0, 27], look: [0, 0, 0], fov: 36 },
  ];
  fail.forEach((ri, i) => {
    const y = y0 - ri * PYp;
    const t = cues[i] ?? 2 + i * 2;
    cam.push({ t, pos: [0, y - 1.0, 17], look: [0, y - 0.6, 0], fov: 36 });
    cam.push({ t: t + 1.2, pos: [0.3, y - 1.0, 16.6], look: [0.3, y - 0.6, 0], fov: 36 });
  });
  cam.push({ t: durS, pos: [0, 0, 28], look: [0, 0, 0], fov: 36 });
  cam.sort((a, b) => a.t - b.t);
  const active = cues.reduce((a, c, i) => (f >= sec(c) ? i : a), -1);
  const pulse = active >= 0 ? Math.max(0, 1 - (f - sec(cues[active])) / sec(0.8)) : 0;
  const newestCol = B.versions.indexOf(B.newest);
  const passShown = B.probes.filter((p) => p.cells[newestCol] === "PASS").length;
  const sweepDone = sec(sweepAt) + Math.round(newestCol * 4) + 6;
  return (
    <>
          <BoardFrame w={cols * PXp} h={rows * PYp + 0.8} position={[0, 0.3, 0]} />
          {B.versions.map((v, ci) => <Flap key={v} seq={[{ label: v, at: -99 }]} size={[TW, TH * 0.9]} position={[x0 + ci * PXp, y0 + PYp * 1.1, 0]} />)}
          {B.probes.map((p, ri) => p.cells.map((c, ci) => (
            <Flap key={`${ri}-${ci}`} seq={[{ label: "–", bg: "#3a414c", fg: "#8b929c", at: -99 }, { label: c, at: sec(sweepAt) + Math.round(ci * 4 + ri * 0.15) }]}
              size={[TW, TH]} position={[x0 + ci * PXp, y0 - ri * PYp, 0]} flipFrames={5} />
          )))}
          {active >= 0 && [0.27, -0.27].map((dy) => (
            <mesh key={dy} position={[0, y0 - fail[active] * PYp + dy, 0.03]}>
              <boxGeometry args={[cols * PXp, 0.05, 0.02]} />
              <meshBasicMaterial color={P.bug} />
            </mesh>
          ))}
    </>
  );
};
