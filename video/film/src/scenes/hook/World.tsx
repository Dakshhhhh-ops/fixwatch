import React, { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useDelayRender } from "remotion";
import { useFrame, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { CopyPass, DepthOfFieldEffect, EffectComposer as PPComposer, EffectPass, RenderPass, VignetteEffect } from "postprocessing";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import * as THREE from "three";
import { P, T } from "../../theme";
import { faceTex } from "../../world/flap";
import { rand } from "../../lib/anim";
import { atlasMaterial, geos, getAtlas, LEAF_T, plan, rectOf, TH, unitState } from "./plan";
import { camAt } from "./camera";
import { HANDOFF } from "./handoff";
import { Hall } from "./Hall";
import { Line } from "./Line";

RectAreaLightUniformsLib.init();

const H = plan.head;
const hero = plan.units[plan.hero];
const LEAF_Z = 0.014;
const BOARD = (() => {
  const xL = H.numX - H.NUMW / 2 - 0.45, xR = H.stX + H.STW / 2 + 0.45;
  const yT = H.headY + TH / 2 + 0.45, yB = H.yBot - TH / 2 - 0.45;
  return { xL, xR, yT, yB, W: xR - xL, Hh: yT - yB, cx: (xL + xR) / 2, cy: (yT + yB) / 2 };
})();
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };

// ---------------------------------------------------------------- the units (instanced, one atlas)
const BoardUnits: React.FC<{ t: number }> = ({ t }) => {
  const A = getAtlas();
  const N = plan.units.length;
  const G = useMemo(() => {
    const g = geos();
    for (const k of ["top", "bot", "leafFront", "leafBack"] as const) g[k].setAttribute("aRect", new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4));
    return g;
  }, [N]);
  const M = useMemo(() => ({
    stat: atlasMaterial(new THREE.MeshStandardMaterial({ map: A.tex, roughness: 0.7, metalness: 0.04 }), "stat"),
    // the leaf is lacquered: it throws a specular glint as it falls through the key light
    leaf: atlasMaterial(new THREE.MeshPhysicalMaterial({ map: A.tex, roughness: 0.38, clearcoat: 0.85, clearcoatRoughness: 0.18 }), "leaf"),
    edge: new THREE.MeshStandardMaterial({ color: "#3a3e45", roughness: 0.3, metalness: 0.7 }),
    house: new THREE.MeshStandardMaterial({ color: "#2b2f36", roughness: 0.55, metalness: 0.3 }),
    housing: new THREE.BoxGeometry(1, 1, 1),
  }), [A]);
  const r = { top: useRef<THREE.InstancedMesh>(null), bot: useRef<THREE.InstancedMesh>(null), lf: useRef<THREE.InstancedMesh>(null),
    lb: useRef<THREE.InstancedMesh>(null), edge: useRef<THREE.InstancedMesh>(null), house: useRef<THREE.InstancedMesh>(null) };

  // fixed parts once
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    plan.units.forEach((u, i) => {
      const hide = i === plan.hero;
      o.position.set(u.x, u.y, 0); o.rotation.set(0, 0, 0); o.scale.set(hide ? 0 : u.w, hide ? 0 : TH, 1); o.updateMatrix();
      r.top.current!.setMatrixAt(i, o.matrix); r.bot.current!.setMatrixAt(i, o.matrix);
      o.position.set(u.x, u.y, -0.15); o.scale.set(hide ? 0 : u.w + 0.07, hide ? 0 : TH + 0.1, 0.22); o.updateMatrix();
      r.house.current!.setMatrixAt(i, o.matrix);
    });
    for (const k of ["top", "bot", "house"] as const) r[k].current!.instanceMatrix.needsUpdate = true;
  }, []);

  // every frame: faces + leaf angle per unit
  useLayoutEffect(() => {
    const at = (k: "top" | "bot" | "leafFront" | "leafBack") => (G[k].getAttribute("aRect") as THREE.InstancedBufferAttribute);
    const aT = at("top"), aB = at("bot"), aF = at("leafFront"), aK = at("leafBack");
    const mF = r.lf.current!.instanceMatrix.array as Float32Array, mK = r.lb.current!.instanceMatrix.array as Float32Array;
    const mE = r.edge.current!.instanceMatrix.array as Float32Array;
    const put = (a: THREE.InstancedBufferAttribute, i: number, q: number[]) => a.setXYZW(i, q[0], q[1], q[2], q[3]);
    plan.units.forEach((u, i) => {
      const s = unitState(u, t);
      put(aT, i, rectOf(u, s.top)); put(aB, i, rectOf(u, s.bot)); put(aF, i, rectOf(u, s.lf)); put(aK, i, rectOf(u, s.lb));
      // M = T(x, y, z) · Rx(θ) · S(w, h, 1), written straight into the column-major instance matrix
      const c = Math.cos(s.th), sn = Math.sin(s.th), w = i === plan.hero ? 0 : u.w, h = i === plan.hero ? 0 : TH;
      const e = [w, 0, 0, 0, 0, h * c, h * sn, 0, 0, -sn, c, 0, u.x, u.y, LEAF_Z, 1];
      for (let k = 0; k < 16; k++) { mF[i * 16 + k] = e[k]; mK[i * 16 + k] = e[k]; mE[i * 16 + k] = e[k]; }
    });
    for (const a of [aT, aB, aF, aK]) a.needsUpdate = true;
    for (const k of ["lf", "lb", "edge"] as const) r[k].current!.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <instancedMesh ref={r.house} args={[M.housing, M.house, N]} receiveShadow frustumCulled={false} />
      <instancedMesh ref={r.top} args={[G.top, M.stat, N]} receiveShadow frustumCulled={false} />
      <instancedMesh ref={r.bot} args={[G.bot, M.stat, N]} receiveShadow frustumCulled={false} />
      <instancedMesh ref={r.lf} args={[G.leafFront, M.leaf, N]} receiveShadow castShadow frustumCulled={false} />
      <instancedMesh ref={r.lb} args={[G.leafBack, M.leaf, N]} receiveShadow castShadow frustumCulled={false} />
      <instancedMesh ref={r.edge} args={[G.edge, M.edge, N]} frustumCulled={false} />
    </>
  );
};

