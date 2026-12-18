/** Where the S00 cold open leaves the world, so S01 ("The Line") can continue the same shot without a cut.
 *  World units, three.js axes (y up). The hook's last frame (t = 13.0 s, frame 389) is rendered with exactly these.
 *  The hall's board stands behind the camera (at x ≈ -12..16, z ≈ 0); the platform is outside the hall's arch. */
export const HANDOFF = {
  /** final camera: standing at the platform edge, looking down the line into the haze (camera is at rest) */
  camera: { pos: [34.2, 23.0, 14.0] as const, look: [38.65, 21.6, -80] as const, fov: 40, near: 0.05, far: 600 },
  /** one straight track along -z (into the distance), two rails, top of rail at y = 20.45 */
  track: { dir: [0, 0, -1] as const, railX: [37.9, 39.4] as const, railTopY: 20.45, centreX: 38.65, zFrom: 40, zTo: -600 },
  /** platform deck top surface and its edge (the line the camera stands at) */
  platform: { topY: 21.3, edgeX: 36.2, xFrom: 27.0, zFrom: -600, zTo: 40 },
  /** the hall wall the camera passed through (arch opening z 7..19, y 21.3..31.5) */
  wall: { x: 27.0, thickness: 1.2, arch: { zFrom: 7, zTo: 19, yFrom: 21.3, yTop: 31.5 } },
  /** scene background + exponential-squared fog (THREE.FogExp2) */
  fog: { color: "#141a24", density: 0.011 },
  /** the approaching train, light only: the headlamp's centre at frame 389 and its speed toward the camera */
  headlamp: { pos: [38.65, 22.3, -56] as const, speedZ: 12, color: "#fff4dc" },
  /** platform lamps: warm posts every `step` along z, at x */
  lamps: { x: 29.2, yHead: 25.6, step: 12, zFrom: 30, zTo: -300, color: "#ffd9a8" },
} as const;

/** headlamp z at hook time t (s): approaching slowly at speedZ, visible from t ≈ 10.6 s */
export const headlampZ = (t: number) => HANDOFF.headlamp.pos[2] - (13.0 - t) * HANDOFF.headlamp.speedZ;
