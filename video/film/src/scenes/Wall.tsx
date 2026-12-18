import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { P, T } from "../theme";
import { D } from "../data";
import { ramp } from "../lib/anim";
import { BoardFrame, CamKey, CamRig, Flap, Hall, useFontsReady } from "../world/flap";

/** S08, the number made physical: one flap per checklist item (CHECKLIST_MAP.md totals, read at build time), flipping
 *  group by group as the voice names each count, in status order so the groups read as bands. Then a pull back so the
 *  thin covered band reads against the rest. */
export type WallProps = { cues: { covered: number; partial: number; gap: number; hold: number }; pullAt?: number; dur: number };

const KEYS = ["covered", "partial", "gap", "hold"] as const;
const LOOK = { covered: { bg: P.ok, fg: P.okBg, name: "covered" }, partial: { bg: P.okBg, fg: P.ok, name: "partial" },
  gap: { bg: P.bugBg, fg: P.bug, name: "gaps" }, hold: { bg: P.errBg, fg: P.err, name: "on hold" } };

/** Columns × rows near a wide 2.4:1 band; exact when the total has such a divisor. */
const grid = (n: number) => {
  let best = { c: Math.ceil(Math.sqrt(n * 2.4)), r: 0, err: 9 };
  for (let c = 16; c <= 48; c++) if (n % c === 0) { const e = Math.abs(c / (n / c) - 2.4); if (e < best.err) best = { c, r: n / c, err: e }; }
  return { c: best.c, r: best.r || Math.ceil(n / best.c) };
};

