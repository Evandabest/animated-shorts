// THE CONTRACT: timing, the state of the machine, palettes and the camera. Every other file reads its numbers from here.
// "The Rock That Keeps Time" (how a quartz watch works): 28 shots, about 69 s, Type B (you shrink into the watch). Cuts, faces and camera follow words.
import words from './words.json';
export const FPS = 30;
const WD = words as { w: string; s: number; e: number }[];
export const ws = (i: number) => WD[i].s, we = (i: number) => WD[i].e;
export const DURATION = Math.round((we(WD.length - 1) + 0.7) * FPS) / FPS;
// ---------- maths ----------
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => { const x = clamp(u); return x * x * (3 - 2 * x); };
export const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const sprog = (t: number, a: number, b: number) => smooth(prog(t, a, b));
export type V3 = [number, number, number];
export const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const cutAt = (t: number) => (Math.floor(t * FPS) + 0.5) / FPS;

// ---------- shots: [first word, set, light set-up] ----------
export type SetId = 'move' | 'fork' | 'count' | 'dial' | 'room';
export type Tod = 'hook' | 'move' | 'spark' | 'lab' | 'vac' | 'count' | 'dial' | 'room' | 'night';
const SH: [number, SetId, Tod][] = [
  [0, 'fork', 'hook'], [10, 'move', 'move'],                          // 1-2 the hook
  [16, 'move', 'move'], [23, 'move', 'move'], [34, 'move', 'move'],   // 3-5 climb in; three parts; open the can
  [41, 'fork', 'spark'], [46, 'fork', 'spark'], [51, 'fork', 'spark'],// 6-8 the fork; the strange habit; zap
  [58, 'fork', 'spark'], [70, 'fork', 'spark'], [85, 'fork', 'spark'],// 9-11 springs back; the loop; favorite speed
  [98, 'fork', 'lab'], [104, 'fork', 'lab'], [116, 'fork', 'lab'],    // 12-14 shape; laser; the number
  [124, 'dial', 'dial'],                                              // 15 the problem
  [136, 'count', 'count'], [150, 'count', 'count'], [156, 'count', 'count'], [162, 'count', 'count'], [165, 'count', 'count'], // 16-20 halving
  [169, 'move', 'move'], [182, 'move', 'move'], [187, 'dial', 'dial'],// 21-23 coil; gears; tick
  [193, 'fork', 'vac'],                                               // 24 the air is pumped out
  [208, 'room', 'room'], [215, 'room', 'room'],                       // 25-26 the drift
  [224, 'dial', 'night'], [230, 'dial', 'night'],                     // 27-28 it just counts
];
let CUTS_: number[] | null = null;
export const CUTS = () => (CUTS_ ??= SH.map(([i]) => (i === 0 ? 0 : cutAt(ws(i) - 0.07))));
export const shotNo = (t: number) => { const c = CUTS(); let n = 1; for (let i = 0; i < c.length; i++) if (t >= c[i]) n = i + 1; return n; };
export const cutOf = (n: number) => (n > CUTS().length ? DURATION : CUTS()[n - 1]);
export const setOf = (n: number) => SH[n - 1][1];
export const todOf = (n: number) => SH[n - 1][2];
export const T = {
  inside: ws(0), rock: ws(7), shaking: ws(9), thirty: ws(11), second: ws(15), imagine: ws(16), shrink: ws(18), climb: ws(21), battery: ws(25), chip: ws(28), can: ws(33),
  open: ws(34), there: ws(38), tuning: ws(41), quartz: ws(46), strange: ws(49), zap: ws(51), elec: ws(54), bends: ws(57), back: ws(61), makes: ws(63), own: ws(69),
  so: ws(70), pushes: ws(73), swings: ws(76), answers: ws(79), again: ws(84), settles: ws(86), favorite: ws(90), hates: ws(95), other: ws(97), shape: ws(103),
  factory: ws(106), trims: ws(107), laser: ws(112), hits: ws(115), thousand: ws(118), eight: ws(123), problem: ws(127), no: ws(128), move: ws(133), fast: ws(135),
  counts: ws(139), cuts: ws(141), half: ws(145), halfagain: ws(148), sixteen: ws(150), eightk: ws(152), four: ws(154), doit: ws(156), times: ws(159), one: ws(162),
  left: ws(164), pulse: ws(166), everysec: ws(167), coil: ws(174), flips: ws(176), magnet: ws(178), gears: ws(183), on: ws(186), hand: ws(190), jumps: ws(191),
  tick: ws(192), air: ws(194), pumped: ws(196), slows: ws(204), drifts: ws(209), month: ws(214), mech: ws(216), days: ws(223), your: ws(224), feel: ws(227),
  just: ws(231), counts2: ws(232), well: ws(235),
};

