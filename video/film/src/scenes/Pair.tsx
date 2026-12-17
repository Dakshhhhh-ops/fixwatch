import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { P, T } from "../theme";
import { fill } from "../data";
import { ramp } from "../lib/anim";
import type { PairSide } from "../filmData";
import { Screen } from "./Screen";

/** Two real pages side by side (S12: PR #210 next to the maintainer's #1217 reply). Each side is a full Screen
 *  (zoomed on its own capture events) rendered at 1920×1080 and scaled into a clipped half-frame card, with its label
 *  underneath. Labels are templates, so run ids come from the repo. */
export const Pair: React.FC<{ left: PairSide; right: PairSide; dur: number }> = ({ left, right, dur }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const k = 0.47, cw = W * k, ch = H * k, gap = W - 2 * cw - 2 * 40;
  const side = (s: PairSide, i: number) => {
    const a = ramp(f, i * 6, 12);
    const x = 40 + i * (cw + gap);
    return (
      <div key={i} style={{ position: "absolute", left: x, top: 190, width: cw, opacity: a, translate: `0 ${(1 - a) * 12}px` }}>
        <div style={{ position: "relative", width: cw, height: ch, overflow: "hidden", borderRadius: 16, background: P.panel,
          boxShadow: "0 30px 80px rgba(28,30,33,.22)", border: `1px solid ${P.line}` }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, scale: `${k}`, transformOrigin: "0 0" }}>
            <Screen shot={s.shot} trimBefore={s.trimBefore} zooms={s.zooms} zoomMin={1.8} chrome={false} dur={dur} />
          </div>
        </div>
        <div style={{ marginTop: 26, textAlign: "center", fontFamily: T.monoFont, fontWeight: 600, fontSize: 34, color: P.ink }}>{fill(s.label)}</div>
      </div>
    );
  };
  return <AbsoluteFill>{side(left, 0)}{side(right, 1)}</AbsoluteFill>;
};
