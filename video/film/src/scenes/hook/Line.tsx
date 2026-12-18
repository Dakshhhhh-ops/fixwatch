import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { HANDOFF, headlampZ } from "./handoff";
import { glowTex } from "./glow";

/** Outside the hall: the side wall with its arch, a platform, one track into the haze, catenary, signals, the far
 *  platforms' lights, and a train that is only a headlamp far down the line. Positions come from HANDOFF. */
const { wall: W, platform: PF, track: TR, lamps: LP, headlamp: HL } = HANDOFF;
const BED = TR.railTopY - 0.45; // trackbed surface
const concrete = new THREE.MeshStandardMaterial({ color: "#1c1f24", roughness: 0.92, metalness: 0.05 });
const stone = new THREE.MeshStandardMaterial({ color: "#45413c", roughness: 0.9 }); // the hall's wall: warm enough to never read as a black edge
const deck = new THREE.MeshStandardMaterial({ color: "#23262b", roughness: 0.5, metalness: 0.1 });
const edgeMat = new THREE.MeshStandardMaterial({ color: "#8a8270", roughness: 0.6 });
const steel = new THREE.MeshStandardMaterial({ color: "#8a9099", roughness: 0.18, metalness: 1 });
const sleeperMat = new THREE.MeshStandardMaterial({ color: "#16171a", roughness: 0.95 });
const bedMat = new THREE.MeshStandardMaterial({ color: "#121316", roughness: 1 });
const postMat = new THREE.MeshStandardMaterial({ color: "#262a31", roughness: 0.4, metalness: 0.7 });
const bulbMat = new THREE.MeshStandardMaterial({ color: "#000000", emissive: LP.color, emissiveIntensity: 3 });
const wireMat = new THREE.MeshBasicMaterial({ color: "#3a404a" });
const lit = (c: string, k = 3) => new THREE.MeshStandardMaterial({ color: "#000000", emissive: c, emissiveIntensity: k });
const CANOPY = PF.topY + 7.7;
const texOf = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const hallWindowTex = texOf(64, 256, (g) => {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 64, 256); g.fillStyle = "#15181d";
  for (let x = 0; x <= 64; x += 21) g.fillRect(x - 2, 0, 4, 256);
  for (let y = 0; y <= 256; y += 32) g.fillRect(0, y - 2, 64, 4);
});
// the sky low over the line: the town's sodium glow under the haze, darker upward (fog-free; it IS the haze)
const horizonTex = texOf(4, 256, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "#141a24"); gr.addColorStop(0.45, "#232a37"); gr.addColorStop(0.66, "#3a3a3e"); gr.addColorStop(1, "#1e2430");
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
});
const sigRed = lit("#ff3b2f", 4), sigGreen = lit("#5dff9a", 3), farWarm = lit("#ffcf96", 2.2), farCool = lit("#b9cdf0", 1.6);

export const Glow: React.FC<{ p: [number, number, number]; s: number; color: string; o: number; fog?: boolean; glare?: boolean }> = ({ p, s, color, o, fog = true, glare }) => (
  <sprite position={p} scale={[s, s, 1]}>
    <spriteMaterial map={glowTex} color={color} transparent opacity={o} depthWrite={false} depthTest={!glare} blending={THREE.AdditiveBlending} fog={fog} toneMapped={false} />
  </sprite>
);

/** the hall's side wall at x = W.x, with an arched opening (extruded shape; local x = -world z, local z = world x) */
const wallGeo = (() => {
  const yLo = -32, yHi = 56, z0 = -42, z1 = 40;
  const s = new THREE.Shape([new THREE.Vector2(-z1, yLo), new THREE.Vector2(-z0, yLo), new THREE.Vector2(-z0, yHi), new THREE.Vector2(-z1, yHi)]);
  const r = (W.arch.zTo - W.arch.zFrom) / 2, cu = -(W.arch.zFrom + r), spring = W.arch.yTop - r;
  const hole = new THREE.Path();
  hole.moveTo(cu - r, W.arch.yFrom); hole.lineTo(cu + r, W.arch.yFrom); hole.lineTo(cu + r, spring);
  hole.absarc(cu, spring, r, 0, Math.PI, false); hole.lineTo(cu - r, W.arch.yFrom);
  s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth: W.thickness, bevelEnabled: false, curveSegments: 24 });
  g.rotateY(Math.PI / 2);
  return g;
})();

