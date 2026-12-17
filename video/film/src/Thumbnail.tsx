import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { film } from "./filmData";
import { T } from "./theme";

/** YouTube/Devpost thumbnail: product name + the proof number, ≤ 5 words, readable at 320px wide.
 *  Optional film.thumbBg: a frame from the demo's best moment (public/thumb-bg.jpg). */
export const Thumbnail: React.FC = () => {
  const end = film.scenes.find((s) => s.type === "endcard") as any;
  const proof = film.scenes.find((s) => s.type === "proof") as any;
  const ours = proof?.rows?.find((r: any) => r.ours);
  return (
    <AbsoluteFill style={{ background: `radial-gradient(120% 90% at 0% 100%, ${T.accent}1f, ${T.bg} 60%)`, padding: 64, justifyContent: "flex-end" }}>
      {film.thumbBg && <Img src={staticFile(film.thumbBg)} style={{ position: "absolute", right: -40, top: 40, width: 760,
        borderRadius: 24, boxShadow: "0 30px 80px rgba(0,0,0,.25)", border: `2px solid ${T.fg}22`, rotate: "-4deg" }} />}
      <div style={{ fontFamily: T.font, fontWeight: 800, fontSize: 120, color: T.fg, letterSpacing: -4, lineHeight: 1 }}>{end?.name ?? film.title}</div>
      {ours ? <div style={{ fontFamily: T.font, fontWeight: 800, fontSize: 84, color: T.accent, marginTop: 12 }}>
        {ours.value}{proof.unit ?? ""} {proof.metric}</div>
        : film.thumbLine && <div style={{ fontFamily: T.font, fontWeight: 800, fontSize: 76, color: T.accent, marginTop: 12, maxWidth: 620, lineHeight: 1.05 }}>{film.thumbLine}</div>}
    </AbsoluteFill>
  );
};