export const MOVE: V3 = [0, 0, 0], FORK: V3 = [100, 0, 0], COUNT: V3 = [200, 0, 0], DIAL: V3 = [300, 0, 0], ROOM: V3 = [400, 0, 0];

// ---------- the tuning fork: how far each tine leans (radians, + = outward), with the swing exaggerated and slowed so it reads ----------
const osc = (t: number) => Math.cos(t * FPS * 2.2);
export const forkAmp = (t: number) => {
  const n = shotNo(t);
  if (n === 7) return 0;
  if (n === 8) return 0;
  if (n === 9) return t < T.back ? 0 : 0.085 * Math.exp(-(t - T.back) * 0.35);
  if (n === 10) { let a = 0.012; for (const at of [T.pushes, T.swings, T.answers, T.again]) if (t >= at) a = 0.03 + 0.05 * Math.exp(-(t - at) * 2.5); return a; }
  if (n === 12 || n === 13) return 0.025;
  return 0.055;
};
export const forkBend = (t: number) => {
  const n = shotNo(t);
  if (n === 8) return 0.13 * sprog(t, T.elec - 0.1, T.bends + 0.1);
  if (n === 9) return t < T.back - 0.12 ? 0.13 : 0.13 * (1 - sprog(t, T.back - 0.12, T.back));
  return forkAmp(t) * osc(t);
};
// ---------- the halving staircase: step k holds 32768 / 2^k ----------
export const STEP_W = 1.3;
export const stepTop = (k: number) => 0.95 + (15 - k) * 0.42;
export const stepNow = (t: number) => {
  const n = shotNo(t);
  if (n < 17) return 0;
  if (n >= 19) return 15;
  let k = sprog(t, T.sixteen - 0.12, T.sixteen + 0.22) + sprog(t, T.eightk - 0.12, T.eightk + 0.22) + sprog(t, T.four - 0.12, T.four + 0.22);
  if (n === 18) k = 3 + 11 * prog(t, T.doit, T.one - 0.1);
  return k;
};
// ---------- the second hand: it only moves on a pulse ----------
export const TICKS = () => [T.jumps, T.tick, T.tick + 0.62, T.your + 0.1, T.feel, T.just + 0.1, T.counts2 + 0.5, T.well + 0.15];
export const secondAngle = (t: number) => {
  const n = shotNo(t);
  if (n === 15) return t < T.no ? 0 : t < T.fast + 0.25 ? (t - T.no) ** 2 * 14 : 0;
  let a = 0; for (const at of TICKS()) a += sprog(t, at - 0.02, at + 0.09) * (Math.PI / 30) * 2;
  return a;
};
// every clunk that should be heard: [time, strength]
export const BANGS = (): [number, number][] => [[T.shrink + 0.55, 0.8], [T.tick, 1.2], [T.one, 1.1], [T.bends, 0.7]];

// ---------- collision boxes for the camera and pose checks ----------
type Box = [string, number, number, number, number, number, number];
export const SOLIDS: Record<SetId, Box[]> = {
  move: [['battery', -4.3, -0.9, 0, 0.9, -4.9, -1.5], ['can', 1.4, 4.4, 0, 1.45, -1.3, 0.1], ['coil', -3.9, -1.3, 0, 1.0, 1.8, 3.0]],
  fork: [['base', 98.9, 101.1, 0, 1.3, -0.4, 0.4]],
  count: [], dial: [],
  room: [['quartz plinth', 397.6, 399.3, 0, 1.2, -0.6, 0.5], ['mech plinth', 400.7, 402.4, 0, 1.2, -0.6, 0.5]],
};
export const groundAt = (n: number, _x: number, _z: number, t: number) => (setOf(n) === 'count' ? stepTop(Math.round(stepNow(t))) : 0);