const Instances: React.FC<{ geo: THREE.BufferGeometry; mat: THREE.Material; at: [number, number, number][] }> = ({ geo, mat, at }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    at.forEach((p, i) => { o.position.set(...p); o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix); });
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [at]);
  return <instancedMesh ref={ref} args={[geo, mat, at.length]} receiveShadow frustumCulled={false} />;
};

export const Line: React.FC<{ t: number }> = ({ t }) => {
  const len = TR.zFrom - TR.zTo, zc = (TR.zFrom + TR.zTo) / 2;
  const deckW = PF.edgeX - PF.xFrom;
  const S = useMemo(() => {
    const zs = (from: number, to: number, step: number) => { const a: number[] = []; for (let z = from; z >= to; z -= step) a.push(z); return a; };
    const sleepers = zs(TR.zFrom, TR.zTo, 0.7).map((z) => [TR.centreX, BED + 0.08, z] as [number, number, number]);
    const masts = zs(26, -420, 24); // catenary masts beyond the track
    const lamps = zs(LP.zFrom, LP.zTo, LP.step);
    // a second, far platform across the line (x ≈ 46..54) with its own lamps; further tracks between
    const far = zs(30, -380, 10);
    return { sleepers, masts, lamps, far };
  }, []);
  const hz = headlampZ(t);
  const on = Math.min(1, Math.max(0, (t - 10.3) / 1.2));
  const glare = Math.min(1, Math.max(0, (t - 11.6) / 0.3)); // it ignores depth, so only once the lamp is in clear view through the arch
  const mx = TR.centreX + 3.4, wireY = TR.railTopY + 5.6;
  return (
    <group>
      <mesh geometry={wallGeo} material={stone} position={[W.x - W.thickness / 2, 0, 0]} receiveShadow />
      {/* a ledge inside the arch, and one bulb over it so the opening reads from across the hall */}
      <mesh position={[W.x - 2.6, PF.topY - 0.3, (W.arch.zFrom + W.arch.zTo) / 2]} material={deck} receiveShadow>
        <boxGeometry args={[4.4, 0.6, W.arch.zTo - W.arch.zFrom + 1]} />
      </mesh>
      <pointLight position={[W.x - 1.4, W.arch.yTop + 0.9, (W.arch.zFrom + W.arch.zTo) / 2]} intensity={60} color="#ffd9a8" distance={0} decay={2} />
      <mesh position={[W.x - 0.75, W.arch.yTop + 0.9, (W.arch.zFrom + W.arch.zTo) / 2]} material={bulbMat}><sphereGeometry args={[0.12, 12, 8]} /></mesh>
      <Glow p={[W.x - 0.9, W.arch.yTop + 0.9, (W.arch.zFrom + W.arch.zTo) / 2]} s={2.2} color="#ffd9a8" o={0.6} />

      {/* a wall lantern on the arch's near jamb: the stone the camera brushes past is lit, not a black edge */}
      <group position={[W.x - 0.2, PF.topY + 3.1, W.arch.zFrom + 0.45]}>
        <mesh material={bulbMat}><sphereGeometry args={[0.16, 16, 12]} /></mesh>
        <mesh position={[0, 0.3, -0.1]} material={postMat}><boxGeometry args={[0.36, 0.08, 0.5]} /></mesh>
        <Glow p={[0, 0, 0.1]} s={2.4} color="#ffd9a8" o={0.6} />
        <pointLight position={[0, 0, 0.5]} intensity={9} color="#ffd0a0" distance={0} decay={2} />
      </group>
      {/* the hall's windows, seen from both sides of the wall: tall clerestories, and lit doorways at platform level */}
      {[-36, -24, -12, -3, 4, 28, 37].map((z) => (
        <group key={z}>
          {[W.x - W.thickness / 2 - 0.02, W.x + W.thickness / 2 + 0.02].map((x, k) => (
            <group key={k} position={[x, 0, z]} rotation={[0, k ? Math.PI / 2 : -Math.PI / 2, 0]}>
              <mesh position={[0, 42, 0]}><planeGeometry args={[6, 16]} /><meshBasicMaterial map={hallWindowTex} color={k ? "#d8b98a" : "#5d6a82"} toneMapped={false} /></mesh>
              <mesh position={[0, 50, 0]}><circleGeometry args={[3, 24, 0, Math.PI]} /><meshBasicMaterial map={hallWindowTex} color={k ? "#d8b98a" : "#5d6a82"} toneMapped={false} /></mesh>
              {/* inside the hall, a lit window at eye height, so the wall never reads as a bare plane on the way to the arch */}
              {!k ? <mesh position={[0, PF.topY + 4.2, 0]}><planeGeometry args={[5, 10]} /><meshBasicMaterial map={hallWindowTex} color="#9a8462" toneMapped={false} /></mesh> : null}
              {!k ? <mesh position={[0, PF.topY + 9.2, 0]}><circleGeometry args={[2.5, 24, 0, Math.PI]} /><meshBasicMaterial map={hallWindowTex} color="#9a8462" toneMapped={false} /></mesh> : null}
              {k && z < 0 ? <mesh position={[0, PF.topY + 3.4, 0]}><planeGeometry args={[4.4, 6.8]} /><meshBasicMaterial color="#6b5638" toneMapped={false} /></mesh> : null}
            </group>
          ))}
          {z < 0 ? <Glow p={[W.x + W.thickness / 2 + 1.2, PF.topY + 3.5, z]} s={7} color="#ffcf96" o={0.18} /> : null}
          <Glow p={[W.x - W.thickness / 2 - 1.5, PF.topY + 5, z]} s={9} color="#ffcf96" o={0.14} />
        </group>
      ))}
      {/* a canopy over our platform, strip lights underneath */}
      <mesh position={[PF.xFrom + 4.3, CANOPY, -30]} material={stone}><boxGeometry args={[8.6, 0.3, 100]} /></mesh>
      {Array.from({ length: 16 }, (_, i) => (
        <mesh key={i} position={[PF.xFrom + 6.2, CANOPY - 0.2, 16 - i * 6.5]} material={bulbMat}><boxGeometry args={[0.12, 0.05, 3.2]} /></mesh>
      ))}
      {[16, 3, -10].map((z) => <pointLight key={z} position={[PF.xFrom + 5, CANOPY - 2.6, z]} intensity={7} color={LP.color} distance={0} decay={2} />)}
      {/* a footbridge across the line, a horizon that glows with the town beyond, and a few far lights */}
      <group position={[0, 0, -72]}>
        <mesh position={[42, 30.5, 0]} material={postMat}><boxGeometry args={[34, 1.4, 3]} /></mesh>
        <mesh position={[42, 32.2, 0]} material={postMat}><boxGeometry args={[34, 0.12, 3]} /></mesh>
        {[27.5, 44, 56.5].map((x) => <mesh key={x} position={[x, (BED + 30) / 2, 0]} material={postMat}><boxGeometry args={[0.6, 30 - BED, 0.6]} /></mesh>)}
        {[31, 36, 41, 46, 51].map((x) => <Glow key={x} p={[x, 29.6, 1.6]} s={1.8} color="#ffd9a8" o={0.5} />)}
      </group>
      <mesh position={[40, 40, -560]}><planeGeometry args={[1400, 120]} /><meshBasicMaterial map={horizonTex} fog={false} toneMapped={false} /></mesh>
      {/* the platform: slab, coping stone along the edge, the drop to the trackbed */}
      <mesh position={[PF.xFrom + deckW / 2, PF.topY - 0.3, zc]} material={deck} receiveShadow>
        <boxGeometry args={[deckW, 0.6, len]} />
      </mesh>
      <mesh position={[PF.edgeX - 0.3, PF.topY + 0.005, zc]} material={edgeMat} receiveShadow>
        <boxGeometry args={[0.6, 0.02, len]} />
      </mesh>
      <mesh position={[PF.edgeX - 0.05, (PF.topY + BED) / 2, zc]} material={concrete}>
        <boxGeometry args={[0.1, PF.topY - BED, len]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[PF.edgeX + 30, BED, zc]} material={bedMat} receiveShadow>
        <planeGeometry args={[60, len]} />
      </mesh>
      <Instances geo={useMemo(() => new THREE.BoxGeometry(2.6, 0.16, 0.26), [])} mat={sleeperMat} at={S.sleepers} />
      {[...TR.railX, TR.railX[0] + 5.2, TR.railX[1] + 5.2].map((x) => (
        <mesh key={x} position={[x, TR.railTopY - 0.09, zc]} material={steel} receiveShadow>
          <boxGeometry args={[0.09, 0.18, len]} />
        </mesh>
      ))}

      {/* catenary: masts, cantilevers, the contact wire and messenger running to the vanishing point */}
      {S.masts.map((z) => (
        <group key={z} position={[mx, 0, z]}>
          <mesh position={[0, (BED + wireY + 1.6) / 2, 0]} material={postMat}><boxGeometry args={[0.22, wireY + 1.6 - BED, 0.22]} /></mesh>
          <mesh position={[-2.2, wireY + 1.2, 0]} material={postMat}><boxGeometry args={[4.4, 0.08, 0.08]} /></mesh>
          <mesh position={[-2.2, wireY + 0.4, 0]} rotation={[0, 0, 0.18]} material={postMat}><boxGeometry args={[4.4, 0.05, 0.05]} /></mesh>
        </group>
      ))}
      {[wireY, wireY + 1.2].map((y) => (
        <mesh key={y} position={[TR.centreX, y, zc]} material={wireMat}><boxGeometry args={[0.03, 0.03, len]} /></mesh>
      ))}

      {/* signals: a red at the platform end, greens further down */}
      {[[-46, sigRed], [-130, sigGreen], [-230, sigGreen]].map(([z, m], i) => (
        <group key={i} position={[TR.centreX + 2.6, 0, z as number]}>
          <mesh position={[0, BED + 2.2, 0]} material={postMat}><boxGeometry args={[0.14, 4.4, 0.14]} /></mesh>
          <mesh position={[0, BED + 4.6, 0]} material={postMat}><boxGeometry args={[0.5, 1.1, 0.3]} /></mesh>
          <mesh position={[0, BED + 4.8, 0.16]} material={m as THREE.Material}><sphereGeometry args={[0.11, 10, 8]} /></mesh>
          <Glow p={[0, BED + 4.8, 0.3]} s={1.4} color={i ? "#5dff9a" : "#ff3b2f"} o={0.7} />
        </group>
      ))}

      {/* platform lamps, receding into the haze; only the near three really light the deck */}
      {S.lamps.map((z, i) => (
        <group key={z} position={[LP.x, 0, z]}>
          <mesh position={[0, (PF.topY + LP.yHead) / 2, 0]} material={postMat}><boxGeometry args={[0.12, LP.yHead - PF.topY, 0.12]} /></mesh>
          <mesh position={[0.35, LP.yHead, 0]} material={postMat}><boxGeometry args={[0.8, 0.08, 0.1]} /></mesh>
          <mesh position={[0.7, LP.yHead - 0.12, 0]} material={bulbMat}><boxGeometry args={[0.26, 0.08, 0.18]} /></mesh>
          <Glow p={[0.7, LP.yHead - 0.2, 0]} s={2.2} color={LP.color} o={0.6} />
          {i < 3 ? <pointLight position={[0.8, LP.yHead - 0.4, 0]} intensity={30} color={LP.color} distance={0} decay={2} /> : null}
        </group>
      ))}
      {/* the far platform across the line: its deck edge and a row of cool lamps; beyond it, the yard's lights */}
      <mesh position={[52, PF.topY - 0.3, zc]} material={deck}><boxGeometry args={[10, 0.6, len]} /></mesh>
      <mesh position={[47.3, PF.topY + 0.005, zc]} material={edgeMat}><boxGeometry args={[0.6, 0.02, len]} /></mesh>
      {S.far.map((z, i) => (
        <group key={z} position={[49.5, 0, z]}>
          <mesh position={[0, (PF.topY + LP.yHead) / 2, 0]} material={postMat}><boxGeometry args={[0.12, LP.yHead - PF.topY, 0.12]} /></mesh>
          <mesh position={[0, LP.yHead, 0]} material={i % 3 ? farCool : farWarm}><boxGeometry args={[0.5, 0.1, 0.2]} /></mesh>
          <Glow p={[0, LP.yHead - 0.1, 0]} s={2.6} color={i % 3 ? "#b9cdf0" : "#ffcf96"} o={0.5} />
        </group>
      ))}
      {/* a canopy over the far platform, and the yard: low building blocks with lit windows far off to the right */}
      <mesh position={[52, LP.yHead + 1.6, zc]} material={postMat}><boxGeometry args={[11, 0.3, len]} /></mesh>
      {Array.from({ length: 16 }, (_, i) => {
        const z = 20 - i * 26, h = 6 + ((i * 7) % 5) * 2.2;
        return (
          <group key={i} position={[66 + ((i * 5) % 3) * 6, PF.topY + h / 2 - 1, z]}>
            <mesh material={concrete}><boxGeometry args={[8, h, 16]} /></mesh>
            {[0.25, -0.15].map((k) => <mesh key={k} position={[-4.05, h * k, 0]} material={i % 2 ? farWarm : farCool}><boxGeometry args={[0.05, 0.5, 12]} /></mesh>)}
          </group>
        );
      })}
      {/* the station's far lights, just haze-glow along the line */}
      {Array.from({ length: 10 }, (_, i) => (
        <Glow key={i} p={[30 + (i % 4) * 9, PF.topY + 4 + (i % 3) * 2.5, -150 - i * 25]} s={9} color={i % 2 ? "#ffcf96" : "#9fb6e8"} o={0.22} />
      ))}

      {/* the train coming up the line: its headlamp leads, the cab just reads behind the glare */}
      <group position={[HL.pos[0], HL.pos[1], hz]}>
        <mesh><sphereGeometry args={[0.32, 16, 12]} /><meshBasicMaterial color={HL.color} fog={false} toneMapped={false} /></mesh>
        <mesh position={[0, 0.5, -5.2]}><meshBasicMaterial color="#262b36" /><boxGeometry args={[2.9, 3.7, 10]} /></mesh>
        <mesh position={[0, 1.15, -0.15]} material={farWarm}><boxGeometry args={[2.1, 0.75, 0.06]} /></mesh>
        {[-0.9, 0.9].map((x) => <Glow key={x} p={[x, -0.9, 0.1]} s={2} color={HL.color} o={0.9 * glare} fog={false} glare />)}
        <Glow p={[0, 0, 0]} s={17} color={HL.color} o={0.9 * glare} fog={false} glare />
        <Glow p={[0, 0, 0.5]} s={44} color="#9fb0d0" o={0.3 * glare} fog={false} glare />
        <pointLight position={[0, 0, 9]} intensity={1500 * (0.3 + 0.7 * on)} color={HL.color} distance={0} decay={2} />
      </group>
    </group>
  );
};
