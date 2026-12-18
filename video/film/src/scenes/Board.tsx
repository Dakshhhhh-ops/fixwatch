import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { P, T } from "../theme";
import { D, fill, row } from "../data";
import { ramp } from "../lib/anim";
import { BoardFrame, CamKey, CamRig, Flap, Hall, Step, useFontsReady, useProjector } from "../world/flap";
import { Chip } from "../world/ui";

/** The departures board in the hall: rows = the checked OpenMinion issues (dashboard order), columns = releases,
 *  every cell the dashboard's own value. Used for S03 (one row flips, camera tracks it) and S05 (the whole board,
 *  a status column flips to FIXED <first release> in one wave, the typed-reason rows beside it, the histogram). */
export type BoardProps = {
  preset: "row" | "wide";
  focus?: number;              // issue whose row flips cell by cell
  rowFlipAt?: number;          // s
  rowStagger?: number;         // s between cells
  introAt?: number;            // s: the other rows cascade in (diagonal); negative = already populated
  statusAt?: number;           // s: status column flips AWAITING RELEASE → FIXED <first>
  skipsAt?: number;            // s: the typed-reason rows flip
  histAt?: number;             // s: first-fixed histogram panel
  notes?: { at: number; dur?: number; text: string; issue?: number; version?: string; dx?: number; dy?: number; anchor?: "left" | "center" }[];
  cam?: CamKey[];
  title?: string;
  dur: number;
};

// layout (world units)
const TW = 1.0, TH = 0.62, PX = 1.08, PY = 0.74, NUMW = 9.2, SKNW = 1.7, STW = 3.9; // NUMW: issue number + its title
export const boardLayout = (cols: number, rows: number) => {
  const x0 = -((cols - 1) * PX) / 2;
  const yTop = ((rows - 1) * PY) / 2;
  return {
    x: (c: number) => x0 + c * PX, y: (r: number) => yTop - r * PY, yTop, x0,
    numX: x0 - PX / 2 - 0.12 - NUMW / 2, stX: x0 + (cols - 1) * PX + PX / 2 + 0.16 + STW / 2,
    w: cols * PX + NUMW + STW + 0.6, h: rows * PY + 1.2,
  };
};

export const Board: React.FC<BoardProps> = (p) => {
  const f = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const ready = useFontsReady();
  const V = D.dash.versions, R = D.dash.rows, S = D.dash.skips;
  const L = boardLayout(V.length, R.length);
  const fi = R.findIndex((r) => r.n === p.focus);
  const sec = (s: number) => Math.round(s * fps);
  const stagger = p.rowStagger ?? 0.2;
  const durS = p.dur / fps;
  const yF = fi >= 0 ? L.y(fi) : L.yTop;
  const rowMid = (L.numX - NUMW / 2 + L.x(V.length - 1) + TW / 2) / 2;
  const skX = L.stX + STW / 2 + 3.2; // the typed-reason board, same layout, to the right
  const cam: CamKey[] = p.cam ?? (p.preset === "row"
    ? [
        { t: 0, pos: [0, 0, 64], look: [0, 0, 0] },
        { t: Math.max(0.6, (p.rowFlipAt ?? 1) - 0.3), pos: [L.x(2) - 2, yF - 0.5, 14], look: [L.x(3), yF - 0.5, 0], fov: 34 },
        // track a little behind the flipping cell, so the flips are always in frame
        ...[0.33, 0.66, 1].map((k) => ({ t: (p.rowFlipAt ?? 1) + V.length * stagger * k, pos: [L.x(Math.round((V.length - 1) * k)) - 3.5, yF - 0.5, 14] as [number, number, number],
          look: [L.x(Math.round((V.length - 1) * k)) - 1.5, yF - 0.5, 0] as [number, number, number], fov: 34 })),
        { t: Math.min(durS - 0.5, (p.rowFlipAt ?? 1) + V.length * stagger + 1.2), pos: [rowMid, yF - 1.4, 22.5], look: [rowMid, yF - 1.4, 0], fov: 34 },
        { t: durS, pos: [rowMid, yF - 1.4, 21.8], look: [rowMid, yF - 1.4, 0], fov: 34 },
      ]
    : [
        { t: 0, pos: [-8, 3, 54], look: [2, 1, 0], fov: 38 },
        { t: durS, pos: [12, 0, 50], look: [5, 0, 0], fov: 38 },
      ]);
  const proj = useProjector(cam);
  const cellSeq = (ri: number, ci: number): Step[] => {
    const label = R[ri].cells[ci] || "";
    if (ri === fi && p.rowFlipAt !== undefined) return [{ label, at: sec(p.rowFlipAt + ci * stagger) }];
    const intro = p.introAt ?? -10;
    return [{ label, at: sec(intro) + Math.round((ri * 0.5 + ci) * 0.9) }];
  };
  const statusSeq = (ri: number): Step[] => {
    const s: Step[] = [{ label: "AWAITING RELEASE", at: sec(p.introAt ?? -10) + ri }];
    if (p.statusAt !== undefined) s.push({ label: `FIXED ${R[ri].first ?? ""}`.trim(), at: sec(p.statusAt) + Math.round(ri * 0.9) });
    return s;
  };
  const showStatus = p.statusAt !== undefined || p.preset === "wide";
  const greenSpill = p.statusAt !== undefined ? ramp(f, sec(p.statusAt), sec(1.6)) : 0;
  return (
    <AbsoluteFill style={{ backgroundColor: P.bg }}>
      {ready && (
        <ThreeCanvas width={W} height={H} flat gl={{ antialias: true }} camera={{ fov: 34, near: 0.1, far: 400, position: [0, 0, 60] }}>
          <CamRig keys={cam} />
          <Hall floorY={L.y(R.length - 1) - 3} wallZ={-1.2} spill={{ color: P.ok, amount: greenSpill * 0.5, pos: [L.stX, 0, 6] }} />
          <BoardGroup {...p} />
        </ThreeCanvas>
      )}
      {p.title && <Chip text={fill(p.title)} x={T.safeX} y={64} at={0} />}
      {(p.notes ?? []).map((n, i) => {
        const ri = R.findIndex((r) => r.n === (n.issue ?? p.focus));
        const ci = n.version ? V.indexOf(n.version === "first" ? (R[ri]?.first ?? "") : n.version) : -1;
        const [x, y] = proj(ci >= 0 ? L.x(ci) : L.numX, ri >= 0 ? L.y(ri) : L.yTop, 0);
        const a = sec(n.at), b = a + sec(n.dur ?? 3);
        if (f < a || f > b + 10) return null;
        const r = row(n.issue ?? p.focus ?? 0);
        return <Chip key={i} text={fill(n.text, { row: r ?? {} })} x={x + (n.dx ?? 0)} y={y + (n.dy ?? -90)} at={a} until={b} anchor={n.anchor ?? "center"} />;
      })}
      {p.histAt !== undefined && <Hist at={sec(p.histAt)} />}
    </AbsoluteFill>
  );
};

