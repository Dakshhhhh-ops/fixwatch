import React from "react";
import { AbsoluteFill, useCurrentFrame, useRemotionEnvironment, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFontsReady } from "../world/flap";
import { World } from "./hook/World";
import { HANDOFF } from "./hook/handoff";

/** S00, the cold open: ONE continuous camera take, no cuts, and only the problem.
 *  Macro on #384's status unit (a real hinged split-flap: fixed halves + a leaf that falls 0→180°) → over
 *  "Sixty-eight OpenMinion issues are labelled awaiting release" the camera pulls back up a station hall whose board
 *  holds 68 rows (issue number, its real title, AWAITING RELEASE) clattering to rest → over
 *  "Which of those fixes are already in the package you installed?" it moves in past LATEST RELEASE 0.1.27 and onto
 *  #384, whose leaf lets go on "installed?", catches half-way and hangs, unresolved (the film's close lands it) →
 *  a quiet hold → a calm move out through the hall's side arch to a platform edge: one track into the haze, and far
 *  down the line the headlamp of a train that is coming. The last frame is HANDOFF.camera (src/scenes/hook/handoff.ts).
 *  Flip times: src/scenes/hook/plan.json (scripts/hook_plan.py); audio/hook_sfx.py builds the sound from it. */
export type HookProps = { dur: number; blurSamples?: number };

const Scene: React.FC<{ samples: number }> = ({ samples }) => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  return (
    <ThreeCanvas width={width} height={height} flat shadows gl={{ antialias: false, powerPreference: "high-performance" }}
      camera={{ fov: 30, near: 0.05, far: HANDOFF.camera.far, position: [0, 0, 10] }}>
      <World t={f / fps} samples={samples} fps={fps} />
    </ThreeCanvas>
  );
};

export const Hook: React.FC<HookProps> = ({ blurSamples = 5 }) => {
  const ready = useFontsReady();
  const { isRendering } = useRemotionEnvironment();
  return (
    <AbsoluteFill style={{ backgroundColor: HANDOFF.fog.color }}>
      {ready && <Scene samples={isRendering ? blurSamples : 1} />}
    </AbsoluteFill>
  );
};
