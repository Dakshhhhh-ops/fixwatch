// Every number on screen comes from src/data.json, written by scripts/build_data.py from the repo at build time.
// Text in film.json may hold {path.to.value} placeholders (e.g. "{dash.counts.labelled}"); fill() resolves them.
import raw from "./data.json";

export type Row = { n: number; title: string; cells: string[]; first: string | null; verdict: string; control: string | null };
export type Data = {
  dash: { versions: string[]; newest: string; counts: { labelled: number; checkable: number; shipped: number; unverified: number };
    hist: [string, number][]; rows: Row[]; skips: { n: number; status: string }[]; devCommit: string | null; updated: string };
  checklist: { items: Record<string, number[]>; total: number; covered: number; partial: number; gap: number; hold: number };
  blocks: { versions: string[]; newest: string; probes: { name: string; cells: string[] }[]; count: number; passNewest: number; alwaysFail: string[] };
  readme: { g3Run: string; prevRun: string; runs: number; runsLabel: string; allHashesMatch: boolean; ciRun: string; repeats: number; snapshot: string };
  model: { name: string; gpu: string; vram: string };
  agents: { extractor384: { status: string; toolCalls: number; llmCalls: number; seconds: number; version: string; reason: string; date: string };
    digest: { status: string; issues: number; llmCalls: number; minutes: number; approval: string | null } };
  extract: { cmd: string; rc: number; seconds: number; lines: { t: number; line: string }[]; stub: boolean; status: string };
  captures: Record<string, { src: string; events: string | null; date: string } | null>;
  portal: { cutFrom: string };
  ask: { model: string; llmCalls: number | null; agentSeconds: number | null; agentStart: number; date: string; cmd: string; rc: number; seconds: number; lines: { t: number; line: string }[]; stub: boolean; verdict: string | null;
    facts: { first_wheel: string; accepted_fix: number[]; bug_versions: string[]; bug_control: string; verdict: string; published_verification: { by: string; url: string; versions: string[] }; held: string } };
  digest: { line: string; n: number; first: string; ok: boolean }[];
};

export const D = raw as unknown as Data;

const get = (path: string, extra: Record<string, unknown>): unknown =>
  path.split(".").reduce<any>((o, k) => (o == null ? undefined : o[k]), { ...D, ...extra });

/** "{dash.counts.labelled} issues" → "68 issues". Unknown paths stay visible as {path} so they get caught on the stills. */
export const fill = (s: string, extra: Record<string, unknown> = {}) =>
  s.replace(/\{([\w.]+)\}/g, (m, p) => { const v = get(p, extra); return v === undefined || v === null ? m : String(v); });

export const row = (n: number) => D.dash.rows.find((r) => r.n === n);
