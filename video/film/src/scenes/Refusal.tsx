import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { P, T } from "../theme";
import { D } from "../data";
import { ramp } from "../lib/anim";
import { CamRig, Flap, Hall, Step, useFontsReady } from "../world/flap";


/** S06. Left: the replay of the real `fixwatch ask --issue 384` run on the Cortensor Portal (video/capture/ask_384.json),
 *  lines appearing at t / N (N = the command's wall time / replay seconds). The run printed its result lines all at
 *  once at the end; the answer is held for the line that speaks it and the check for the line that names it.
 *  Right: one giant flap spins through the board's words and slams onto the plain-code check's verdict.
 *  The parser-bug ask run is never shown. */
export type RefusalProps = {
  replayAt: number;     // s: replay clock starts
  replayDur: number;    // s: on-screen length of the whole run (sets N)
  answerAt: number;     // s: earliest the tool-call / model-answer lines show
  checkAt: number;      // s: earliest the check / usage lines show
  spinAt: number;       // s: the flap starts spinning
  slamAt: number;       // s: the flap lands on the verdict
  layer?: "html" | "strip"; // hall: only the terminal + captions (placed in the world), or only the provenance strip
  answerFlips?: number[]; // s: the flap shows the model's first wheel, fix and BUG range as the voice names them
  dur: number;
};

const ROWS = 8, CHARS = 52;
const SPIN = ["ok", "n/a", "err", "FIXED", "BUG", "ok", "err", "n/a", "FIXED", "BUG", "ok"]; // the board's own words, as a blur
const FX = 7.7; // flap x in world units: centred in the frame's right third, beside the terminal

const FACT_AT = [0.02, 0.06, 0.12, 0.22, 0.27, 0.4, 0.52, 0.6, 0.78];
const FACTS = (x: NonNullable<typeof D.ask.facts>): [string, string][] => [
  ["first_wheel", x.first_wheel], ["accepted_fix", x.accepted_fix.map((n) => `#${n}`).join(", ")], ["bug_versions", x.bug_versions.join(", ")],
  ["bug_control", x.bug_control], ["verdict", x.verdict], ["verified_by", x.published_verification.by], ["verified_on", x.published_verification.versions.join(", ")],
  ["comment", x.published_verification.url.split("#")[1]], ["held", x.held.split(";")[0].replace("kept open for the ", "")],
];

