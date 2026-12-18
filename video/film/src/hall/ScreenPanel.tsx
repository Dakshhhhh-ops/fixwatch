import React from "react";
import { Freeze, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { P, T } from "../theme";
import { D } from "../data";

export const CHROME = 56;
export const SCREEN_PX = { w: 1920, h: 1080 + CHROME };

/** A real capture playing on a hall screen: browser chrome + the recording at 1920×1080 (panel px = capture px, so
 *  the capture's event boxes frame the camera directly). The capture's clock runs from `start` (hall frame) at
 *  `rate`, from `trimBefore` s into the file, and holds its first / last frame outside [start, start+dur]. */
export const ScreenPanel: React.FC<{ shot: string; url?: string; start: number; dur: number; trimBefore?: number; rate?: number; glow?: number }> = ({
  shot, url, start, dur, trimBefore = 0, rate = 1, glow = 1 }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cap = D.captures[shot];
  const local = Math.min(Math.max(0, f - start), Math.max(0, dur - 1));
  return (
    <div style={{ width: SCREEN_PX.w, height: SCREEN_PX.h, background: "#0e0f11", borderRadius: 22, overflow: "hidden",
      boxShadow: `0 0 ${140 * glow}px rgba(235,240,255,${0.55 * glow}), 0 0 0 10px #16181b, 0 0 0 12px #2a2d31` }}>
      <div style={{ height: CHROME, display: "flex", alignItems: "center", gap: 12, padding: "0 22px", background: "#ececea", borderBottom: "1px solid #d6d6d0" }}>
        {["#ff5f57", "#febc2e", "#28c840"].map((c) => <div key={c} style={{ width: 15, height: 15, borderRadius: 8, background: c }} />)}
        {url && <div style={{ marginLeft: 26, fontFamily: T.monoFont, fontSize: 24, color: P.muted, background: "#fff", padding: "6px 18px", borderRadius: 9 }}>{url}</div>}
      </div>
      {cap ? (
        <Freeze frame={local}>
          <OffthreadVideo src={staticFile(cap.src)} muted trimBefore={Math.round(trimBefore * fps)} playbackRate={rate}
            style={{ width: 1920, height: 1080, display: "block" }} />
        </Freeze>
      ) : <div style={{ width: 1920, height: 1080, background: P.errBg }} />}
    </div>
  );
};
