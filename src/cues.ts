// THE CONTRACT: timing, layout, palettes and the camera. Every other file reads its numbers from here.
// "Why GPUs Are So Good at AI": 22 shots, 39 s, Type B (you run a hall that must multiply two giant grids). Cuts, faces and camera follow words (src/words.json).
import words from './words.json';
export const FPS = 30;
const WD = words as { w: string; s: number; e: number }[];
export const ws = (i: number) => WD[i].s, we = (i: number) => WD[i].e;
export const DURATION = Math.round((we(WD.length - 1) + 0.6) * FPS) / FPS;
// ---------- maths ----------
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => { const x = clamp(u); return x * x * (3 - 2 * x); };
export const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const sprog = (t: number, a: number, b: number) => smooth(prog(t, a, b));
export type V3 = [number, number, number];
export const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const cutAt = (t: number) => (Math.floor(t * FPS) + 0.5) / FPS;   // cuts land between frames

// ---------- shots: [first word, set, light set-up] ----------
export type SetId = 'hall' | 'layers' | 'fork';
export type Tod = 'hall' | 'morning' | 'void' | 'fork';
const SH: [number, SetId, Tod][] = [
  [0, 'hall', 'hall'], [4, 'hall', 'hall'], [7, 'hall', 'hall'],                                          // 1-3 the hook: the swarm, the geniuses, the job
  [13, 'hall', 'hall'], [19, 'hall', 'hall'], [25, 'hall', 'hall'],                                       // 4-6 you, two grids of numbers, the chatbot
  [35, 'hall', 'hall'], [41, 'hall', 'hall'], [52, 'hall', 'hall'], [60, 'hall', 'hall'], [65, 'hall', 'hall'],   // 7-11 hire the geniuses, one cell at a time, row after row, the grid waits
  [70, 'hall', 'morning'], [76, 'hall', 'morning'],                                                       // 12-13 one morning, no cell needs another
  [82, 'hall', 'hall'], [88, 'hall', 'hall'], [92, 'hall', 'hall'], [96, 'hall', 'hall'],                 // 14-17 sixteen thousand workers, only multiply, one worker one cell, one beat
  [105, 'layers', 'void'], [109, 'layers', 'void'], [112, 'layers', 'void'],                             // 18-20 all AI is: layers of grids, multiply add repeat, billions of times
  [115, 'fork', 'fork'],                                                                                  // 21 anything tricky
  [122, 'hall', 'hall'], [127, 'hall', 'hall'],                                                           // 22-23 not one hard problem, a billion easy ones
];
let CUTS_: number[] | null = null;
export const CUTS = () => (CUTS_ ??= SH.map(([i]) => (i === 0 ? 0 : cutAt(ws(i) - 0.07))));
export const shotNo = (t: number) => { const c = CUTS(); let n = 1; for (let i = 0; i < c.length; i++) if (t >= c[i]) n = i + 1; return n; };
export const cutOf = (n: number) => (n > CUTS().length ? DURATION : CUTS()[n - 1]);
export const setOf = (n: number) => SH[n - 1][1];
export const todOf = (n: number) => SH[n - 1][2];
// anchors for the picture and the sound mix
export const T = {
  hook: ws(0), geniuses: ws(5), job: ws(9), you: ws(13), multiply: ws(19), grids: ws(22), chatbot: ws(26), word: ws(32),
  hire: ws(38), eight: ws(41), work: ws(41), slow: ws(52), cell: ws(56), rows: ws(60), waits: ws(65),
  turn: ws(70), notice: ws(73), nocell: ws(76), cellA: ws(77), any: ws(79), cellB: ws(81),
  sixteen: ws(85), only: ws(90), one: ws(92), onecell: ws(94), flash: ws(103) - 0.05, beat: ws(104),
  allai: ws(105), mult: ws(109), add: ws(110), repeat: ws(111), billions: ws(112),
  tricky: ws(118), useless: ws(121), end: ws(122), easy: ws(130),
};

