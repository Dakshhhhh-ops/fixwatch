import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { P } from "../theme";

/** The hall's plaster wall as a flat ground: off-white, a faint grid of flap tiles (each with its hairline split)
 *  drifting slowly, a soft light pool, fine grain. Never busy behind text. */
export const Backdrop: React.FC<{ dim?: number }> = ({ dim = 0 }) => {
  const f = useCurrentFrame();
  const x = 40 + Math.sin(f / 260) * 14, y = 35 + Math.cos(f / 300) * 10;
  return (
    <AbsoluteFill style={{ backgroundColor: P.bg }}>
      <AbsoluteFill style={{ background: `radial-gradient(60% 60% at ${x}% ${y}%, #ffffff, transparent 70%)` }} />
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${P.ink}0d 2px, transparent 2px), linear-gradient(90deg, ${P.ink}0d 2px, transparent 2px),
                            linear-gradient(${P.ink}08 1px, transparent 1px)`,
          backgroundSize: "96px 64px, 96px 64px, 96px 32px",
          backgroundPosition: `${(f * 0.25) % 96}px 0, ${(f * 0.25) % 96}px 0, ${(f * 0.25) % 96}px 0`,
          maskImage: "radial-gradient(75% 75% at 50% 50%, black, transparent)",
        }}
      />
      <AbsoluteFill style={{ opacity: 0.05, mixBlendMode: "multiply" }}>
        <svg width="100%" height="100%">
          <filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={f % 12} /></filter>
          <rect width="100%" height="100%" filter="url(#g)" />
        </svg>
      </AbsoluteFill>
      {dim > 0 && <AbsoluteFill style={{ backgroundColor: `rgba(28,30,33,${dim * 0.25})` }} />}
    </AbsoluteFill>
  );
};
