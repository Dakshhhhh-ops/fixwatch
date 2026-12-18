// The whole film is data: film.json at the project root. Scenes are typed below.
// Times are seconds in film.json; components convert with fps.
import filmJson from "../film.json";

export type Transition =
  | { type: "cut" }
  | { type: "cascade"; dur?: number; cols?: number; rows?: number }
  | { type: "fade" | "zoom" | "blur"; dur?: number }
  | { type: "slide" | "wipe"; dur?: number; dir?: "from-left" | "from-right" | "from-top" | "from-bottom" };

export type Overlay =
  | { kind: "lottie"; src: string; at: number; dur: number; x?: number; y?: number; w?: number; loop?: boolean }
  | { kind: "gif"; src: string; at: number; dur: number; x?: number; y?: number; w?: number; h?: number }
  | { kind: "image"; src: string; at: number; dur: number; x?: number; y?: number; w?: number }
  | { kind: "label"; text: string; at: number; dur: number; x: number; y: number; tone?: "accent" | "good" | "bad" | "plain" }
  | { kind: "arrow"; at: number; dur: number; from: [number, number]; to: [number, number] };

type Base = { id: string; duration: number; transition?: Transition; overlays?: Overlay[]; backdrop?: boolean; drift?: boolean;
  riserInto?: boolean; sfx?: { at: number; sfx: string; db?: number; align?: string }[]; min?: number;
  beat?: string; offset?: number; flaprow?: Omit<import("./scenes/FlapTitle").FlapTitleProps, "dur"> };

export type Scene = Base &
  (
    | { type: "kinetic"; lines: string[]; emphasis?: string[]; kicker?: string; align?: "center" | "left"; lineAt?: number[] }
    | ({ type: "hook" } & Omit<import("./scenes/Hook").HookProps, "dur">)
    | ({ type: "board" } & Omit<import("./scenes/Board").BoardProps, "dur">)
    | ({ type: "refusal" } & Omit<import("./scenes/Refusal").RefusalProps, "dur">)
    | ({ type: "wall" } & Omit<import("./scenes/Wall").WallProps, "dur">)
    | ({ type: "probes" } & Omit<import("./scenes/Probes").ProbesProps, "dur">)
    | ({ type: "flaptitle" } & Omit<import("./scenes/FlapTitle").FlapTitleProps, "dur">)
    | { type: "multi"; shots: (Scene & { share: number; group?: string; punch?: number; pfocus?: [number, number] })[] }
    | { type: "pair"; left: PairSide; right: PairSide }
    | ({ type: "ledger" } & Omit<import("./scenes/Ledger").LedgerProps, "dur">)
    | { type: "phonestep"; src: string; step?: string; title: string; body?: string; side?: "left" | "right" }
    | ({ type: "footage" } & Omit<import("./scenes/Footage").FootageProps, "dur">)
    | { type: "screen"; shot?: string; label?: string; src?: string; events?: string; zoomMin?: number; startWide?: boolean; trimBefore?: number; playbackRate?: number;
        zooms?: { at: number; dur?: number; box: { x: number; y: number; w: number; h: number }; scale?: number }[];
        callouts?: { at: number; dur?: number; text: string; x: number; y: number }[];
        title?: string; chrome?: boolean; url?: string }
    | { type: "device3d"; src: string; device?: "laptop" | "phone"; title?: string; flatten?: boolean } // trim the clip with ffmpeg first
    | { type: "hero3d"; title?: string; subtitle?: string; model?: string; modelScale?: number; clip?: string; shape?: "orbits" | "grid" | "monolith" }
    | { type: "persona"; name: string; role: string; quote?: string; stakes: string; stat?: { value: string; label: string }; photo?: string }
    | { type: "diagram"; title?: string;
        nodes: { id: string; label: string; sub?: string; x: number; y: number; hero?: boolean; icon?: string }[];
        edges: { from: string; to: string; label?: string }[] ; order?: string[] }
    | { type: "proof"; title: string; metric: string; unit?: string; better: "higher" | "lower";
        rows: { label: string; value: number; ours?: boolean; note?: string }[]; footnote?: string }
    | { type: "code"; title?: string; file?: string; lang?: string; code: string; highlight?: number[][] }
    | ({ type: "arch3d" } & Omit<import("./scenes/Arch3D").Arch3DProps, "dur">)
    | { type: "endcard"; name: string; tagline: string; links: string[]; logo?: string }
  );

export type PairSide = { shot: string; label: string; trimBefore?: number; zooms?: { at: number; dur?: number; box: { x: number; y: number; w: number; h: number }; scale?: number }[] };

export type Film = {
  title: string;
  fps: number;
  width: number;
  height: number;
  theme: { bg: string; surface: string; fg: string; muted: string; accent: string; accent2: string; good: string; bad: string;
           display: "Inter"; mono: "IBMPlexMono"; fontsOffline?: boolean };
  previewAudio?: string;   // master.wav for Studio preview; final mux happens in mix.py
  thumbBg?: string;        // frame grab for the thumbnail
  thumbLine?: string;      // headline under the name when the film has no proof scene
  captions?: string;       // captions.json (Caption[]) burned in when set
  scenes: Scene[];
};

export const film = filmJson as unknown as Film;
export const sec = (s: number) => Math.round(s * film.fps);