export const Wall: React.FC<WallProps> = ({ cues, pullAt, dur }) => {
  const f = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const ready = useFontsReady();
  const C = D.checklist;
  const { c: cols, r: rows } = grid(C.total);
  const PXw = 0.62, PYw = 0.48, TW = 0.56, TH = 0.42;
  const x0 = -((cols - 1) * PXw) / 2, y0 = ((rows - 1) * PYw) / 2;
  const sec = (s: number) => Math.round(s * fps);
  const groupOf: (typeof KEYS[number])[] = [];
  KEYS.forEach((k) => { for (let i = 0; i < C[k]; i++) groupOf.push(k); });
  const startIdx: Record<string, number> = {};
  let acc = 0; KEYS.forEach((k) => { startIdx[k] = acc; acc += C[k]; });
  const durS = dur / fps, pull = pullAt ?? durS - 2.2;
  const cam: CamKey[] = [
    { t: 0, pos: [x0 - 2, 0.6, 7.5], look: [x0 + 6, 0, 0], fov: 36 },
    { t: Math.max(0.5, pull - 0.4), pos: [x0 + cols * PXw * 0.62, 0.2, 9], look: [x0 + cols * PXw * 0.7, 0, 0], fov: 36 },
    { t: pull + 1.4, pos: [0, -0.6, 17], look: [0, -0.4, 0], fov: 36 },
    { t: durS, pos: [0, -0.6, 17.8], look: [0, -0.4, 0], fov: 36 },
  ];
  const counted = (k: typeof KEYS[number]) => Math.round(C[k] * ramp(f, sec(cues[k]), sec(0.9)));
  const totalShown = Math.round(C.total * ramp(f, 0, sec(0.9)));
  return (
    <AbsoluteFill style={{ backgroundColor: P.bg }}>
      {ready && (
        <ThreeCanvas width={W} height={H} flat gl={{ antialias: true }} camera={{ fov: 36, near: 0.1, far: 300, position: [0, 0, 17] }}>
          <CamRig keys={cam} />
          <Hall floorY={-y0 - 3.2} wallZ={-1} />
          <BoardFrame w={cols * PXw} h={rows * PYw} position={[0, 0, 0]} />
          {groupOf.map((k, i) => {
            const cx = i % cols, cy = Math.floor(i / cols);
            const j = i - startIdx[k]; // wave inside the group
            return <Flap key={i} seq={[{ label: "", bg: P.ink, at: -99 }, { label: "", bg: LOOK[k].bg, at: sec(cues[k]) + Math.round((j / Math.max(1, C[k])) * sec(0.8)) }]}
              size={[TW, TH]} position={[x0 + cx * PXw, y0 - cy * PYw, 0]} flipFrames={5} />;
          })}
        </ThreeCanvas>
      )}
      <div style={{ position: "absolute", left: T.safeX, top: 50, fontFamily: T.monoFont, fontWeight: 700, fontSize: 64, color: P.ink,
        background: P.panel, padding: "6px 28px", borderRadius: 14, boxShadow: "0 12px 34px rgba(28,30,33,.2)" }}>
        {totalShown} <span style={{ fontFamily: T.font, fontWeight: 600, fontSize: 40, color: P.muted }}>checklist items</span>
      </div>
      <div style={{ position: "absolute", left: T.safeX, right: T.safeX, bottom: 110, display: "flex", gap: 22, justifyContent: "center" }}>
        {KEYS.map((k) => {
          const a = ramp(f, sec(cues[k]), 9);
          return (
            <div key={k} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 24px", background: P.panel, borderRadius: 14,
              opacity: 0.25 + 0.75 * a, translate: `0 ${(1 - a) * 12}px`, boxShadow: "0 12px 34px rgba(28,30,33,.15)" }}>
              <span style={{ width: 30, height: 30, borderRadius: 6, background: LOOK[k].bg, border: `2px solid ${P.ink}` }} />
              <span style={{ fontFamily: T.monoFont, fontWeight: 700, fontSize: 48, color: P.ink }}>{counted(k)}</span>
              <span style={{ fontFamily: T.font, fontWeight: 600, fontSize: 36, color: P.muted }}>{LOOK[k].name}</span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/** 3D content only (no canvas, camera or hall), for the continuous hall. */
export const WallGroup: React.FC<WallProps> = ({ cues, pullAt, dur }) => {
  const f = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const ready = true;
  const C = D.checklist;
  const { c: cols, r: rows } = grid(C.total);
  const PXw = 0.62, PYw = 0.48, TW = 0.56, TH = 0.42;
  const x0 = -((cols - 1) * PXw) / 2, y0 = ((rows - 1) * PYw) / 2;
  const sec = (s: number) => Math.round(s * fps);
  const groupOf: (typeof KEYS[number])[] = [];
  KEYS.forEach((k) => { for (let i = 0; i < C[k]; i++) groupOf.push(k); });
  const startIdx: Record<string, number> = {};
  let acc = 0; KEYS.forEach((k) => { startIdx[k] = acc; acc += C[k]; });
  const durS = dur / fps, pull = pullAt ?? durS - 2.2;
  const cam: CamKey[] = [
    { t: 0, pos: [x0 - 2, 0.6, 7.5], look: [x0 + 6, 0, 0], fov: 36 },
    { t: Math.max(0.5, pull - 0.4), pos: [x0 + cols * PXw * 0.62, 0.2, 9], look: [x0 + cols * PXw * 0.7, 0, 0], fov: 36 },
    { t: pull + 1.4, pos: [0, -0.6, 17], look: [0, -0.4, 0], fov: 36 },
    { t: durS, pos: [0, -0.6, 17.8], look: [0, -0.4, 0], fov: 36 },
  ];
  const counted = (k: typeof KEYS[number]) => Math.round(C[k] * ramp(f, sec(cues[k]), sec(0.9)));
  const totalShown = Math.round(C.total * ramp(f, 0, sec(0.9)));
  return (
    <>
          <BoardFrame w={cols * PXw} h={rows * PYw} position={[0, 0, 0]} />
          {groupOf.map((k, i) => {
            const cx = i % cols, cy = Math.floor(i / cols);
            const j = i - startIdx[k]; // wave inside the group
            const no = `#${C.items[k][j]}`; // the issue this checklist item belongs to
            return <Flap key={i} seq={[{ label: "", bg: P.ink, at: -99 }, { label: no, bg: "#b9bcc2", fg: "#6d7178", at: -20 + cx * 2 + cy }, { label: no, bg: LOOK[k].bg, fg: LOOK[k].fg, at: sec(cues[k]) + Math.round((j / Math.max(1, C[k])) * sec(0.8)) }]}
              size={[TW, TH]} position={[x0 + cx * PXw, y0 - cy * PYw, 0]} flipFrames={5} />;
          })}
    </>
  );
};
