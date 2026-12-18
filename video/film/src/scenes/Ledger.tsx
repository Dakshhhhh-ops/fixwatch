import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { P, T } from "../theme";
import { D, fill } from "../data";
import { ramp } from "../lib/anim";
import { ModelPill } from "../world/ui";

/** Flap-row cards on the off-white page. Each row enters as a flap: hinged at its top edge, falling from -90° to flat
 *  with a small settle (the film's one entrance for rows).
 *  - digest (S07): the summarize agent's record (data/summarize_log.json) and the first digest lines, each issue
 *    number ticked once it matches the dashboard's own first-fixed release (checked in build_data.py).
 *  - table (S10b): the model-to-job table; cells are {data.path} templates. */
export type LedgerProps = {
  mode: "digest" | "table";
  title?: string;
  head?: string;                 // digest: the record line (template)
  lines?: number;                // digest: how many digest lines
  rows?: { cells: string[]; tone?: "ok" | "bug" | "plain" | "hold"; note?: string }[];
  columns?: string[];
  at?: number; stagger?: number; pill?: boolean;
  spot?: { row: number; at: number; until: number }; // table: the row being spoken about (s)
  dur: number;
};

const FlapIn: React.FC<{ at: number; children: React.ReactNode }> = ({ at, children }) => {
  const f = useCurrentFrame();
  const t = ramp(f, at, 9);
  const settle = f >= at + 9 && f < at + 15 ? Math.sin(((f - at - 9) / 6) * Math.PI) * 6 : 0;
  return (
    <div style={{ perspective: 1400 }}>
      <div style={{ transformOrigin: "50% 0%", transform: `rotateX(${(1 - t) * -90 + settle}deg)`, opacity: Math.min(1, t * 2) }}>{children}</div>
    </div>
  );
};

export const Ledger: React.FC<LedgerProps> = (p) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const at = Math.round((p.at ?? 0.4) * fps), st = Math.round((p.stagger ?? 0.5) * fps);
  const tone = (t?: string) => t === "ok" ? [P.okBg, P.ok] : t === "bug" ? [P.bugBg, P.bug] : t === "hold" ? [P.errBg, P.err] : [P.panel, P.ink];
  return (
    <AbsoluteFill style={{ padding: `${p.pill ? 190 : 150}px ${T.safeX}px 120px`, gap: 18 }}>
      {p.pill && <ModelPill at={0} working={f < at + st * 6} />}
      {p.title && <div style={{ fontFamily: T.font, fontWeight: 650, fontSize: T.h3, color: P.ink, letterSpacing: -1, opacity: ramp(f, 0, 9),
        translate: `0 ${(1 - ramp(f, 0, 9)) * 12}px`, marginBottom: 10 }}>{fill(p.title)}</div>}
      {p.mode === "digest" && (
        <>
          {p.head && <FlapIn at={at}><div style={{ background: P.ink, color: P.bg, fontFamily: T.monoFont, fontWeight: 600, fontSize: 36,
            padding: "22px 30px", borderRadius: 14 }}>{fill(p.head)}</div></FlapIn>}
          {D.digest.slice(0, p.lines ?? 3).map((d, i) => {
            const a = at + st * (i + 1), tick = a + Math.round(fps * 0.6);
            return (
              <FlapIn key={d.n} at={a}>
                <div style={{ display: "flex", alignItems: "center", gap: 20, background: P.panel, border: `1px solid ${P.line}`, borderRadius: 14,
                  padding: "18px 26px", fontFamily: T.monoFont, fontSize: 30, color: P.ink }}>
                  <span style={{ width: 44, height: 44, borderRadius: 8, flex: "none", display: "grid", placeItems: "center", fontSize: 30, fontWeight: 700,
                    background: f >= tick ? (d.ok ? P.okBg : P.bugBg) : P.errBg, color: d.ok ? P.ok : P.bug }}>{f >= tick ? (d.ok ? "✓" : "✕") : ""}</span>
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.line}</span>
                </div>
              </FlapIn>
            );
          })}
          <FlapIn at={at + st * ((p.lines ?? 3) + 1)}>
            <div style={{ fontFamily: T.font, fontSize: 34, color: P.muted, paddingLeft: 6 }}>
              {D.digest.filter((d) => d.ok).length} of {D.digest.length} digest lines match the dashboard's first-fixed release
            </div>
          </FlapIn>
        </>
      )}
      {p.mode === "table" && (
        <>
          {p.columns && <FlapIn at={at}><div style={{ display: "grid", gridTemplateColumns: "1.1fr 1fr 1.3fr", gap: 18, padding: "0 28px",
            fontFamily: T.font, fontWeight: 600, fontSize: 30, color: P.muted }}>{p.columns.map((c) => <span key={c}>{c}</span>)}</div></FlapIn>}
          {(p.rows ?? []).map((r, i) => {
            const [bg, fg] = tone(r.tone);
            const k = p.spot ? ramp(f, p.spot.at * fps, 10) * (1 - ramp(f, p.spot.until * fps, 12)) : 0, on = i === p.spot?.row;
            return (
              <FlapIn key={i} at={at + st * (i + 1)}>
                <div style={{ display: "grid", gridTemplateColumns: "1.1fr 1fr 1.3fr", gap: 18, alignItems: "center", background: P.panel,
                  opacity: on ? 1 : 1 - 0.55 * k, outline: on ? `${5 * k}px solid ${P.accent}` : undefined, border: `1px solid ${P.line}`, borderRadius: 14, padding: "20px 28px", fontFamily: T.monoFont, fontSize: 32, color: P.ink }}>
                  {r.cells.map((c, j) => j === r.cells.length - 1
                    ? <span key={j} style={{ justifySelf: "start", background: bg, color: fg, fontWeight: 700, padding: "6px 16px", borderRadius: 8 }}>{fill(c)}</span>
                    : <span key={j} style={{ fontWeight: j === 0 ? 600 : 400 }}>{fill(c)}</span>)}
                  {r.note && <span style={{ gridColumn: "1 / -1", fontFamily: T.font, fontSize: 27, color: P.bug }}>{fill(r.note)}</span>}
                </div>
              </FlapIn>
            );
          })}
        </>
      )}
    </AbsoluteFill>
  );
};