// ---------- light set-ups ----------
export type Pal = { sun: string; sunI: number; hemiTop: string; hemiBot: string; hemi: number; fog: string; fogNear: number; fogFar: number; elev: number; az: number; exp: number; amb: string; ambI: number; level: number; bloom: number; rim: number };
const IN = { sun: '#FFF0D8', sunI: 0, elev: 0.6, az: 0.6, rim: 0 };
export const PALS: Record<Tod, Pal> = {
  hook: { ...IN, sun: '#FFDCB0', sunI: 1.1, elev: 0.6, az: 0.5, fog: '#171636', fogNear: 24, fogFar: 60, hemiTop: '#8E9CF0', hemiBot: '#9A5C50', hemi: 0.95, exp: 1.02, amb: '#9AA0FF', ambI: 0.1, level: 1.45, bloom: 0.42 },
  spark: { ...IN, sun: '#FFDCB0', sunI: 1.3, elev: 0.6, az: 0.5, fog: '#232050', fogNear: 30, fogFar: 80, hemiTop: '#98ACF6', hemiBot: '#94606A', hemi: 1.05, exp: 1.02, amb: '#9AA0FF', ambI: 0.11, level: 1.45, bloom: 0.38 },
  lab: { ...IN, sun: '#FFF2DC', sunI: 1.8, elev: 0.7, az: 0.6, rim: 1, fog: '#4E7480', fogNear: 30, fogFar: 80, hemiTop: '#B4D8F0', hemiBot: '#8A7A6A', hemi: 1.1, exp: 1.0, amb: '#A8C0FF', ambI: 0.11, level: 1.35, bloom: 0.3 },
  vac: { ...IN, sun: '#C0D0FF', sunI: 1.2, elev: 0.6, az: -0.5, rim: 1, fog: '#101A3A', fogNear: 28, fogFar: 70, hemiTop: '#849CF4', hemiBot: '#5A4A70', hemi: 1.0, exp: 1.04, amb: '#9AA8FF', ambI: 0.11, level: 1.45, bloom: 0.38 },
  move: { ...IN, sun: '#FFCE98', sunI: 2.0, elev: 0.85, az: 0.6, rim: 1, fog: '#2E2448', fogNear: 30, fogFar: 80, hemiTop: '#98A8F8', hemiBot: '#8A5A60', hemi: 1.0, exp: 1.0, amb: '#A49CFF', ambI: 0.11, level: 1.4, bloom: 0.3 },
  count: { ...IN, sun: '#FFD8A8', sunI: 1.4, elev: 0.7, az: 0.5, fog: '#122E3E', fogNear: 20, fogFar: 56, hemiTop: '#8CC8E8', hemiBot: '#5A4A78', hemi: 1.05, exp: 1.02, amb: '#8AB8FF', ambI: 0.11, level: 1.45, bloom: 0.4 },
  dial: { ...IN, sun: '#FFDCAC', sunI: 1.9, elev: 0.9, az: 0.7, rim: 1, fog: '#8A6488', fogNear: 36, fogFar: 100, hemiTop: '#9CB0FA', hemiBot: '#A0706E', hemi: 0.95, exp: 0.96, amb: '#A8A0FF', ambI: 0.11, level: 1.35, bloom: 0.25 },
  room: { ...IN, sun: '#FFC888', sunI: 2.0, elev: 0.55, az: 0.7, rim: 1, fog: '#7A4E6E', fogNear: 30, fogFar: 80, hemiTop: '#96A4F4', hemiBot: '#A0685A', hemi: 1.0, exp: 1.0, amb: '#A89CFF', ambI: 0.11, level: 1.35, bloom: 0.3 },
  night: { ...IN, sun: '#96AEFF', sunI: 1.4, elev: 0.7, az: -0.6, rim: 1, fog: '#221C50', fogNear: 30, fogFar: 90, hemiTop: '#808AF4', hemiBot: '#70446A', hemi: 1.05, exp: 1.06, amb: '#9A98FF', ambI: 0.11, level: 1.4, bloom: 0.42 },
};
export const palette = (t: number): Pal => PALS[todOf(shotNo(t))];
export const sunDir = (t: number): V3 => { const p = palette(t); return [Math.sin(p.az) * Math.cos(p.elev), Math.sin(p.elev), Math.cos(p.az) * Math.cos(p.elev)]; };