// ---------------------------------------------------------------- #384's status unit, full resolution
const heroMats = {
  top: new THREE.MeshStandardMaterial({ roughness: 0.7 }), bot: new THREE.MeshStandardMaterial({ roughness: 0.7 }),
  lf: new THREE.MeshPhysicalMaterial({ roughness: 0.36, clearcoat: 0.9, clearcoatRoughness: 0.15 }),
  lb: new THREE.MeshPhysicalMaterial({ roughness: 0.36, clearcoat: 0.9, clearcoatRoughness: 0.15 }),
  edge: new THREE.MeshStandardMaterial({ color: "#3a3e45", roughness: 0.3, metalness: 0.7 }),
};
const Hero: React.FC<{ t: number }> = ({ t }) => {
  const G = useMemo(geos, []);
  const s = unitState(hero, t);
  const tex = (li: number) => faceTex({ label: plan.labels[li], res: 300 }, hero.w / TH);
  heroMats.top.map = tex(s.top); heroMats.bot.map = tex(s.bot); heroMats.lf.map = tex(s.lf); heroMats.lb.map = tex(s.lb);
  const sc: [number, number, number] = [hero.w, TH, 1];
  return (
    <group position={[hero.x, hero.y, 0]}>
      <mesh geometry={G.top} material={heroMats.top} scale={sc} receiveShadow />
      <mesh geometry={G.bot} material={heroMats.bot} scale={sc} receiveShadow />
      <group position={[0, 0, LEAF_Z]} rotation={[s.th, 0, 0]}>
        <mesh geometry={G.leafFront} material={heroMats.lf} scale={sc} castShadow receiveShadow />
        <mesh geometry={G.leafBack} material={heroMats.lb} scale={sc} receiveShadow />
        <mesh geometry={G.edge} material={heroMats.edge} scale={sc} />
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- the board's body: frame, back, ribs, slats, legs
const metal = new THREE.MeshStandardMaterial({ color: "#1b1e23", roughness: 0.32, metalness: 0.8 });
const backMat = new THREE.MeshStandardMaterial({ color: "#121418", roughness: 0.6, metalness: 0.4 });
const lampMat = new THREE.MeshStandardMaterial({ color: "#000000", emissive: "#ffe2b8", emissiveIntensity: 2.2 });
const Body: React.FC = () => {
  const { xL, xR, yT, yB, W, Hh, cx, cy } = BOARD;
  const R = 0.85, Dp = 1.6, zc = -0.3;
  const bz = -0.95;
  const back: [number, number, number, number][] = [[xL, xR, yB, yT]];
  const ribs = [1, 2, 3, 4, 5].map((k) => xL + (W * k) / 6).filter((x) => Math.abs(x - hero.x) > 3);
  const slatYs = [H.headY - (H.headY - H.yTop) / 2, ...Array.from({ length: Math.round((H.yTop - H.yBot) / H.PY) }, (_, r) => H.yTop - (r + 0.5) * H.PY)];
  return (
    <group>
      {/* frame rails: rounded so the rim light runs along their edges */}
      <RoundedBox args={[W + 2 * R, R, Dp]} radius={0.12} smoothness={3} position={[cx, yT + R / 2, zc]} material={metal} castShadow receiveShadow />
      <RoundedBox args={[W + 2 * R, R, Dp]} radius={0.12} smoothness={3} position={[cx, yB - R / 2, zc]} material={metal} castShadow receiveShadow />
      <RoundedBox args={[R, Hh, Dp]} radius={0.12} smoothness={3} position={[xL - R / 2, cy, zc]} material={metal} castShadow receiveShadow />
      <RoundedBox args={[R, Hh, Dp]} radius={0.12} smoothness={3} position={[xR + R / 2, cy, zc]} material={metal} castShadow receiveShadow />
      {back.map(([a, b, c, d], i) => (
        <mesh key={i} position={[(a + b) / 2, (c + d) / 2, bz]} material={backMat} castShadow receiveShadow>
          <boxGeometry args={[b - a, d - c, 0.16]} />
        </mesh>
      ))}
      {ribs.map((x) => (
        <mesh key={x} position={[x, cy, bz - 0.4]} material={metal} castShadow>
          <boxGeometry args={[0.36, Hh, 0.6]} />
        </mesh>
      ))}
      {[cy + 10, cy - 10].map((y) => (
        <mesh key={y} position={[cx, y, bz - 0.85]} material={metal} castShadow>
          <boxGeometry args={[W, 0.4, 0.3]} />
        </mesh>
      ))}
      {slatYs.map((y) => (
        <mesh key={y} position={[cx, y, 0.03]} material={metal} receiveShadow>
          <boxGeometry args={[W - 0.1, 0.05, 0.12]} />
        </mesh>
      ))}
      {/* the practical: a lamp strip under the top rail's lip */}
      <mesh position={[cx, yT - 0.06, 0.55]} material={lampMat}>
        <boxGeometry args={[W, 0.07, 0.07]} />
      </mesh>
      {[-0.3, 0.3].map((k) => (
        <mesh key={k} position={[cx + W * k, (yB + FLOOR) / 2, -0.3]} material={metal} castShadow receiveShadow>
          <boxGeometry args={[0.9, yB - FLOOR, 0.9]} />
        </mesh>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[cx, FLOOR, 0]} receiveShadow>
        <planeGeometry args={[400, 400]} />
        <meshStandardMaterial color="#0d0f13" roughness={0.3} metalness={0.35} />
      </mesh>
    </group>
  );
};
const FLOOR = BOARD.yB - 4;

/** A light strip that actually lights the faces (rect area light, pointed at the board) */
const Practical: React.FC<{ y: number; z: number; color: string; intensity: number }> = ({ y, z, color, intensity }) => {
  const ref = useRef<THREE.RectAreaLight>(null);
  useLayoutEffect(() => { ref.current?.lookAt(BOARD.cx, BOARD.cy * 0.5 + y * 0.5, 0); });
  return <rectAreaLight ref={ref} args={[color, intensity, BOARD.W, 0.4]} position={[BOARD.cx, y, z]} />;
};

// ---------------------------------------------------------------- dust: drifting motes + what the wave shakes off
const sprite = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.4, "rgba(255,255,255,0.45)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();
const Dust: React.FC<{ t: number }> = ({ t }) => {
  const N = 420;
  const seed = useMemo(() => Array.from({ length: N }, (_, i) => {
    const near = i < 40; // a cloud around #384 so the macro has floating bokeh
    return near
      ? [hero.x + (rand(i * 3.1) - 0.5) * 5, hero.y + (rand(i * 5.7) - 0.5) * 2.6, 0.2 + rand(i * 7.3) * 2.8, rand(i * 9.1) * 6.28]
      : [BOARD.xL - 15 + rand(i * 3.1) * (BOARD.W + 35), BOARD.yB + rand(i * 5.7) * (BOARD.Hh + 10), -6 + rand(i * 7.3) * 34, rand(i * 9.1) * 6.28];
  }), []);
  const [g1] = useMemo(() => {
    const a = new THREE.BufferGeometry(); a.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    return [a];
  }, []);
  useLayoutEffect(() => {
    const p = g1.getAttribute("position") as THREE.BufferAttribute;
    seed.forEach(([x, y, z, ph], i) => p.setXYZ(i, x + Math.sin(t * 0.5 + ph) * 0.35, y + Math.sin(t * 0.33 + ph * 2) * 0.25 + (t * 0.08 * (ph - 3)) / 3, z + Math.cos(t * 0.4 + ph) * 0.3));
    p.needsUpdate = true;
  });
  return (
    <>
      <points geometry={g1} frustumCulled={false}>
        <pointsMaterial map={sprite} size={0.04} color="#b9c6e6" transparent opacity={0.35} depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
    </>
  );
};

// ---------------------------------------------------------------- camera + post
/** Everything the lens does at time t: pose (with the wave's shove and shake), lens breathing, focus. */
const lens = (t: number) => {
  const c = camAt(t);
  const dir = c.look.clone().sub(c.pos).normalize();
  // a hand-held breath on the camera, and a tiny lean-in when the leaf catches
  const lean = 0.12 * smooth(plan.catch, plan.catch + 0.8, t) * (1 - smooth(9.2, 10.2, t));
  const hh = 0.012 * (1 - smooth(10.4, 11.0, t));
  const pos = c.pos.clone().addScaledVector(dir, lean).add(new THREE.Vector3(Math.sin(t * 1.3) * hh, Math.sin(t * 0.9 + 1) * hh, 0));
  const settle = 1 - smooth(12.2, 12.9, t); // breathing stops so the last frame is HANDOFF.camera exactly
  const breath = 1 + settle * 0.01 * Math.sin(t * 1.7);
  // focus: the subject
  const focus = c.pos.distanceTo(c.look), range = c.range;
  const near = Math.max(0.03, Math.min(0.3, focus * 0.02));
  return { pos, look: c.look, fov: c.fov * breath, near, focus, range, bokeh: c.bokeh, vignette: 0.5 - 0.15 * (1 - settle) };
};

/** Camera + post, with a real shutter. @remotion/motion-blur's CameraMotionBlur renders N copies of the whole
 *  <ThreeCanvas> (N WebGL contexts); with this scene that loses the GPU context at 1080p. So the same idea runs inside
 *  one context: the frame is rendered N times with the camera at sub-frame times across a 180° shutter (DOF and all),
 *  and the N images are averaged. Frame-driven: it only runs when ThreeCanvas advances to a new frame. */
const Rig: React.FC<{ t: number; samples: number; fps: number }> = ({ t, samples, fps }) => {
  const { camera, advance, gl, scene, size } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const { delayRender, continueRender } = useDelayRender();
  useEffect(() => { // draw the first frame again once the render callback below has subscribed
    const h = delayRender("hook: first composed frame");
    requestAnimationFrame(() => { advance(performance.now()); requestAnimationFrame(() => continueRender(h)); });
  }, [advance, delayRender, continueRender]);
  const pp = useMemo(() => {
    const composer = new PPComposer(gl, { frameBufferType: THREE.HalfFloatType, multisampling: 4 });
    composer.autoRenderToScreen = false; // the last pass (copy) must not draw to the canvas
    composer.addPass(new RenderPass(scene, cam));
    const dof = new DepthOfFieldEffect(cam, { focusDistance: 3, focusRange: 2, bokehScale: 2 });
    const vig = new VignetteEffect({ offset: 0.28, darkness: 0.5 });
    composer.addPass(new EffectPass(cam, dof, vig));
    const copy = new CopyPass(); // keeps each sample (linear) instead of drawing it to the screen
    composer.addPass(copy);
    const acc = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    const quad = (m: THREE.Material) => { const sc = new THREE.Scene(); sc.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m)); return sc; };
    const addM = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, toneMapped: false });
    const outM = new THREE.MeshBasicMaterial({ map: acc.texture, depthTest: false, depthWrite: false, toneMapped: false });
    return { composer, dof, vig, copy, acc, addS: quad(addM), addM, outS: quad(outM), ortho: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) };
  }, [gl, scene, cam]);
  useLayoutEffect(() => {
    const w = size.width * gl.getPixelRatio(), h = size.height * gl.getPixelRatio();
    pp.composer.setSize(size.width, size.height); pp.acc.setSize(w, h);
  }, [pp, size, gl]);
  useEffect(() => () => { pp.composer.dispose(); pp.acc.dispose(); }, [pp]);
  const state = useRef({ t, samples, fps });
  state.current = { t, samples, fps };
  useFrame(() => {
    const { t, samples, fps } = state.current;
    const n = Math.max(1, samples);
    gl.setRenderTarget(pp.acc); gl.setClearColor(0x000000, 0); gl.clear(); gl.setRenderTarget(null);
    for (let k = 0; k < n; k++) {
      const L = lens(n === 1 ? t : t + ((k + 0.5) / n - 0.5) * (0.28 / fps)); // 100° shutter: moving titles stay readable centred on the frame
      cam.position.copy(L.pos); cam.fov = L.fov; cam.near = L.near; cam.far = HANDOFF.camera.far; cam.updateProjectionMatrix();
      cam.lookAt(L.look); cam.updateMatrixWorld();
      pp.dof.cocMaterial.adoptCameraSettings(cam);
      pp.dof.cocMaterial.focusDistance = L.focus; pp.dof.cocMaterial.focusRange = L.range;
      pp.dof.bokehScale = L.bokeh; pp.vig.darkness = L.vignette;
      pp.composer.render();
      pp.addM.map = pp.copy.texture; pp.addM.opacity = 1 / n;
      gl.setRenderTarget(pp.acc); gl.autoClear = false; gl.render(pp.addS, pp.ortho); gl.autoClear = true; gl.setRenderTarget(null);
    }
    gl.render(pp.outS, pp.ortho); // linear → sRGB on the way to the canvas
  }, 1);
  return null;
};

