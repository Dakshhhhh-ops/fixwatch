import React, { createContext, useContext } from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import * as THREE from "three";
import type { Panel, V3 } from "./cam";

/** HTML placed in the hall with the same camera as the WebGL canvas (the CSS3DRenderer recipe from three.js, by hand,
 *  so it renders frame by frame in Remotion). 1 world metre = K css px inside the stage, so Chrome keeps precision. */
const K = 100;
type Ctx = { cam: THREE.PerspectiveCamera; fovPx: number; focus: number; dark: number };
const C = createContext<Ctx | null>(null);
const eps = (v: number) => (Math.abs(v) < 1e-10 ? 0 : v);

export const CssStage: React.FC<{ cam: THREE.PerspectiveCamera; focus: number; dark?: number; children: React.ReactNode }> = ({ cam, focus, dark = 0, children }) => {
  const { width: W, height: H } = useVideoConfig();
  const fovPx = cam.projectionMatrix.elements[5] * (H / 2);
  const e = cam.matrixWorldInverse.elements;
  const m = `matrix3d(${eps(e[0])},${eps(-e[1])},${eps(e[2])},${eps(e[3])},${eps(e[4])},${eps(-e[5])},${eps(e[6])},${eps(e[7])},${eps(e[8])},${eps(-e[9])},${eps(e[10])},${eps(e[11])},${eps(e[12] * K)},${eps(-e[13] * K)},${eps(e[14] * K)},${eps(e[15])})`;
  return (
    <AbsoluteFill style={{ overflow: "hidden", perspective: `${fovPx}px` }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformStyle: "preserve-3d",
        transform: `translateZ(${fovPx}px) ${m} translate(${W / 2}px, ${H / 2}px)` }}>
        <C.Provider value={{ cam, fovPx, focus, dark }}>{children}</C.Provider>
      </div>
    </AbsoluteFill>
  );
};

const tmp = new THREE.Vector3();
/** One HTML panel in the hall. `lit` 0..1: how much hall light it needs (screens glow by themselves: lit=0).
 *  Depth of field: blurred by its distance from the focus plane. Culled when behind the camera or off frame. */
export const CssPanel: React.FC<{ pn: Panel; children: React.ReactNode; lit?: number; opacity?: number; dof?: boolean; style?: React.CSSProperties;
  mirrorY?: number }> = ({ pn, children, lit = 0, opacity = 1, dof = true, style, mirrorY }) => {
  const c = useContext(C)!;
  if (opacity <= 0.002) return null;
  const s = pn.w / pn.pw;
  // cull: centre in view space
  tmp.set(...pn.p).applyMatrix4(c.cam.matrixWorldInverse);
  const d = -tmp.z;
  const rad = (pn.w * 0.75 + pn.ph * s * 0.75);
  if (d < 0.15 - rad * 0.2 || d > 220) return null;
  const halfH = Math.tan(THREE.MathUtils.degToRad(c.cam.fov / 2)) * Math.max(d, 0.1);
  const halfW = halfH * c.cam.aspect;
  if (Math.abs(tmp.x) > halfW + rad || Math.abs(tmp.y) > halfH + rad) return null;
  if (d < 0.6) return null; // never let a panel cross the camera plane (CSS has no near clip)
  const mtx = new THREE.Matrix4().compose(
    new THREE.Vector3(pn.p[0] * K, (mirrorY !== undefined ? 2 * mirrorY - pn.p[1] : pn.p[1]) * K, pn.p[2] * K),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(pn.rx ?? 0, pn.ry, 0, "YXZ")),
    new THREE.Vector3(s * K, (mirrorY !== undefined ? -1 : 1) * s * K, s * K));
  const e = mtx.elements;
  const m = `matrix3d(${eps(e[0])},${eps(e[1])},${eps(e[2])},${eps(e[3])},${eps(-e[4])},${eps(-e[5])},${eps(-e[6])},${eps(-e[7])},${eps(e[8])},${eps(e[9])},${eps(e[10])},${eps(e[11])},${eps(e[12])},${eps(e[13])},${eps(e[14])},${eps(e[15])})`;
  const proj = (c.fovPx * s) / d; // screen px per panel px
  const blurScreen = dof ? Math.min(7, Math.abs(1 / d - 1 / Math.max(0.5, c.focus)) * 16) : 0;
  const blur = blurScreen > 0.35 ? blurScreen / proj : 0;
  const light = 1 - c.dark * lit * 0.85;
  const haze = Math.min(0.45, Math.max(0, (d - 14) / 120));
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: pn.pw, height: pn.ph, transform: `translate(-50%, -50%) ${m}`,
      opacity, filter: [blur ? `blur(${blur.toFixed(2)}px)` : "", light < 0.999 ? `brightness(${light.toFixed(3)})` : ""].join(" ") || undefined,
      backfaceVisibility: "hidden", ...style }}>
      {children}
      {haze > 0.01 && <div style={{ position: "absolute", inset: 0, background: "#2c3850", opacity: haze, pointerEvents: "none" }} />}
    </div>
  );
};

export const useStage = () => useContext(C)!;
export type { V3 };