/** A thin off-white rule around the focus row, so the eye finds it in the wide shot. */
const ri0Frame = (fi: number, L: ReturnType<typeof boardLayout>, on: boolean) => {
  if (!on || fi < 0) return null;
  const y = L.y(fi), x1 = L.numX - NUMW / 2 - 0.12, x2 = L.x(D.dash.versions.length - 1) + PX / 2 + 0.06;
  return (
    <group>
      {[[0, PY / 2 + 0.02], [0, -PY / 2 - 0.02]].map(([, dy], i) => (
        <mesh key={i} position={[(x1 + x2) / 2, y + dy, 0.02]}>
          <boxGeometry args={[x2 - x1, 0.05, 0.02]} />
          <meshBasicMaterial color={P.accent} />
        </mesh>
      ))}
    </group>
  );
};

/** First-fixed histogram as physical tiles: one small flap per issue, stacked per release (dashboard data.hist). */
const Hist: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  const hist = D.dash.hist.filter(([v, c]) => c > 0 || v === D.dash.newest); // zero rows kept only for the newest release
  const top = Math.max(...hist.map(([, c]) => c), 1);
  const enter = ramp(f, at, 12);
  if (f < at) return null;
  return (
    <div style={{ position: "absolute", left: T.safeX, bottom: 120, width: 820, padding: "28px 34px", background: P.panel,
      borderRadius: 18, boxShadow: "0 30px 80px rgba(28,30,33,.25)", opacity: enter, translate: `0 ${(1 - enter) * 12}px` }}>
      <div style={{ fontFamily: T.font, fontWeight: 650, fontSize: 36, color: P.ink, marginBottom: 14 }}>First fixed in</div>
      {hist.map(([v, c], i) => {
        const shown = Math.round(Math.min(1, Math.max(0, (f - at - 8 - i * 4) / 18)) * c);
        return (
          <div key={v} style={{ display: "flex", alignItems: "center", gap: 14, height: 40 }}>
            <div style={{ width: 120, fontFamily: T.monoFont, fontSize: 28, color: P.muted }}>{v}</div>
            <div style={{ display: "flex", gap: 3, flex: 1 }}>
              {Array.from({ length: c }).map((_, k) => (
                <div key={k} style={{ width: Math.min(26, 560 / top - 3), height: 28, borderRadius: 3,
                  background: k < shown ? P.ok : P.line, opacity: k < shown ? 1 : 0.35 }} />
              ))}
            </div>
            <div style={{ width: 56, textAlign: "right", fontFamily: T.monoFont, fontWeight: 600, fontSize: 30, color: P.ink }}>{shown}</div>
          </div>
        );
      })}
    </div>
  );
};

/** the issue's number and as much of its real title as fits, cut at a word */
const rowLabel = (n: number, title: string) => {
  const max = 44 - String(n).length;
  if (title.length <= max) return `#${n} ${title}`;
  const cut = title.slice(0, max - 1);
  return `#${n} ${cut.slice(0, cut.lastIndexOf(" ") > max * 0.5 ? cut.lastIndexOf(" ") : undefined)}…`;
};
const NOT_RUN = { label: "–", bg: "#3a414c", fg: "#8b929c" };