// ---------- the grid: 128 x 128 cells. The geniuses (CPU cores) own 16 rows each; the workers (GPU cores) own one cell each ----------
export const NG = 128, PITCH = 0.22, LANES = 8, LANE_ROWS = 16, GW = NG * PITCH;
export const cellX = (c: number) => (c - (NG - 1) / 2) * PITCH, cellZ = (r: number) => (r - (NG - 1) / 2) * PITCH;
export const laneZ = (k: number) => cellZ(k * LANE_ROWS + (LANE_ROWS - 1) / 2);
export const GEN_X = -15.6;                                                                    // where the geniuses stand
// how many cells each genius has finished: slow and readable while we watch one, then a time-lapse for "row after row"
const R0 = 10, R1 = 100;
export const cpuCount = (t: number) => {
  const t0 = T.work + 0.2, t1 = T.rows, t3 = T.turn;
  const x = Math.min(t, t3);
  if (x <= t0) return 0;
  if (x <= t1) return R0 * (x - t0);
  const base = R0 * (t1 - t0), y = x - t1, u = y / 0.4;
  const S = y <= 0.4 ? 0.4 * (u * u * u - (u * u * u * u) / 2) : 0.2 + y - 0.4;
  return base + R0 * y + (R1 - R0) * S;
};
export const STEPS = NG * LANE_ROWS;                                                            // 2048 steps for eight cores
export const stepsLeft = (t: number) => (t < T.sixteen ? Math.max(0, STEPS - Math.floor(cpuCount(t))) : t < T.beat ? 1 : 0);
export const workersUp = (t: number) => t < CUTS()[3] || t >= T.sixteen - 0.1;               // the swarm is in the hook (the end shown first) and after the hire
// when each cell's worker stands up (a wave from the near edge), and when its cell finishes
export const riseAt = (c: number, r: number) => T.sixteen - 0.1 + 0.9 * ((NG - 1 - r) / (NG - 1)) + 0.15 * rnd(c * 131 + r);
export const flashAt = (c: number, r: number) => T.flash + 0.36 * (Math.hypot(cellX(c), cellZ(r)) / (GW * 0.72)) + 0.02 * rnd(c * 17 + r * 5);
// the genius's cursor: cell (column, row) for lane k
export const cursor = (t: number) => { const n = Math.floor(cpuCount(t)); return { c: n % NG, rr: Math.floor(n / NG), n }; };

// ---------- the sets ----------
export const LAY: V3 = [200, 0, 0], FORK: V3 = [250, 0, 0];
export const YOU_AT: V3 = [3.3, 0, 15.2];
type Box = [string, number, number, number, number, number, number];
export const groundAt = (_n: number, _x: number, _z: number, _t: number) => 0;
export const SOLIDS: Record<SetId, Box[]> = {
  hall: [...Array.from({ length: LANES }, (_, k): Box => ['desk' + k, GEN_X - 1.15 - 0.475, GEN_X - 1.15 + 0.475, 0, 1.0, laneZ(k) - 0.85, laneZ(k) + 0.85]), ['back wall', -26, 26, 0, 14, -27, -25.9]],
  layers: [],
  fork: [['signpost', FORK[0] - 0.12, FORK[0] + 0.12, 0, 2.6, FORK[2] - 0.12, FORK[2] + 0.12]],
};

