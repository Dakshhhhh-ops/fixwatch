import React from "react";
import { AbsoluteFill, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { linearTiming, TransitionSeries, type TransitionPresentation, type TransitionPresentationComponentProps } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import { film, type Scene, type Transition } from "./filmData";
import { INOUT } from "./lib/anim";
import { Backdrop } from "./components/Backdrop";
import { Overlays } from "./components/Overlays";
import { Captions } from "./components/Captions";
import { Kinetic } from "./scenes/Kinetic";
import { Screen } from "./scenes/Screen";
import { Device3D } from "./scenes/Device3D";
import { Hero3D } from "./scenes/Hero3D";
import { Persona } from "./scenes/Persona";
import { Diagram } from "./scenes/Diagram";
import { Proof } from "./scenes/Proof";
import { Code } from "./scenes/Code";
import { EndCard } from "./scenes/EndCard";
import { Arch3D } from "./scenes/Arch3D";
import { Footage } from "./scenes/Footage";
import { PhoneStep } from "./scenes/PhoneStep";
import { Board } from "./scenes/Board";
import { Refusal } from "./scenes/Refusal";
import { Wall } from "./scenes/Wall";
import { Probes } from "./scenes/Probes";
import { FlapTitle } from "./scenes/FlapTitle";
import { Ledger } from "./scenes/Ledger";
import { cascade } from "./components/Cascade";
import { Sequence } from "remotion";
import { Pair } from "./scenes/Pair";
import { Hook } from "./scenes/Hook";
import { Hall } from "./hall/Hall";
import { HALL_FRAMES } from "./hall/plan";

// Scene i always STARTS at the sum of the previous durations, so VO chunks timed to scene starts stay in sync:
// each sequence is lengthened by its outgoing transition, which overlaps the next scene's first frames.

type ZP = { kind: "zoom" | "blur" };
const Through: React.FC<TransitionPresentationComponentProps<ZP>> = ({ children, presentationProgress: p, presentationDirection, passedProps }) => {
  const entering = presentationDirection === "entering";
  const s = entering ? 0.85 + 0.15 * p : 1 + 0.25 * p;
  const o = entering ? p : 1 - p;
  const b = (entering ? 1 - p : p) * (passedProps.kind === "blur" ? 18 : 8);
  return <AbsoluteFill style={{ opacity: o, scale: `${passedProps.kind === "zoom" ? s : 1}`, filter: `blur(${b}px)` }}>{children}</AbsoluteFill>;
};
const through = (kind: ZP["kind"]): TransitionPresentation<ZP> => ({ component: Through, props: { kind } });

const tFrames = (t: Transition | undefined, fps: number) => (!t || t.type === "cut" ? 0 : Math.round(((t as { dur?: number }).dur ?? (t.type === "cascade" ? 0.7 : 0.5)) * fps));

const present = (t: Transition): TransitionPresentation<any> => {
  switch (t.type) {
    case "cascade": return cascade(t.cols ?? 12, t.rows ?? 7);
    case "slide": return slide({ direction: t.dir ?? "from-right" });
    case "wipe": return wipe({ direction: t.dir ?? "from-left" });
    case "zoom": return through("zoom");
    case "blur": return through("blur");
    default: return fade();
  }
};

/** Nothing static: every scene breathes with a slow push unless it sets "drift": false (screen/3D scenes move their own camera). */
const Drift: React.FC<{ on: boolean; dur: number; children: React.ReactNode }> = ({ on, dur, children }) => {
  const f = useCurrentFrame();
  if (!on) return <AbsoluteFill>{children}</AbsoluteFill>;
  const k = Math.min(1, f / Math.max(1, dur));
  return <AbsoluteFill style={{ scale: `${1 + 0.035 * k}` }}>{children}</AbsoluteFill>;
};

const SceneBody: React.FC<{ s: Scene; dur: number }> = ({ s, dur }) => {
  switch (s.type) {
    case "kinetic": return <Kinetic lines={s.lines} emphasis={s.emphasis} kicker={s.kicker} align={s.align} lineAt={s.lineAt} dur={dur} />;
    case "hook": return <Hook {...s} dur={dur} />;
    case "board": return <Board {...s} dur={dur} />;
    case "refusal": return <Refusal {...s} dur={dur} />;
    case "wall": return <Wall {...s} dur={dur} />;
    case "probes": return <Probes {...s} dur={dur} />;
    case "flaptitle": return <FlapTitle {...s} dur={dur} />;
    case "ledger": return <Ledger {...s} dur={dur} />;
    case "screen": return <Screen {...s} dur={dur} />;
    case "device3d": return <Device3D src={s.src} device={s.device} title={s.title} flatten={s.flatten} dur={dur} />;
    case "hero3d": return <Hero3D title={s.title} subtitle={s.subtitle} model={s.model} modelScale={s.modelScale} clip={s.clip} shape={s.shape} dur={dur} />;
    case "persona": return <Persona {...s} dur={dur} />;
    case "diagram": return <Diagram title={s.title} nodes={s.nodes} edges={s.edges} order={s.order} dur={dur} />;
    case "proof": return <Proof {...s} dur={dur} />;
    case "code": return <Code title={s.title} file={s.file} code={s.code} highlight={s.highlight} dur={dur} />;
    case "arch3d": return <Arch3D {...s} dur={dur} />;
    case "footage": return <Footage {...s} dur={dur} />;
    case "phonestep": return <PhoneStep src={s.src} step={s.step} title={s.title} body={s.body} side={s.side} dur={dur} />;
    case "multi": return <Multi s={s} dur={dur} />;
    case "pair": return <Pair left={s.left} right={s.right} dur={dur} />;
    case "endcard": return <EndCard name={s.name} tagline={s.tagline} links={s.links} logo={s.logo} dur={dur} />;
  }
};

const NO_BACKDROP = ["hook", "footage", "board", "refusal", "wall", "probes", "flaptitle"];
const NO_DRIFT = ["hook", "screen", "device3d", "hero3d", "arch3d", "footage", "board", "refusal", "wall", "probes", "flaptitle", "pair"];

/** One narrated beat cut into shots (≤ 5 s each). Shot lengths are shares of the beat, so they follow the voice timeline.
 *  Shots with the same `group` are one continuous piece cut into shots: its clock runs from the group's first shot
 *  across the cuts (cue times inside it are seconds from that shot). `punch` + `pfocus` make a cut a hard camera move
 *  (a tighter framing of what is already on screen). */
const Multi: React.FC<{ s: Extract<Scene, { type: "multi" }>; dur: number }> = ({ s, dur }) => {
  const total = s.shots.reduce((a, x) => a + x.share, 0);
  const edges: number[] = [0];
  s.shots.forEach((x, i) => edges.push(i === s.shots.length - 1 ? dur : Math.round((edges.length ? s.shots.slice(0, i + 1).reduce((a, y) => a + y.share, 0) / total : 0) * dur)));
  const groupSpan = (g?: string) => {
    const idx = s.shots.map((x, i) => (g && x.group === g ? i : -1)).filter((i) => i >= 0);
    return idx.length ? [edges[idx[0]], edges[idx[idx.length - 1] + 1]] : null;
  };
  let acc = 0;
  return (
    <AbsoluteFill>
      {s.shots.map((sh, i) => {
        const from = Math.round((acc / total) * dur);
        acc += sh.share;
        const to = i === s.shots.length - 1 ? dur : Math.round((acc / total) * dur);
        const len = Math.max(1, to - from);
        const span = groupSpan(sh.group);
        const g0 = span ? span[0] : from, glen = span ? span[1] - span[0] : len;
        const [fx, fy] = sh.pfocus ?? [0.5, 0.5];
        return (
          <Sequence key={i} from={from} durationInFrames={i === s.shots.length - 1 ? len + 60 : len} name={`${s.id}.${i + 1} · ${sh.type}`}>
            <AbsoluteFill style={{ transformOrigin: `${fx * 100}% ${fy * 100}%`, scale: `${sh.punch ?? 1}` }}>
              <Sequence from={g0 - from}>
                <AbsoluteFill>
                  {sh.backdrop !== false && !NO_BACKDROP.includes(sh.type) && <Backdrop dim={0} />}
                  <Drift on={sh.drift ?? !NO_DRIFT.includes(sh.type)} dur={glen}>
                    <SceneBody s={{ ...sh, id: `${s.id}.${i + 1}` } as Scene} dur={glen} />
                  </Drift>
                  {sh.overlays && <Overlays items={sh.overlays} />}
                  {sh.flaprow && <FlapTitle {...sh.flaprow} overlay dur={glen} />}
                </AbsoluteFill>
              </Sequence>
            </AbsoluteFill>
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

/** The film: the cold open (S00), then one continuous take through the departures hall (S01 → END, src/hall).
 *  Scene starts are unchanged, so the voice timeline still lines up. */
/** The headlamp flares as the train bears down, over the dissolve from the hook's platform to the hall's. */
const Flare: React.FC<{ from: number; dur: number }> = ({ from, dur }) => {
  const x = (useCurrentFrame() - from + 5) / (dur + 12);
  if (x <= 0 || x >= 1) return null;
  const k = Math.sin(Math.PI * x) ** 1.5;
  return <AbsoluteFill style={{ mixBlendMode: "screen", opacity: k,
    background: `radial-gradient(circle at 51.5% 49.5%, #fff6e2 0%, rgba(255,232,190,.85) ${8 * k}%, rgba(214,190,160,.42) ${26 * k + 2}%, rgba(90,100,130,.16) 58%, rgba(40,50,80,0) 85%)` }} />;
};

export const Film: React.FC = () => {
  const { fps } = useVideoConfig();
  const hook = film.scenes[0];
  const out = tFrames(hook.transition, fps);
  const hookDur = Math.round(hook.duration * fps);
  return (
    <AbsoluteFill style={{ backgroundColor: film.theme.bg }}>
      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={hookDur + out} name="S00 · hook">
          <AbsoluteFill><SceneBody s={hook} dur={hookDur} />{hook.overlays && <Overlays items={hook.overlays} />}</AbsoluteFill>
        </TransitionSeries.Sequence>
        {out > 0 && <TransitionSeries.Transition presentation={present(hook.transition!)} timing={linearTiming({ durationInFrames: out, easing: INOUT })} />}
        <TransitionSeries.Sequence durationInFrames={HALL_FRAMES} name="S01–END · the hall">
          <Hall />
        </TransitionSeries.Sequence>
      </TransitionSeries>
      <Flare from={hookDur} dur={out} />
      {film.captions && <Captions file={film.captions} />}
      {film.previewAudio && <Audio src={staticFile(film.previewAudio)} />}
    </AbsoluteFill>
  );
};

export const totalFrames = (fps: number) => film.scenes.reduce((a, s) => a + Math.round(s.duration * fps), 0);