// ---------------------------------------------------------------- the hall
export const World: React.FC<{ t: number; samples: number; fps: number }> = ({ t, samples, fps }) => {
  return (
    <>
      <color attach="background" args={[HANDOFF.fog.color]} />
      <fogExp2 attach="fog" args={[HANDOFF.fog.color, HANDOFF.fog.density]} />
      <hemisphereLight args={["#33415f", "#060708", 0.55]} />
      <directionalLight position={[-28, 45, 40]} intensity={3.0} color="#fff1dc" castShadow
        shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-bias={-0.0004} shadow-normalBias={0.03}
        shadow-camera-left={-42} shadow-camera-right={42} shadow-camera-top={42} shadow-camera-bottom={-42} shadow-camera-near={1} shadow-camera-far={160} />
      {/* #1f55a6 rims from behind: they draw the frame's edges and catch every leaf as it turns */}
      <directionalLight position={[38, 26, -45]} intensity={1.4} color={P.accent} />
      <directionalLight position={[-42, 8, -30]} intensity={0.7} color={P.accent} />
      <Practical y={BOARD.yT - 0.3} z={1.6} color="#ffe2b8" intensity={5} />
      <Practical y={BOARD.yB + 0.3} z={1.4} color="#9fb6e8" intensity={2.2} />
      {/* an even front light on the title rows the camera reads */}
      <spotLight position={[BOARD.cx - 14, BOARD.yT + 26, 30]} target-position={[BOARD.cx, BOARD.yT - 9, 0]} angle={0.62} penumbra={0.9} intensity={5200} color="#fff0da" distance={0} decay={2} />
      {/* a warm work lamp on #384 for the macro, fading as the camera leaves */}
      <pointLight position={[hero.x - 1.6, hero.y + 1.1, 2.4]} intensity={14 * (1 - smooth(1.3, 3.0, t)) + 9 * smooth(7.4, 8.2, t) * (1 - smooth(10.6, 11.2, t))} color="#ffd8a0" distance={0} decay={2} />
      {/* behind the board: a cool wash so its back, ribs and beams read when the crane swings round */}
      <spotLight position={[BOARD.cx + 22, BOARD.cy + 18, -30]} target-position={[BOARD.cx, BOARD.cy, -1]} angle={0.7} penumbra={0.8} intensity={2600} color="#7f9fe0" distance={0} decay={2} />
      <group>
        <Body />
        <BoardUnits t={t} />
        <Hero t={t} />
      </group>
      <Dust t={t} />
      <Hall />
      <Line t={t} />
      <Rig t={t} samples={samples} fps={fps} />
    </>
  );
};
