import { loadFont as inter } from "@remotion/google-fonts/Inter";
import { loadFont as plex } from "@remotion/google-fonts/IBMPlexMono";
import { film } from "./filmData";

// Fixwatch: kinetic lines + captions in Inter, flaps and numbers in IBM Plex Mono (direction.md §4).
// fontsOffline: skip Google Fonts (no network at render time) and use locally installed families
const offline = (film.theme as { fontsOffline?: boolean }).fontsOffline;
const display = offline ? { fontFamily: "Inter, system-ui, sans-serif" }
  : inter("normal", { weights: ["400", "500", "600", "700"], subsets: ["latin"] });
const code = offline ? { fontFamily: "IBM Plex Mono, Consolas, monospace" }
  : plex("normal", { weights: ["400", "500", "600", "700"], subsets: ["latin"] });

// The dashboard's own palette (fixwatch/site.py :root, light scheme).
export const P = {
  bg: "#fafaf8", panel: "#ffffff", ink: "#1c1e21", muted: "#565c63", line: "#dcdcd5", accent: "#1f55a6",
  bugBg: "#f7dcd5", bug: "#7d1c0e", okBg: "#d9eedd", ok: "#14532d", errBg: "#e6e6e3", err: "#383a3d",
};

export const T = {
  ...film.theme,
  font: display.fontFamily,
  monoFont: code.fontFamily,
  // type scale at 1080p (readable after YouTube compression on a laptop)
  h1: 112, h2: 76, h3: 52, body: 40, small: 30, label: 26,
  safeX: 96, safeY: 84,
};