export const Refusal: React.FC<RefusalProps> = (p) => {
  const f = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const ready = useFontsReady();
  const X = D.ask;
  const sec = (s: number) => Math.round(s * fps);
  const N = Math.max(1, Math.round(X.seconds / p.replayDur));
  const now = Math.max(0, (f - sec(p.replayAt)) / fps * N); // recorded wall-clock seconds shown so far
  const holdFor = (s: string) => /check against|LLM calls/.test(s) ? p.checkAt : /model answer|tool calls/.test(s) ? p.answerAt : 0;
  const shown = X.lines.filter((l) => l.t <= now && f >= sec(holdFor(l.line)));
  const golden = X.lines.map((l) => /check against (\S+):/.exec(l.line)?.[1]).find(Boolean) ?? "";
  const slam = sec(p.slamAt);
  const good = X.verdict === "ACCEPTED";
  const ansLine = X.lines.find((l) => l.line.startsWith("model answer"))?.line ?? "";
  const m = /first wheel (\S+?);.*accepted fix (#\d+);.*BUG on (\S+) to (\S+)/.exec(ansLine);
  const ansLabels = m ? [m[1], m[2], `BUG ${m[3]}–${m[4]}`] : [];
  const seq: Step[] = (p.answerFlips ?? []).slice(0, ansLabels.length).map((at, i) => ({ label: ansLabels[i], bg: "#1f2a44", fg: "#c9dafc", at: sec(at), res: 512 }));
  let t = sec(p.spinAt);
  SPIN.forEach((label, i) => { seq.push({ label, at: t, res: 512 }); t += Math.round(2 + i * 0.55); });
  seq.push({ label: X.verdict ?? "", bg: good ? P.okBg : P.bugBg, fg: good ? P.ok : P.bug, at: slam - 3, res: 512 });
  const sinceSlam = f - slam;
  const shake = sinceSlam >= 0 && sinceSlam < 8 ? 0.05 * (1 - sinceSlam / 8) : 0;
  const lit = ramp(f, slam - 3, 6);
  const V3 = (x: number, y: number, z: number) => [x, y, z] as [number, number, number];
  const cam = [
    { t: 0, pos: V3(3.2, 0.2, 15.4), look: V3(3.2, 0, 0), fov: 30 },
    { t: p.slamAt, pos: V3(3.2, 0.1, 15), look: V3(3.2, 0, 0), fov: 30 },
    { t: p.dur / fps, pos: V3(3.2, 0.05, 14.8), look: V3(3.2, 0, 0), fov: 30 },
  ];
  const win = ramp(f, sec(Math.max(0, p.replayAt - 0.6)), 18);
  const wrapped = shown.flatMap((l) => wrap(l.line, CHARS).map((w, j) => ({ ...l, line: w, cont: j > 0, src: l.line })));
  const tail = wrapped.slice(-ROWS);
  const usage = `${X.llmCalls} LLM calls · ${X.seconds} s wall time`;
  return (
    <AbsoluteFill style={{ backgroundColor: p.layer ? "transparent" : P.ink }}>
      {ready && !p.layer && (
        <ThreeCanvas width={W} height={H} flat gl={{ antialias: true }} camera={{ fov: 30, near: 0.1, far: 200, position: [3.2, 0, 15] }}>
          <CamRig keys={cam} shake={shake} />
          <Hall dark={0.7} floorY={-3.4} wallZ={-1} spill={{ color: good ? P.ok : P.bug, amount: lit, pos: [FX, 0, 4] }} />
          <spotLight position={[FX, 5, 10]} angle={0.4} penumbra={0.5} intensity={300 + 200 * lit} color="#fffaf2" />
          <Flap seq={seq} size={[4.3, 2.5]} position={[FX, -0.1, 0]} flipFrames={4} solid blank={{ label: "", res: 512 }} />
        </ThreeCanvas>
      )}
      {p.layer !== "strip" && <>
      {/* captions above and below the flap */}
      {(p.answerFlips ?? []).length > 0 && <div style={{ position: "absolute", left: 1230, width: 660, top: 290, textAlign: "center", fontFamily: T.monoFont, fontWeight: 600,
        fontSize: 32, background: "#14171d", borderRadius: 12, padding: "10px 0", color: "#c9dafc", opacity: ramp(f, sec(p.answerFlips![0]), 9) * (1 - ramp(f, sec(p.checkAt) - 9, 9)) }}>the model's answer</div>}
      <div style={{ position: "absolute", left: 1230, width: 660, top: 290, textAlign: "center", fontFamily: T.monoFont, fontWeight: 600,
        fontSize: 32, background: "#14171d", borderRadius: 12, padding: "10px 0", color: P.bg, opacity: ramp(f, sec(p.checkAt), 9) }}>#384 answer vs {golden}</div>
      <div style={{ position: "absolute", left: 1230, width: 660, top: 760, textAlign: "center", fontFamily: T.monoFont, fontWeight: 600,
        fontSize: 32, background: "#14171d", borderRadius: 12, padding: "10px 0", color: "#c2ebcc", opacity: ramp(f, slam, 9) }}>{usage}</div>
      {/* terminal replay */}
      <div style={{ position: "absolute", left: T.safeX, top: 170, width: 1040, height: 760, borderRadius: 16, overflow: "hidden",
        background: "#111315", boxShadow: "0 40px 120px rgba(0,0,0,.5)", border: `1px solid ${P.err}`, opacity: win,
        translate: `0px ${(1 - win) * 60}px` }}>
        <div style={{ height: 52, display: "flex", alignItems: "center", gap: 10, padding: "0 20px", background: "#1c1e21",
          fontFamily: T.monoFont, fontSize: 26, color: "#a3a9b0" }}>
          {["#565c63", "#565c63", "#565c63"].map((c, i) => <span key={i} style={{ width: 13, height: 13, borderRadius: 7, background: c }} />)}
          <span style={{ marginLeft: 14 }}>$ {clip(X.cmd, 50)}</span>
        </div>
        <div style={{ padding: "18px 26px", fontFamily: T.monoFont, fontSize: 28, lineHeight: "42px" }}>
          {tail.map((l, i) => {
            const isVerdict = l.src.includes("check against");
            const color = isVerdict ? (good ? "#c2ebcc" : "#ffd3c9") : l.src.startsWith("model answer") ? "#93b6ff" : "#e7e7e4";
            return <div key={`${l.t}-${i}`} style={{ color, fontWeight: isVerdict ? 700 : 400, whiteSpace: "pre" }}>{(l.cont ? "  " : "") + l.line}</div>;
          })}
          {now > 0 && now < X.seconds && <div style={{ width: 16, height: 32, marginTop: 5, background: "#e7e7e4", opacity: Math.floor(f / 12) % 2 }} />}
        </div>
        {/* what the one tool hands the model: the stored record, line by line while it thinks */}
        <div style={{ position: "absolute", left: 0, right: 0, top: 52 + 34 + Math.max(2, tail.length) * 42, bottom: 0, padding: "14px 26px", boxSizing: "border-box", background: "#191c20",
          borderTop: "1px solid #343a42", fontFamily: T.monoFont, fontSize: 26, lineHeight: "36px", opacity: ramp(f, sec(p.replayAt), 10) }}>
          <div style={{ color: "#a3a9b0", marginBottom: 6 }}>read_result(384) returns · stored result for #384</div>
          {FACTS(X.facts).map(([k, v], i) => (
            <div key={k} style={{ display: "flex", whiteSpace: "pre", opacity: ramp(f, sec(p.replayAt + FACT_AT[i] * (p.answerAt - p.replayAt)), 6) }}>
              <span style={{ width: 300, flex: "none", color: "#7f8892" }}>{k}</span><span style={{ color: k === "verdict" ? "#c2ebcc" : "#e7e7e4" }}>{v}</span></div>
          ))}
        </div>
      </div>
      </>}
      {/* persistent strip: what ran, where, when; the run's wall clock and the compression factor */}
      {p.layer !== "html" && 
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 104, display: "flex", alignItems: "center", gap: 22,
        padding: `0 ${T.safeX}px`, background: P.accent, color: "#fff", fontFamily: T.monoFont, fontWeight: 600, fontSize: 28, whiteSpace: "nowrap",
        opacity: ramp(f, 0, 9) }}>
        <span style={{ width: 18, height: 18, borderRadius: 9, background: "#fff", opacity: now < X.seconds ? 0.5 + 0.5 * Math.abs(Math.sin(f / 9)) : 0.35 }} />
        <span>{X.stub ? "PLACEHOLDER · run not recorded yet" : `RECORDED ON THE CORTENSOR PORTAL · ${X.model} · ${X.date}`}</span>
        <span style={{ marginLeft: "auto", textAlign: "right", lineHeight: 1.1 }}>
          <span style={{ fontSize: 38, fontWeight: 700 }}>{clock(Math.min(now, X.seconds))}</span>
          <span style={{ display: "block", fontSize: 26, opacity: 0.85 }}>of {clock(X.seconds)} wall time · compressed ×{N}</span>
        </span>
      </div>}
    </AbsoluteFill>
  );
};

