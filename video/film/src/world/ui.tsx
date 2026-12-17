import React from "react";
import { useCurrentFrame } from "remotion";
import { P, T } from "../theme";
import { D } from "../data";
import { ramp } from "../lib/anim";

/** Shared HTML pieces in one motion language: every chip enters with a 12 px rise + fade (150/300/600 ms). */

export const Chip: React.FC<{ text: string; x: number; y: number; at: number; until?: number; anchor?: "left" | "center" | "right";
  tone?: "ink" | "bug" | "ok" | "plain" | "accent"; size?: number }> = ({ text, x, y, at, until, anchor = "left", tone = "ink", size = 30 }) => {
  const f = useCurrentFrame();
  const a = ramp(f, at, 9) * (until ? 1 - ramp(f, until, 8) : 1);
  if (a <= 0) return null;
  const c = {
    ink: [P.ink, P.bg], bug: [P.bugBg, P.bug], ok: [P.okBg, P.ok], plain: [P.panel, P.ink], accent: [P.accent, "#ffffff"],
  }[tone];
  return (
    <div style={{ position: "absolute", left: x, top: y, translate: `${anchor === "center" ? "-50%" : anchor === "right" ? "-100%" : "0"} ${(1 - a) * 12}px`,
      opacity: a, background: c[0], color: c[1], fontFamily: T.monoFont, fontWeight: 600, fontSize: size, padding: "10px 20px",
      borderRadius: 10, whiteSpace: "nowrap", boxShadow: "0 12px 34px rgba(28,30,33,.22)" }}>{text}</div>
  );
};

/** The model pill: lit while the model works. Name and GPU from BUILDING_BLOCKS_TESTED.md via data.json. */
export const ModelPill: React.FC<{ at?: number; working?: boolean; x?: number; y?: number }> = ({ at = 0, working = true, x = T.safeX, y = 60 }) => {
  const f = useCurrentFrame();
  const a = ramp(f, at, 9);
  const pulse = working ? 0.55 + 0.45 * Math.abs(Math.sin(f / 9)) : 0.3;
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: a, translate: `0 ${(1 - a) * 12}px`, display: "flex", alignItems: "center",
      gap: 14, background: P.accent, color: "#fff", fontFamily: T.monoFont, fontWeight: 600, fontSize: 30, padding: "12px 24px", borderRadius: 999 }}>
      <span style={{ width: 16, height: 16, borderRadius: 8, background: "#fff", opacity: pulse }} />
      {D.model.name} · local Ollama · {D.model.vram} GPU
    </div>
  );
};

/** A labelled placeholder for a capture that is not there yet (never a mockup). */
export const Placeholder: React.FC<{ label: string; note?: string }> = ({ label, note }) => (
  <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
    gap: 18, background: `repeating-linear-gradient(45deg, ${P.errBg}, ${P.errBg} 22px, ${P.bg} 22px, ${P.bg} 44px)` }}>
    <div style={{ fontFamily: T.monoFont, fontWeight: 700, fontSize: 44, color: P.ink, background: P.panel, padding: "14px 28px", borderRadius: 12 }}>
      PLACEHOLDER · {label}</div>
    {note && <div style={{ fontFamily: T.font, fontSize: 32, color: P.err, background: P.panel, padding: "8px 20px", borderRadius: 10 }}>{note}</div>}
  </div>
);