// ---------- light set-ups ----------
export type Pal = { sun: string; sunI: number; hemiTop: string; hemiBot: string; hemi: number; fog: string; fogNear: number; fogFar: number; elev: number; az: number; exp: number; amb: string; ambI: number; level: number; bloom: number; rim: number };
const IN = { sun: '#FFF0D8', sunI: 0, elev: 0.6, az: 0.6, rim: 0 };
export const PALS: Record<Tod, Pal> = {
  hall: { ...IN, fog: '#221C4A', fogNear: 30, fogFar: 120, hemiTop: '#8E94F4', hemiBot: '#6A4A82', hemi: 0.8, exp: 1.0, amb: '#8E8CFF', ambI: 0.09, level: 1.5, bloom: 0.38 },
  morning: { ...IN, fog: '#3A2A58', fogNear: 30, fogFar: 120, hemiTop: '#B8A0E8', hemiBot: '#8A5A7A', hemi: 0.95, exp: 1.05, amb: '#B8A0FF', ambI: 0.1, level: 1.5, bloom: 0.36 },
  void: { ...IN, fog: '#161238', fogNear: 30, fogFar: 140, hemiTop: '#7C86F0', hemiBot: '#6A4A88', hemi: 0.75, exp: 0.9, amb: '#8E8CFF', ambI: 0.08, level: 1.5, bloom: 0.24 },
  fork: { ...IN, fog: '#1E1846', fogNear: 14, fogFar: 60, hemiTop: '#8088F0', hemiBot: '#6A4A82', hemi: 0.75, exp: 1.0, amb: '#8E8CFF', ambI: 0.09, level: 1.5, bloom: 0.34 },
};
export const palette = (t: number): Pal => PALS[todOf(shotNo(t))];
export const sunDir = (t: number): V3 => { const p = palette(t); return [Math.sin(p.az) * Math.cos(p.elev), Math.sin(p.elev), Math.cos(p.az) * Math.cos(p.elev)]; };