/** The board's 3D content alone (no camera, no hall), for the continuous hall. Frame-driven from the scene clock. */
export const BoardGroup: React.FC<BoardProps & { spill?: boolean }> = (p) => {
  const { fps } = useVideoConfig();
  const V = D.dash.versions, R = D.dash.rows, S = D.dash.skips;
  const L = boardLayout(V.length, R.length);
  const fi = R.findIndex((r) => r.n === p.focus);
  const sec = (s: number) => Math.round(s * fps);
  const stagger = p.rowStagger ?? 0.2;
  const skX = L.stX + STW / 2 + 3.2;
  const cellSeq = (ri: number, ci: number): Step[] => {
    const face = R[ri].cells[ci] ? { label: R[ri].cells[ci] } : NOT_RUN; // checks start at the version each issue was reported on
    if (ri === fi && p.rowFlipAt !== undefined) return [{ ...face, at: sec(p.rowFlipAt + ci * stagger) }];
    const intro = p.introAt ?? -10;
    return [{ ...face, at: sec(intro) + Math.round((ri * 0.5 + ci) * 0.9) }];
  };
  const statusSeq = (ri: number): Step[] => {
    const s: Step[] = [{ label: "AWAITING RELEASE", at: sec(p.introAt ?? -10) + ri }];
    if (p.statusAt !== undefined) s.push({ label: `FIXED ${R[ri].first ?? ""}`.trim(), at: sec(p.statusAt) + Math.round(ri * 0.9) });
    return s;
  };
  const showStatus = p.statusAt !== undefined || p.preset === "wide";
  return (
    <>
          <BoardFrame w={L.w} h={L.h + 1} position={[(L.numX - NUMW / 2 + L.stX + STW / 2) / 2, 0.45, 0]} />
      <Flap seq={[{ label: `${D.readme.repeats} RUNS PER CELL      –  BEFORE THE VERSION THE ISSUE WAS REPORTED ON`, align: "left", fg: "#f2c66d", at: -99 },
        ...(p.skipsAt !== undefined ? [{ label: `${D.dash.counts.labelled} ISSUES LABELLED AWAITING RELEASE ON ${D.readme.snapshot.toUpperCase()}`, align: "left" as const, fg: "#f2c66d", at: sec(p.skipsAt - 2) }] : [])]}
        size={[NUMW + V.length * PX, TH * 0.9]} position={[(L.numX - NUMW / 2 + L.x(V.length - 1) + TW / 2) / 2, L.yTop + PY * 2.05, 0]} />
      {/* header: release numbers */}
      {V.map((v, ci) => (
        <Flap key={v} seq={[{ label: v, at: sec(p.introAt ?? -10) + ci }]} size={[TW, TH * 0.8]} position={[L.x(ci), L.yTop + PY * 1.05, 0]} />
      ))}
      <Flap seq={[{ label: "ISSUE", align: "left", at: -99 }]} size={[NUMW, TH * 0.8]} position={[L.numX, L.yTop + PY * 1.05, 0]} />
      {showStatus && <Flap seq={[{ label: "STATUS", at: -99 }]} size={[STW, TH * 0.8]} position={[L.stX, L.yTop + PY * 1.05, 0]} />}
      {R.map((r, ri) => (
        <group key={r.n}>
          <Flap seq={[{ label: rowLabel(r.n, r.title), align: "left", res: 128, size: 0.5, at: -99 }]} size={[NUMW, TH]} position={[L.numX, L.y(ri), 0]} />
          {V.map((v, ci) => <Flap key={v} seq={cellSeq(ri, ci)} blank={R[ri].cells[ci] ? { ...NOT_RUN, label: "" } : NOT_RUN} size={[TW, TH]} position={[L.x(ci), L.y(ri), 0]} />)}
          {showStatus && <Flap seq={statusSeq(ri)} size={[STW, TH]} position={[L.stX, L.y(ri), 0]} flipFrames={7} />}
        </group>
      ))}
      {ri0Frame(fi, L, p.focus !== undefined)}
      {/* the typed-reason board: same layout as the wins (misses shown like wins) */}
      {p.skipsAt !== undefined && (
        <group>
          <BoardFrame w={SKNW + 5.2 + 0.4} h={S.length * PY + 1.2} position={[skX + (5.2 - SKNW) / 2 + 0.1 + SKNW / 2, L.yTop - ((S.length - 1) * PY) / 2, 0]} />
          {S.map((s, i) => (
            <group key={s.n}>
              <Flap seq={[{ label: `#${s.n}`, at: -99 }]} size={[SKNW, TH]} position={[skX + SKNW / 2, L.y(i), 0]} />
              <Flap seq={[{ label: "AWAITING RELEASE", at: -99 }, { label: s.status, bg: P.errBg, fg: P.err, at: sec(p.skipsAt!) + i * 2 }]}
                size={[5.2, TH]} position={[skX + SKNW + 0.12 + 2.6, L.y(i), 0]} flipFrames={7} />
            </group>
          ))}
        </group>
      )}
    </>
  );
};
export const BOARD = { TW, TH, PX, PY, NUMW, STW };
