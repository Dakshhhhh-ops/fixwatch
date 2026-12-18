import React from "react";
import { EffectComposer, Bloom, BrightnessContrast, DepthOfField, HueSaturation, Vignette, Noise } from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";

/** Lens: depth of field on the camera's target, a soft bloom on lit faces, vignette and fine grain.
 *  The CSS screens get the matching blur from css3d.tsx, so focus is one plane across both layers. */
export const Post: React.FC<{ focus: number; dark: number }> = ({ focus, dark }) => (
  <EffectComposer multisampling={4}>
    {/* live props: the world* ones rebuild the effect every frame, which filled the GPU (11 GB in 250 frames) */}
    <DepthOfField focusDistance={focus} focusRange={Math.max(2, focus * 0.9)} bokehScale={2.2} />
    <Bloom intensity={0.35 + dark * 0.5} luminanceThreshold={0.82} luminanceSmoothing={0.2} mipmapBlur />
    <Vignette eskil={false} offset={0.28} darkness={0.42 + dark * 0.3} />
    <HueSaturation saturation={0.14} />
    <BrightnessContrast brightness={-0.01} contrast={0.1} />
    {/* additive, not soft light: soft light goes negative on highlights above 1 and left a blue blot under the lamps */}
    <Noise premultiply blendFunction={BlendFunction.ADD} opacity={0.07} />
  </EffectComposer>
);
