import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { P, T } from "../theme";
import { D, fill } from "../data";
import { rand, ramp } from "../lib/anim";
import { BoardFrame, CamKey, CamRig, Flap, Hall, Step, useFontsReady } from "../world/flap";

/** The entrance board of the hall: lines of single-character flaps that spin through letters and settle (Solari).
 *  Each line can change state later (S12: AWAITING RELEASE → the result). `strip` scrolls the wheel filenames under it
 *  (one per released version from the dashboard data). `dark` is the near-black inversion. */
export type FlapTitleProps = {
  lines: { states: { text: string; at: number }[] }[];
  strip?: boolean;
  dark?: boolean;
  overlay?: boolean;            // transparent ground, for use over a screen capture
  box?: { x: number; y: number; w: number; h: number }; // overlay canvas box in px
  sub?: string;                 // a line of Inter under the board
  subAt?: number;
  cam?: CamKey[];
  dur: number;
};

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·#";

export const FlapTitle: React.FC<FlapTitleProps> = ({ lines, strip, dark, overlay, box, sub, subAt = 1.2, cam, dur }) => {
  const f = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const ready = useFontsReady();
  const sec = (s: number) => Math.round(s * fps);
  const texts = lines.map((l) => l.states.map((s) => ({ text: fill(s.text).toUpperCase(), at: s.at })));
  const width = Math.max(...texts.flat().map((s) => s.text.length));
  const CW = 0.82, CH = 1.18, PXc = 0.9, PYc = 1.42;
  const x0 = -((width - 1) * PXc) / 2, yTop = ((lines.length - 1) * PYc) / 2 + 0.3;
  const durS = dur / fps;
  const bw = box?.w ?? W, bh = box?.h ?? H;
  const fit = ((width * PXc + 0.6) / 2) / Math.tan((34 / 2) * Math.PI / 180) / (bw / bh); // distance that fits the row
  const k: CamKey[] = cam ?? (box ? [
    { t: 0, pos: [0, 0.3, fit * 1.04], look: [0, 0.3, 0], fov: 34 },
    { t: durS, pos: [0, 0.3, fit * 1.0], look: [0, 0.3, 0], fov: 34 },
  ] : [
    { t: 0, pos: [0, -0.8, 19], look: [0, 0, 0], fov: 34 },
    { t: durS, pos: [0, -0.4, 16.8], look: [0, 0.1, 0], fov: 34 },
  ]);
  const seqFor = (li: number, ci: number): Step[] => {
    const seq: Step[] = [];
    texts[li].forEach((st, si) => {
      const pad = Math.floor((width - st.text.length) / 2);
      const ch = st.text[ci - pad] ?? " ";
      const start = sec(st.at) + ci * 2;
      const spins = ch === " " ? 0 : 3 + Math.floor(rand(li * 97 + ci * 13 + si) * 4);
      for (let s = 0; s < spins; s++) seq.push({ label: GLYPHS[Math.floor(rand(li * 31 + ci * 7 + s + si * 5) * GLYPHS.length)], at: start + s * 3 });
      seq.push({ label: ch === " " ? "" : ch, at: start + spins * 3 });
    });
    return seq;
  };
  return (
    <AbsoluteFill style={{ backgroundColor: overlay ? "transparent" : dark ? P.ink : P.bg }}>
      {ready && (
        <div style={{ position: "absolute", left: box?.x ?? 0, top: box?.y ?? 0, width: bw, height: bh }}>
        <ThreeCanvas width={bw} height={bh} flat gl={{ antialias: true, alpha: true }} camera={{ fov: 34, near: 0.1, far: 300, position: [0, 0, 19] }}>
          <CamRig keys={k} />
          {!overlay && <Hall dark={dark ? 1 : 0} floorY={-4.2} wallZ={-1.2} />}
          {dark && <spotLight position={[0, 3, 14]} angle={0.5} penumbra={0.6} intensity={500} color="#fffaf2" />}
          {overlay && <><hemisphereLight args={[P.bg, P.line, 1.6]} /><directionalLight position={[-8, 14, 12]} intensity={1.4} /></>}
          <BoardFrame w={width * PXc + 0.2} h={lines.length * PYc} position={[0, yTop - ((lines.length - 1) * PYc) / 2, 0]} />
          {texts.map((_, li) => Array.from({ length: width }).map((__, ci) => (
            <Flap key={`${li}-${ci}`} seq={seqFor(li, ci)} size={[CW, CH]} position={[x0 + ci * PXc, yTop - li * PYc, 0]} flipFrames={3}
              blank={{ label: "", res: 256 }} />
          )))}
        </ThreeCanvas>
        </div>
      )}
      {strip && <WheelStrip dark={dark} />}
      {sub && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: strip ? 250 : 170, textAlign: "center", fontFamily: T.font, fontWeight: 600,
          fontSize: 44, color: dark ? P.bg : P.ink, opacity: ramp(f, sec(subAt), 9), translate: `0 ${(1 - ramp(f, sec(subAt), 9)) * 12}px` }}>{fill(sub)}</div>
      )}
    </AbsoluteFill>
  );
};

