import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { T } from "../theme";
import { fill } from "../data";
import { ramp, OUT } from "../lib/anim";

/** Kinetic lines for the recap, restyled to the hall: each line drops in as a flap (hinged at its top edge, -90° to flat
 *  with a small settle), words in Inter on the off-white page, emphasis words in the ok green with an underline sweep.
 *  One idea per line, ≤ 10 words. `lineGap` seconds between lines (one line per spoken beat). */
export const Kinetic: React.FC<{ lines: string[]; emphasis?: string[]; kicker?: string; align?: "center" | "left"; lineAt?: number[]; dur: number }> = ({
  lines: raw, emphasis = [], kicker, align = "center", lineAt, dur,
}) => {
  const lines = raw.map((l) => fill(l));
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const stagger = Math.round(fps * 0.075);
  const exit = 1 - ramp(f, dur - Math.round(fps * 0.35), Math.round(fps * 0.35));
  const isEm = (w: string) => emphasis.some((e) => w.replace(/[^\w%$.-]/g, "").toLowerCase() === e.toLowerCase());
  let k = 0;
  const big = lines.join(" ").split(" ").length <= 5;
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: align === "center" ? "center" : "flex-start",
      padding: `0 ${T.safeX * 1.5}px`, opacity: exit }}>
      {kicker && (
        <div style={{ fontFamily: T.monoFont, fontSize: T.label, letterSpacing: 4, textTransform: "uppercase",
          color: T.accent, marginBottom: 28, opacity: ramp(f, 0, 12), translate: `0 ${(1 - ramp(f, 0, 14)) * 12}px` }}>
          {kicker}
        </div>
      )}
      {lines.map((line, li) => {
        const la = Math.round((lineAt?.[li] ?? 0) * fps);
        const ft = ramp(f, la, Math.round(fps * 0.3));
        const settle = f >= la + 9 && f < la + 15 ? Math.sin(((f - la - 9) / 6) * Math.PI) * 5 : 0;
        if (lineAt) k = 0;
        return (
        <div key={li} style={{ perspective: 1600 }}><div style={{ display: "flex", flexWrap: "wrap", justifyContent: align === "center" ? "center" : "flex-start",
          gap: "0 0.28em", fontFamily: T.font, fontWeight: 650, fontSize: big ? T.h1 * 1.25 : lines.length > 2 ? T.h2 : T.h1,
          lineHeight: 1.12, letterSpacing: -2, color: T.fg, textAlign: align, transformOrigin: "50% 0%",
          transform: lineAt ? `rotateX(${(1 - ft) * -90 + settle}deg)` : undefined, opacity: lineAt ? Math.min(1, ft * 2) : 1, marginBottom: lineAt ? 18 : 0 }}>
          {line.split(" ").map((w, wi) => {
            const start = (lineAt ? la : 6) + k++ * stagger;
            const t = ramp(f, start, Math.round(fps * 0.45), OUT);
            const em = isEm(w);
            const u = ramp(f, start + 8, Math.round(fps * 0.4));
            return (
              <span key={wi} style={{ display: "inline-block", overflow: "hidden", paddingBottom: "0.08em" }}>
                <span style={{ display: "inline-block", position: "relative", translate: `0 ${(1 - t) * 105}%`,
                  filter: `blur(${(1 - t) * 6}px)`, color: em ? T.good : T.fg }}>
                  {w}
                  {em && (
                    <span style={{ position: "absolute", left: 0, bottom: "0.02em", height: "0.07em", width: `${u * 100}%`,
                      background: T.good, borderRadius: 4 }} />
                  )}
                </span>
              </span>
            );
          })}
        </div></div>
        );
      })}
    </AbsoluteFill>
  );
};
