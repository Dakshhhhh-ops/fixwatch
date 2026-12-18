import React, { useMemo } from "react";
import * as THREE from "three";
import { rand } from "../../lib/anim";
import { Glow } from "./Line";

/** The rest of the hall around the hero board, kept dim and low-contrast so the board stays the subject:
 *  a back wall of tall lit windows with light shafts, cast-iron columns, an older board on the left wall,
 *  lit arches, and a glass roof. Board ≈ x -13..15, y -26..26 at z 0; floor y ≈ -29.6; side wall + arch at x 27. */
const FLOOR = -29.6, ROOF = 58, XL = -44, ZB = -44, XR = 27;
const wallMat = new THREE.MeshStandardMaterial({ color: "#1a1d22", roughness: 0.9, metalness: 0.05 });
const iron = new THREE.MeshStandardMaterial({ color: "#20242b", roughness: 0.35, metalness: 0.8 });

const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
// window glazing: a cool glow with iron glazing bars, brighter at the top
const windowTex = canvasTex(128, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#8fa6cc"); gr.addColorStop(1, "#3c4d6b");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 512);
  g.fillStyle = "#11141a";
  for (let x = 0; x <= 128; x += 32) g.fillRect(x - 2, 0, 4, 512);
  for (let y = 0; y <= 512; y += 40) g.fillRect(0, y - 2, 128, 4);
});
// an older departures board: rows of dim amber text-like dashes (no legible words: it is background)
const oldBoardTex = canvasTex(512, 384, (g) => {
  g.fillStyle = "#0c0d10"; g.fillRect(0, 0, 512, 384);
  for (let r = 0; r < 16; r++) for (let c = 0; c < 9; c++) {
    if (rand(r * 31 + c * 7) < 0.18) continue;
    g.fillStyle = rand(r * 13 + c) < 0.8 ? "#a5803f" : "#6f88b0";
    g.fillRect(14 + c * 55, 14 + r * 23, 18 + rand(r + c * 3) * 30, 9);
  }
});
const roofTex = canvasTex(256, 256, (g) => {
  g.fillStyle = "#2b3a55"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#0e1116";
  for (let x = 0; x <= 256; x += 32) g.fillRect(x - 3, 0, 6, 256);
  for (let y = 0; y <= 256; y += 64) g.fillRect(0, y - 4, 256, 8);
});
roofTex.wrapS = roofTex.wrapT = THREE.RepeatWrapping; roofTex.repeat.set(8, 8);
export const Hall: React.FC = () => {
  const winXs = [-34, -20, -6, 8, 20];
  const H = ROOF - FLOOR;
  return (
    <group>
      {/* back wall with five tall windows */}
      <mesh position={[(XL + XR) / 2, (FLOOR + ROOF) / 2, ZB]} material={wallMat}><boxGeometry args={[XR - XL, H, 1]} /></mesh>
      {winXs.map((x) => (
        <group key={x} position={[x, 14, ZB + 0.6]}>
          <mesh><planeGeometry args={[9, 44]} /><meshBasicMaterial map={windowTex} color="#7f8fa8" toneMapped={false} /></mesh>
          <mesh position={[0, 22, 0]}><circleGeometry args={[4.5, 32, 0, Math.PI]} /><meshBasicMaterial map={windowTex} color="#7f8fa8" toneMapped={false} /></mesh>
        </group>
      ))}
      {/* left wall: lit arches, and an older board hung on it */}
      <mesh position={[XL, (FLOOR + ROOF) / 2, (ZB + 40) / 2]} material={wallMat}><boxGeometry args={[1, H, 40 - ZB]} /></mesh>
      {[-30, -8, 14, 32].map((z) => (
        <group key={z} position={[XL + 0.6, FLOOR + 14, z]} rotation={[0, Math.PI / 2, 0]}>
          <mesh><planeGeometry args={[9, 22]} /><meshBasicMaterial color="#3a3128" toneMapped={false} /></mesh>
          <mesh position={[0, 11, 0]}><circleGeometry args={[4.5, 32, 0, Math.PI]} /><meshBasicMaterial color="#3a3128" toneMapped={false} /></mesh>
          <Glow p={[0, 4, 1]} s={14} color="#ffcf96" o={0.12} />
        </group>
      ))}
      {/* a gallery of small lit windows along the left wall, between the arches and the old board */}
      {Array.from({ length: 9 }, (_, i) => (
        <group key={i} position={[XL + 0.55, 12 + (i % 2) * 0.6, -36 + i * 9]} rotation={[0, Math.PI / 2, 0]}>
          <mesh><planeGeometry args={[4, 8]} /><meshBasicMaterial map={windowTex} color={i % 3 ? "#6e5c44" : "#4f5d78"} toneMapped={false} /></mesh>
          <mesh position={[0, 4, 0]}><circleGeometry args={[2, 20, 0, Math.PI]} /><meshBasicMaterial map={windowTex} color={i % 3 ? "#6e5c44" : "#4f5d78"} toneMapped={false} /></mesh>
        </group>
      ))}
      <group position={[XL + 0.7, -2, -22]} rotation={[0, Math.PI / 2, 0]}>
        <mesh material={iron}><boxGeometry args={[18, 9, 0.6]} /></mesh>
        <mesh position={[0, 0, 0.32]}><planeGeometry args={[17, 8]} /><meshBasicMaterial map={oldBoardTex} color="#8a8a8a" toneMapped={false} /></mesh>
      </group>
      <group position={[XL + 0.7, 30, 2]} rotation={[0, Math.PI / 2, 0]}>
        <mesh material={iron}><boxGeometry args={[25, 19, 0.6]} /></mesh>
        <mesh position={[0, 0, 0.32]}><planeGeometry args={[23.5, 17.5]} /><meshBasicMaterial map={oldBoardTex} color="#b0b0b0" toneMapped={false} /></mesh>
      </group>
      {/* cast-iron columns holding the roof */}
      {[...[-34, -20, -6, 8, 22].map((z) => [-32, z]), ...[-34, -20, 30].map((z) => [22, z])].map(([x, z]) => (
        <group key={`${x},${z}`} position={[x, 0, z]}>
          <mesh position={[0, (FLOOR + ROOF) / 2, 0]} material={iron}><cylinderGeometry args={[0.7, 0.9, H, 20]} /></mesh>
          <mesh position={[0, FLOOR + 1, 0]} material={iron}><boxGeometry args={[2.4, 2, 2.4]} /></mesh>
          <mesh position={[0, ROOF - 3, 0]} material={iron}><cylinderGeometry args={[2.2, 0.7, 4, 20]} /></mesh>
        </group>
      ))}
      {/* the glass roof */}
      <mesh position={[(XL + XR) / 2, ROOF, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[XR - XL, 90]} /><meshBasicMaterial map={roofTex} color="#8090a8" side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      {/* hanging lamps over the concourse floor */}
      {Array.from({ length: 12 }, (_, i) => {
        const x = -38 + (i % 4) * 18 + rand(i) * 4, z = -36 + Math.floor(i / 4) * 30 + rand(i * 3) * 6, y = FLOOR + 22 + rand(i * 5) * 6;
        return (
          <group key={i} position={[x, y, z]}>
            <mesh position={[0, (ROOF - y) / 2, 0]}><boxGeometry args={[0.04, ROOF - y, 0.04]} /><meshBasicMaterial color="#2a2e36" /></mesh>
            <mesh><sphereGeometry args={[0.35, 12, 8]} /><meshBasicMaterial color="#ffd9a8" toneMapped={false} /></mesh>
            <Glow p={[0, 0, 0]} s={5} color="#ffcf96" o={0.35} />
          </group>
        );
      })}
    </group>
  );
};
