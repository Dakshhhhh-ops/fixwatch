import React from "react";
import { useCurrentFrame } from "remotion";
import { T } from "../theme";
import { ramp } from "../lib/anim";

/** The closing board: the name lands on big flaps, one letter at a time, over the one-line claim and where to try it.
 *  The links stand from the first frame, so they can be read for the whole scene. */
const ROWS = ["CODE", "LIVE", "ENTRY"];
export const EndCard: React.FC<{ name: string; tagline: string; links: string[]; logo?: string; dur: number }> = ({ name, tagline, links }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ width: 1920, height: 920, boxSizing: "border-box", padding: "58px 70px", background: "#14171d", border: "16px solid #2b3340", borderRadius: 22,
      boxShadow: "0 40px 120px rgba(0,0,0,.55)", display: "flex", flexDirection: "column", justifyContent: "space-between", color: "#f5f1e6" }}>
      <div style={{ display: "flex", gap: 14 }}>
        {name.toUpperCase().split("").map((c, i) => {
          const p = ramp(f, 8 + i * 4, 9);
          return (
            <div key={i} style={{ position: "relative", flex: 1, height: 290, borderRadius: 12, background: "linear-gradient(#2a2f38, #1b1f26)", overflow: "hidden", display: "grid", placeItems: "center" }}>
              <span style={{ fontFamily: T.monoFont, fontWeight: 700, fontSize: 230, lineHeight: 1, transform: `scaleY(${p})`, opacity: p > 0 ? 1 : 0 }}>{c}</span>
              <div style={{ position: "absolute", left: 0, right: 0, top: "50%", height: 5, background: "#0d0f13" }} />
            </div>
          );
        })}
      </div>
      <div style={{ fontFamily: T.font, fontWeight: 500, fontSize: 56, letterSpacing: -0.5 }}>{tagline}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {links.map((l, i) => (
          <div key={l} style={{ display: "flex", alignItems: "center", height: 92, background: "#1f242c", borderRadius: 10, padding: "0 30px", fontFamily: T.monoFont, fontWeight: 600, fontSize: 50 }}>
            <span style={{ width: 250, color: "#f2c66d" }}>{ROWS[i]}</span><span>{l}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