// ---------- camera ----------
type Key = { t: number; p: V3; l: V3; f: number; r?: number; cut?: boolean; fd?: number; ap?: number; near?: number };
const K = (): Key[] => {
  const out: Key[] = [];
  const shot = (n: number, ...ks: [number, V3, V3, number, Partial<Key>?][]) => {
    const a = cutOf(n), b = cutOf(n + 1);
    ks.forEach(([u, p, l, f, x], i) => out.push({ t: i === 0 ? a : u <= 1 ? a + u * (b - a) : u, p, l, f, cut: i === 0, ap: 8, ...x }));
  };
  const at = (o: V3) => (x: number, y: number, z: number): V3 => [o[0] + x, o[1] + y, o[2] + z];
  const M = at(MOVE), F = at(FORK), C = at(COUNT), D = at(DIAL), R = at(ROOM);
  // 1: tight on the shaking tines, pulling back
  shot(1, [0, F(0.9, 4.6, 5.6), F(0, 3.9, 0), 46], [1, F(-0.8, 4.2, 9.0), F(0, 3.2, 0), 46]);
  // 2: the whole movement, coming down to the can
  shot(2, [0, M(-2.0, 17.0, 17.0), M(0, 0, -0.5), 46], [1, M(2.2, 10.0, 12.0), M(1.6, 0.5, -0.6), 46]);
  // 3: climb in; 4: battery, chip, can
  shot(3, [0, M(1.6, 5.2, 12.0), M(0, 2.2, 0.4), 48], [1, M(0.6, 4.2, 9.6), M(0, 1.2, 0.4), 48]);
  shot(4, [0, M(-3.6, 6.4, 8.0), M(-2.6, 0.8, -2.6), 46], [T.battery + 0.2, M(-2.8, 6.0, 7.6), M(-2.4, 0.8, -2.6), 46], [T.chip + 0.2, M(0.2, 5.6, 7.4), M(0, 0.6, -2.3), 46], [T.can + 0.1, M(2.8, 5.0, 8.0), M(2.7, 0.8, -0.8), 46], [1, M(2.9, 4.7, 7.6), M(2.8, 0.8, -0.7), 46]);
  // 5: open the can
  shot(5, [0, M(1.4, 4.4, 8.0), M(2.8, 1.1, -0.6), 46], [1, M(3.4, 2.7, 5.4), M(2.9, 0.9, -0.6), 44]);
  // 6-9: the fork
  shot(6, [0, F(-2.6, 2.4, 9.4), F(0.2, 2.6, 0), 48], [1, F(0.6, 3.2, 12.6), F(0.2, 2.8, 0), 48]);
  shot(7, [0, F(2.6, 3.0, 11.6), F(0.2, 2.8, 0), 48], [1, F(1.4, 3.2, 10.6), F(0.2, 2.9, 0), 48]);
  shot(8, [0, F(-0.8, 3.4, 11.0), F(0, 3.0, 0), 48], [T.bends, F(-0.2, 3.6, 9.4), F(0, 3.4, 0), 48], [1, F(0.2, 3.7, 9.0), F(0, 3.5, 0), 48]);
  shot(9, [0, F(2.0, 3.6, 10.2), F(0, 3.0, 0), 48], [T.makes, F(-0.6, 2.6, 11.4), F(-0.7, 2.2, 0), 50], [1, F(-1.4, 2.4, 11.6), F(-1.0, 2.0, 0), 50]);
  // 10: the loop, chip and fork together; 11: its own speed
  shot(10, [0, F(-2.2, 3.2, 12.2), F(-1.25, 2.3, 0), 50], [1, F(-0.8, 3.5, 12.8), F(-1.15, 2.4, 0), 50]);
  shot(11, [0, F(2.8, 2.6, 10.6), F(0.5, 2.4, 0), 48], [1, F(0.8, 3.2, 11.6), F(0.4, 2.7, 0), 48]);
  // 12-14: the factory
  shot(12, [0, F(-2.6, 3.4, 12.0), F(-0.4, 2.8, 0), 48], [1, F(-1.2, 3.6, 11.4), F(-0.3, 3.0, 0), 48]);
  shot(13, [0, F(0.4, 4.6, 11.4), F(-0.2, 3.9, 0), 48], [T.laser, F(1.6, 5.6, 7.8), F(0.5, 4.7, 0), 46], [1, F(1.8, 5.8, 7.4), F(0.5, 4.8, 0), 46]);
  shot(14, [0, F(-0.6, 5.6, 14.0), F(0, 5.2, 0), 48], [1, F(0.2, 5.8, 12.6), F(0, 5.6, 0), 48]);
  // 15: the dial, no hand can go that fast
  shot(15, [0, D(-3.4, 9.0, 14.0), D(0, 0.4, 0), 48], [T.no, D(-0.8, 14.0, 14.0), D(0, 0, -0.3), 48], [1, D(0.8, 14.0, 13.0), D(0, 0, -0.3), 48]);
  // 16: the chip counts; 17-18: down the stairs; 19-20: one pulse (x and y are added from the staircase in camAt)
  shot(16, [0, C(0.6, 9.9, 12.6), C(0, 8.7, 0), 48], [1, C(-0.2, 9.7, 11.6), C(0, 8.8, 0), 48]);
  shot(17, [0, C(-2.0, 3.0, 11.0), C(0.5, 0.4, 0), 48], [1, C(-1.6, 3.0, 10.6), C(0.5, 0.5, 0), 48]);
  shot(18, [0, C(-1.6, 3.2, 11.0), C(0.3, 0.6, 0), 50], [1, C(-2.4, 3.0, 12.4), C(0, 0.8, 0), 50]);
  shot(19, [0, C(-2.6, 3.6, 10.4), C(-0.2, 1.2, 0), 48], [1, C(-1.4, 2.6, 8.4), C(-0.1, 1.3, 0), 48]);
  shot(20, [0, C(1.4, 2.0, 7.4), C(0, 1.5, 0), 46], [1, C(0.8, 2.2, 6.6), C(0, 1.6, 0), 46]);
  // 21: the coil and magnet; 22: the gears
  shot(21, [0, M(-4.4, 5.4, 11.0), M(-1.6, 0.6, 2.4), 46], [T.flips, M(0.2, 5.2, 8.4), M(-0.2, 0.5, 2.4), 46], [1, M(0.8, 5.0, 8.2), M(0.1, 0.5, 2.4), 46]);
  shot(22, [0, M(0.4, 6.4, 9.6), M(1.6, 0.4, 2.4), 46], [1, M(3.4, 6.0, 9.0), M(2.6, 0.4, 2.3), 46]);
  // 23: tick
  shot(23, [0, D(3.6, 9.0, 11.0), D(0.8, 0.3, -1.6), 48], [T.tick, D(2.0, 8.4, 9.6), D(0.6, 0.3, -2.0), 46], [1, D(1.6, 8.2, 9.2), D(0.5, 0.3, -2.0), 46]);
  // 24: the vacuum
  shot(24, [0, F(3.0, 3.6, 11.0), F(0.6, 2.8, 0), 50], [1, F(-1.2, 4.0, 12.6), F(0.2, 2.9, 0), 50]);
  // 25-26: quartz against mechanical
  shot(25, [0, R(-2.8, 3.4, 11.0), R(-0.6, 2.4, 0), 48], [1, R(-1.0, 3.2, 11.4), R(-0.3, 2.4, 0), 48]);
  shot(26, [0, R(0.2, 3.2, 11.6), R(0.2, 2.4, 0), 48], [1, R(2.2, 3.0, 10.6), R(0.7, 2.4, 0), 48]);
  // 27-28: it only counts
  shot(27, [0, D(-4.0, 4.6, 10.4), D(-0.8, 1.2, 0.6), 46], [1, D(-2.4, 5.6, 11.4), D(-0.6, 1.0, 0.2), 46]);
  shot(28, [0, D(-1.0, 10.0, 13.0), D(0, 0.4, -0.3), 48], [1, D(0, 18.0, 15.0), D(0, 0, -0.5), 48]);
  return out;
};
let KEYS: Key[] | null = null;
const keys = () => (KEYS ??= K());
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
  const n = shotNo(t), k = n >= 17 && n <= 20 ? stepNow(t) : 0;   // on the stairs the camera goes down with the visitor
  const ox = n >= 17 && n <= 20 ? k * STEP_W : 0, oy = n >= 17 && n <= 20 ? stepTop(k) : 0;
  const p: V3 = [gg((q) => q.p[0]) + ox, gg((q) => q.p[1]) + oy, gg((q) => q.p[2])], l: V3 = [gg((q) => q.l[0]) + ox, gg((q) => q.l[1]) + oy, gg((q) => q.l[2])];
  p[0] += 0.008 * Math.sin(t * 1.3); p[1] += 0.005 * Math.sin(t * 1.7 + 1);
  // a jolt when something lands
  for (const [a, s] of [[T.shrink + 0.55, 0.07], [T.bends, 0.04], [T.one, 0.07], [T.tick, 0.1]]) { const u = t - a; if (u > 0 && u < 0.35) p[1] += s * Math.sin(u * 55) * (1 - u / 0.35) ** 2; }
  const dist = Math.hypot(l[0] - p[0], l[1] - p[1], l[2] - p[2]);
  return { p, l, f: gg((q) => q.f), r: gg((q) => q.r ?? 0), ap: gg((q) => q.ap ?? 9), fd: gg((q) => q.fd ?? dist), near: Math.min(0.05, ks[0].near ?? 0.05) };
};