// ---------- camera ----------
type Key = { t: number; p: V3; l: V3; f: number; r?: number; cut?: boolean; fd?: number; ap?: number; near?: number };
const K = (): Key[] => {
  const out: Key[] = [];
  // shot(n, [u or time, p, l, fov, extra]...): u in 0..1 runs across the shot; times above 1 are absolute seconds
  const shot = (n: number, ...ks: [number, V3, V3, number, Partial<Key>?][]) => {
    const a = cutOf(n), b = cutOf(n + 1);
    ks.forEach(([u, p, l, f, x], i) => out.push({ t: i === 0 ? a : u <= 1 ? a + u * (b - a) : u, p, l, f, cut: i === 0, ap: 10, ...x }));
  };
  const lz = (k: number) => laneZ(k), gx = GEN_X;
  const [lx, , lzz] = LAY, [fx, , fz] = FORK;
  // 1-3 the hook: the swarm, the eight geniuses, the grid
  shot(1, [0, [-3.2, 1.3, 16.8], [1.2, 0.1, 8.5], 60, { ap: 6 }], [1, [-1.0, 1.6, 14.8], [4, 0.1, 5], 60, { ap: 6 }]);
  shot(2, [0, [-12.2, 1.45, 17.5], [gx, 1.4, 0], 56, { ap: 9 }], [1, [-13.6, 1.5, 12.0], [gx, 1.4, -3], 56, { ap: 9 }]);
  shot(3, [0, [14, 2, 20], [0, 0, 2], 58, { ap: 6 }], [1, [9, 11.5, 17], [0, 0, -2], 58, { ap: 6 }]);
  // 4-6 you; two grids of numbers; the chatbot's screen
  shot(4, [0, [-1.2, 1.3, 19.6], [YOU_AT[0], 1.1, YOU_AT[2]], 54, { ap: 11 }], [1, [-0.4, 1.35, 18.6], [YOU_AT[0], 1.15, YOU_AT[2]], 54, { ap: 11 }]);
  shot(5, [0, [3, 0.6, 6], [2, 0.07, 3], 60, { ap: 7 }], [1, [1.5, 5.5, 9], [0, 4.4, -15], 62, { ap: 8 }]);
  shot(6, [0, [0, 2.2, 10], [0, 6.5, -26], 56, { ap: 7 }], [1, [0, 3.2, 6], [0, 6.8, -26], 56, { ap: 7 }]);
  // 7-11 hire the geniuses; one cell at a time; row after row; the grid waits
  shot(7, [0, [-10.2, 1.45, 21.8], [-15.0, 1.25, 9], 56, { ap: 9 }], [1, [-11.4, 1.5, 20.6], [-15.2, 1.25, 7], 56, { ap: 9 }]);
  shot(8, [0, [-12.4, 1.4, lz(3) + 3.0], [gx + 1.2, 1.0, lz(3)], 54, { ap: 10 }], [1, [-12.2, 1.35, lz(3) + 2.4], [gx + 2.4, 0.5, lz(3)], 54, { ap: 10 }]);
  shot(9, [0, [-20.5, 3.6, 17], [-9, 0, -6], 62, { ap: 7 }], [1, [-19.5, 5.0, 15], [-8, 0, -6], 62, { ap: 7 }]);
  shot(10, [0, [-12.9, 0.5, lz(3) + 0.9], [-4.0, 0.06, lz(3) - 0.2], 56, { ap: 6 }], [1, [-12.4, 0.8, lz(3) + 1.6], [-3, 0.06, lz(3) - 0.9], 56, { ap: 6 }]);
  shot(11, [0, [-6, 9, 19], [0, 0.5, -8], 58, { ap: 7 }], [1, [-2, 10, 17], [0, 1.0, -9], 58, { ap: 7 }]);
  // 12-13 one morning: you notice; no cell needs any other
  shot(12, [0, [1.0, 1.2, 18.8], [YOU_AT[0], 1.15, YOU_AT[2]], 54, { ap: 11 }], [1, [1.9, 1.25, 17.9], [YOU_AT[0], 1.2, YOU_AT[2]], 52, { ap: 11 }]);
  shot(13, [0, [-1.2, 0.9, 6.4], [-0.5, 0.2, 1.8], 56, { ap: 8 }], [1, [0.6, 1.0, 5.8], [0.6, 0.25, 1.8], 56, { ap: 8 }]);
  // 14-17 sixteen thousand workers; they only multiply; one worker one cell; the single beat
  shot(14, [0, [-12, 1.2, 14], [0, 0.3, 0], 60, { ap: 5 }], [1, [-8, 5, 13], [0, 0.2, -4], 60, { ap: 6 }]);
  shot(15, [0, [HERO[0] + 0.1, 0.3, HERO[1] + 0.52], [HERO[0], 0.17, HERO[1]], 44, { ap: 14, near: 0.02 }], [1, [HERO[0] + 0.06, 0.27, HERO[1] + 0.46], [HERO[0], 0.17, HERO[1]], 44, { ap: 14, near: 0.02 }]);
  shot(16, [0, [HERO[0] - 0.1, 0.3, HERO[1] + 0.45], [HERO[0], 0.15, HERO[1]], 50, { ap: 14, near: 0.02 }], [1, [HERO[0] - 0.7, 0.75, HERO[1] + 1.9], [HERO[0] + 0.4, 0.1, HERO[1] - 0.8], 56, { ap: 8, near: 0.02 }]);
  shot(17, [0, [-14, 1.0, 20], [0, 0.3, 0], 62, { ap: 5 }], [1, [-9, 3.2, 17], [0, 0.3, -2], 62, { ap: 5 }]);
  // 18-20 all AI is: layers of grids
  shot(18, [0, [lx + 9, 11, 27], [lx, 7, 0], 58, { ap: 7 }], [1, [lx + 7, 10, 24], [lx, 7, 0], 58, { ap: 7 }]);
  shot(19, [0, [lx + 10, 6.6, 13], [lx, 6, 0], 60, { ap: 7 }], [1, [lx + 5, 3.5, 7.5], [lx, 3.5, 0], 60, { ap: 7 }]);
  shot(20, [0, [lx + 6, 3.5, 8], [lx, 6, 0], 62, { ap: 7 }], [1, [lx + 24, 16, 34], [lx, 6, 0], 62, { ap: 7 }]);
  // 21 the fork
  shot(21, [0, [fx + 2.6, 1.3, fz + 5.8], [fx + 0.3, 0.9, fz - 0.3], 58, { ap: 10 }], [1, [fx + 1.8, 1.5, fz + 4.6], [fx + 0.3, 1.0, fz - 0.3], 58, { ap: 10 }]);
  // 22-23 the end: not one hard problem; a billion easy ones
  shot(22, [0, [-12, 1.0, 17], [-2, 0.5, 2], 60, { ap: 6 }], [1, [-8, 1.8, 14], [-2, 0.5, 2], 60, { ap: 6 }]);
  shot(23, [0, [YOU_AT[0] - 2.2, 1.3, YOU_AT[2] + 3.6], [YOU_AT[0], 1.1, YOU_AT[2]], 56, { ap: 9 }], [0.45, [YOU_AT[0] - 2.2, 1.9, YOU_AT[2] + 4.4], [YOU_AT[0], 1.3, YOU_AT[2] - 2], 58, { ap: 8 }], [1, [0, 11.8, 23.4], [0, 0, -4], 60, { ap: 8 }]);
  void lzz; return out;
};
export const HERO: [number, number] = [cellX(72), cellZ(88)];                                     // the cell the close-up worker stands on
let KEYS: Key[] | null = null;
const keys = () => (KEYS ??= K());
// monotone cubic Hermite through the keys of one shot (eases in and out at the shot ends)
const herm = (ks: Key[], t: number, get: (k: Key) => number) => {
  if (ks.length === 1) return get(ks[0]);
  if (t <= ks[0].t) return get(ks[0]);
  if (t >= ks[ks.length - 1].t) return get(ks[ks.length - 1]);
  let i = 0; while (i < ks.length - 2 && t > ks[i + 1].t) i++;
  const k0 = ks[i], k1 = ks[i + 1], h = k1.t - k0.t, u = (t - k0.t) / h;
  const d = (j: number) => {
    if (j <= 0) return 0.6 * (get(ks[1]) - get(ks[0])) / (ks[1].t - ks[0].t); if (j >= ks.length - 1) return 0.6 * (get(ks[j]) - get(ks[j - 1])) / (ks[j].t - ks[j - 1].t);
    const a = (get(ks[j]) - get(ks[j - 1])) / (ks[j].t - ks[j - 1].t), b = (get(ks[j + 1]) - get(ks[j])) / (ks[j + 1].t - ks[j].t);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const m0 = d(i) * h, m1 = d(i + 1) * h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * get(k0) + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * get(k1) + (u3 - u2) * m1;
};
const shotOf = (t: number) => { const ks = keys(); let a = 0; for (let i = 0; i < ks.length; i++) if (ks[i].cut && ks[i].t <= t) a = i; let b = ks.length; for (let i = a + 1; i < ks.length; i++) { if (ks[i].cut) { b = i; break; } } return ks.slice(a, b); };
export const shotStart = (t: number) => shotOf(t)[0].t;
export const camAt = (t: number) => {
  const ks = shotOf(t), gg = (f: (k: Key) => number) => herm(ks, t, f);
  const p: V3 = [gg((k) => k.p[0]), gg((k) => k.p[1]), gg((k) => k.p[2])], l: V3 = [gg((k) => k.l[0]), gg((k) => k.l[1]), gg((k) => k.l[2])];
  // a constant slow hand-held drift, so no shot is ever parked
  p[0] += 0.006 * Math.sin(t * 1.3); p[1] += 0.004 * Math.sin(t * 1.7 + 1);
  const dist = Math.hypot(l[0] - p[0], l[1] - p[1], l[2] - p[2]);
  return { p, l, f: gg((k) => k.f), r: gg((k) => k.r ?? 0), ap: gg((k) => k.ap ?? 10), fd: gg((k) => k.fd ?? dist), near: Math.min(0.05, ks[0].near ?? 0.05) };
};