/** The wheels people install, one filename per released version (dashboard versions, dev excluded), drifting left. */
const WheelStrip: React.FC<{ dark?: boolean }> = ({ dark }) => {
  const f = useCurrentFrame();
  const names = D.dash.versions.filter((v) => v !== "dev").map((v) => `openminion-${v}-py3-none-any.whl`);
  const row = [...names, ...names];
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 120, height: 60, overflow: "hidden", opacity: ramp(f, 12, 12) }}>
      <div style={{ display: "flex", gap: 48, translate: `${-((f * 4) % (names.length * 640))}px 0`, whiteSpace: "nowrap" }}>
        {row.map((n, i) => <span key={i} style={{ fontFamily: T.monoFont, fontSize: 32, color: dark ? "#a3a9b0" : P.muted }}>{n}</span>)}
      </div>
    </div>
  );
};

/** 3D content only (no canvas, camera or hall), for the continuous hall. */
export const FlapBoardGroup: React.FC<FlapTitleProps> = ({ lines, strip, dark, overlay, box, sub, subAt = 1.2, cam, dur }) => {
  const f = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const ready = true;
  const sec = (s: number) => Math.round(s * fps);
  const texts = lines.map((l) => l.states.map((s) => ({ text: fill(s.text).toUpperCase(), at: s.at })));
  const width = Math.max(...texts.flat().map((s) => s.text.length));
  const CW = 0.82, CH = 1.18, PXc = 0.9, PYc = 1.42;
  const x0 = -((width - 1) * PXc) / 2, yTop = ((lines.length - 1) * PYc) / 2 + 0.3;
  const durS = dur / fps;
  const bw = box?.w ?? W, bh = box?.h ?? H;
  const fit = ((width * PXc + 0.6) / 2) / Math.tan((34 / 2) * Math.PI / 180) / (bw / bh); // distance that fits the row
  const k: CamKey[] = cam ?? (box ? [
    { t: 0, pos: [0, 0.3, fit * 1.04], look: [0, 0.3, 0], fov: 34 },
    { t: durS, pos: [0, 0.3, fit * 1.0], look: [0, 0.3, 0], fov: 34 },
  ] : [
    { t: 0, pos: [0, -0.8, 19], look: [0, 0, 0], fov: 34 },
    { t: durS, pos: [0, -0.4, 16.8], look: [0, 0.1, 0], fov: 34 },
  ]);
  const seqFor = (li: number, ci: number): Step[] => {
    const seq: Step[] = [];
    texts[li].forEach((st, si) => {
      const pad = Math.floor((width - st.text.length) / 2);
      const ch = st.text[ci - pad] ?? " ";
      const start = sec(st.at) + ci * 2;
      const spins = ch === " " ? 0 : 3 + Math.floor(rand(li * 97 + ci * 13 + si) * 4);
      for (let s = 0; s < spins; s++) seq.push({ label: GLYPHS[Math.floor(rand(li * 31 + ci * 7 + s + si * 5) * GLYPHS.length)], at: start + s * 3 });
      seq.push({ label: ch === " " ? "" : ch, at: start + spins * 3 });
    });
    return seq;
  };
  return (
    <>
          <BoardFrame w={width * PXc + 0.2} h={lines.length * PYc} position={[0, yTop - ((lines.length - 1) * PYc) / 2, 0]} />
          {texts.map((_, li) => Array.from({ length: width }).map((__, ci) => (
            <Flap key={`${li}-${ci}`} seq={seqFor(li, ci)} size={[CW, CH]} position={[x0 + ci * PXc, yTop - li * PYc, 0]} flipFrames={3}
              blank={{ label: "", res: 256 }} />
          )))}
    </>
  );
};