const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${(s % 60).toFixed(1).padStart(4, "0")}`;
const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
/** Word wrap to n chars (continuation lines indented by the caller). */
const wrap = (s: string, n: number) => {
  const out: string[] = []; let cur = "";
  for (const w of s.split(" ")) {
    if ((cur + " " + w).trim().length > n - 2 && cur) { out.push(cur); cur = w; } else cur = (cur + " " + w).trim();
  }
  if (cur) out.push(cur);
  return out.flatMap((l) => (l.length > n ? [clip(l, n)] : [l]));
};

/** 3D content only (no canvas, camera or hall), for the continuous hall. */
export const RefusalGroup: React.FC<RefusalProps> = (p) => {
  const f = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const ready = true;
  const X = D.ask;
  const sec = (s: number) => Math.round(s * fps);
  const N = Math.max(1, Math.round(X.seconds / p.replayDur));
  const now = Math.max(0, (f - sec(p.replayAt)) / fps * N); // recorded wall-clock seconds shown so far
  const holdFor = (s: string) => /check against|LLM calls/.test(s) ? p.checkAt : /model answer|tool calls/.test(s) ? p.answerAt : 0;
  const shown = X.lines.filter((l) => l.t <= now && f >= sec(holdFor(l.line)));
  const golden = X.lines.map((l) => /check against (\S+):/.exec(l.line)?.[1]).find(Boolean) ?? "";
  const slam = sec(p.slamAt);
  const good = X.verdict === "ACCEPTED";
  const ansLine = X.lines.find((l) => l.line.startsWith("model answer"))?.line ?? "";
  const m = /first wheel (\S+?);.*accepted fix (#\d+);.*BUG on (\S+) to (\S+)/.exec(ansLine);
  const ansLabels = m ? [m[1], m[2], `BUG ${m[3]}–${m[4]}`] : [];
  const seq: Step[] = (p.answerFlips ?? []).slice(0, ansLabels.length).map((at, i) => ({ label: ansLabels[i], bg: "#1f2a44", fg: "#c9dafc", at: sec(at), res: 512 }));
  let t = sec(p.spinAt);
  SPIN.forEach((label, i) => { seq.push({ label, at: t, res: 512 }); t += Math.round(2 + i * 0.55); });
  seq.push({ label: X.verdict ?? "", bg: good ? P.okBg : P.bugBg, fg: good ? P.ok : P.bug, at: slam - 3, res: 512 });
  const sinceSlam = f - slam;
  const shake = sinceSlam >= 0 && sinceSlam < 8 ? 0.05 * (1 - sinceSlam / 8) : 0;
  const lit = ramp(f, slam - 3, 6);
  const V3 = (x: number, y: number, z: number) => [x, y, z] as [number, number, number];
  const cam = [
    { t: 0, pos: V3(3.2, 0.2, 15.4), look: V3(3.2, 0, 0), fov: 30 },
    { t: p.slamAt, pos: V3(3.2, 0.1, 15), look: V3(3.2, 0, 0), fov: 30 },
    { t: p.dur / fps, pos: V3(3.2, 0.05, 14.8), look: V3(3.2, 0, 0), fov: 30 },
  ];
  const win = ramp(f, sec(Math.max(0, p.replayAt - 0.6)), 18);
  const wrapped = shown.flatMap((l) => wrap(l.line, CHARS).map((w, j) => ({ ...l, line: w, cont: j > 0, src: l.line })));
  const tail = wrapped.slice(-ROWS);
  const usage = `${X.llmCalls} LLM calls · ${X.seconds} s wall time`;
  return (
    <>
          <spotLight position={[FX, 5, 10]} angle={0.4} penumbra={0.5} intensity={(300 + 200 * lit) * ((p as { lightScale?: number }).lightScale ?? 1)} color="#fffaf2" />
          <Flap seq={seq} size={[4.3, 2.5]} position={[FX, -0.1, 0]} flipFrames={4} solid blank={{ label: "#384", res: 512 }} />
    </>
  );
};
