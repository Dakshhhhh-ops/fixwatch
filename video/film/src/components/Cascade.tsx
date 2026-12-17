import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import type { TransitionPresentation, TransitionPresentationComponentProps } from "@remotion/transitions";
import { P } from "../theme";

/** The signature transition, "the flap cascade": a diagonal wave of flaps crosses the frame top-left → bottom-right.
 *  Each tile folds shut on the outgoing scene (its visible band shrinks to the hairline) and opens on the incoming
 *  one, so the new scene assembles tile by tile. Both scenes are masked per tile (an SVG mask image per frame); the
 *  near-black flap body shows in each tile while it is mid-flip, with the hairline split. Frame-driven. */
type CP = { cols: number; rows: number };
const local = (p: number, c: number, r: number, cols: number, rows: number) => {
  const d = (c / (cols - 1) + r / (rows - 1)) / 2; // 0 top-left → 1 bottom-right
  const k = (p - d * 0.55) / 0.45;
  return Math.max(0, Math.min(1, k));
};
const ease = (x: number) => x * x * (3 - 2 * x);

const Cascade: React.FC<TransitionPresentationComponentProps<CP>> = ({ children, presentationProgress: p, presentationDirection, passedProps }) => {
  const { width: W, height: H } = useVideoConfig();
  const { cols, rows } = passedProps;
  const tw = W / cols, th = H / rows;
  const entering = presentationDirection === "entering";
  const rects: string[] = [];
  const bodies: React.ReactNode[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const k = ease(local(p, c, r, cols, rows));
    // first half: outgoing band closes; second half: incoming band opens (cos of the flap angle)
    const open = entering ? Math.max(0, (k - 0.5) * 2) : Math.max(0, 1 - k * 2);
    const x = c * tw, y = r * th;
    if (open > 0) {
      const h = th * open;
      // top half folds toward the split; the band is anchored on the hairline
      rects.push(`<rect x='${x.toFixed(1)}' y='${(y + th / 2 - h / 2).toFixed(1)}' width='${(tw + 0.6).toFixed(1)}' height='${(h + 0.6).toFixed(1)}' fill='white'/>`);
    }
    if (entering && k > 0 && k < 1) {
      // the flap body fills the tile around whichever band is visible (outgoing before the edge, incoming after)
      const vis = k < 0.5 ? 1 - k * 2 : (k - 0.5) * 2;
      const band = (th - th * vis) / 2;
      const shade = 0.55 + 0.45 * (1 - vis);
      const st = { position: "absolute" as const, left: x, width: tw + 0.5, height: band + 0.5, background: P.ink, opacity: shade };
      bodies.push(<div key={`${r}-${c}a`} style={{ ...st, top: y }} />);
      bodies.push(<div key={`${r}-${c}b`} style={{ ...st, top: y + th - band }} />);
      bodies.push(<div key={`${r}-${c}e`} style={{ position: "absolute", left: x, top: y, width: 3, height: th, background: P.ink }} />);
      bodies.push(<div key={`${r}-${c}h`} style={{ position: "absolute", left: x, top: y + th / 2 - 1.5, width: tw, height: 3, background: "#000", opacity: 0.5 }} />);
    }
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='${H}'>${rects.join("")}</svg>`;
  const mask = `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
  const full = entering ? p >= 0.999 : p <= 0.001;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={full ? undefined : { WebkitMaskImage: mask, maskImage: mask, WebkitMaskSize: "100% 100%", maskSize: "100% 100%" }}>
        {children}
      </AbsoluteFill>
      {entering && !full && <AbsoluteFill>{bodies}</AbsoluteFill>}
    </AbsoluteFill>
  );
};

export const cascade = (cols = 16, rows = 9): TransitionPresentation<CP> => ({ component: Cascade, props: { cols, rows } });
