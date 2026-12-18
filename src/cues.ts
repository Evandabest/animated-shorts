// THE CONTRACT: timing, layout, palettes and the camera. Every other file reads its numbers from here.
// "How Billions of Transistors Fit Inside Your Phone": 29 shots, 54 s, Type B. Cuts, faces and camera are tied to words (src/words.json).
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
export type SetId = 'home' | 'phone' | 'die' | 'metal' | 'fins' | 'bench' | 'euv' | 'city' | 'edge';
export type Tod = 'lamp' | 'lampEve' | 'inside' | 'die' | 'metal' | 'fins' | 'euv' | 'city' | 'edge';
const SH: [number, SetId, Tod][] = [
  [0, 'home', 'lamp'], [8, 'home', 'lamp'], [13, 'home', 'lamp'], [24, 'home', 'lamp'],            // 1-4 phone, face, 600 years, shrinking
  [27, 'phone', 'inside'], [33, 'phone', 'inside'], [42, 'die', 'die'], [54, 'die', 'die'],        // 5-8 through the glass, black square, hair, under the hair
  [67, 'metal', 'metal'], [74, 'metal', 'metal'], [78, 'metal', 'metal'], [83, 'metal', 'metal'],  // 9-12 down through the wires
  [86, 'home', 'lampEve'], [92, 'fins', 'fins'], [100, 'fins', 'fins'],                            // 13-15 picked up, lights, atoms
  [108, 'fins', 'fins'], [112, 'fins', 'fins'], [125, 'fins', 'fins'],                             // 16-18 current, gate, transistor
  [133, 'bench', 'die'], [143, 'euv', 'euv'], [148, 'euv', 'euv'], [160, 'euv', 'euv'], [165, 'city', 'city'], // 19-23 by hand, printed, tin, flash, cities
  [171, 'edge', 'edge'], [176, 'edge', 'edge'], [183, 'city', 'city'], [186, 'home', 'lamp'], [192, 'home', 'lamp'], // 24-28 on edge, pull out, cat
];
let CUTS_: number[] | null = null;
export const CUTS = () => (CUTS_ ??= SH.map(([i]) => (i === 0 ? 0 : cutAt(ws(i) - 0.07))));
export const shotNo = (t: number) => { const c = CUTS(); let n = 1; for (let i = 0; i < c.length; i++) if (t >= c[i]) n = i + 1; return n; };
export const cutOf = (n: number) => (n > CUTS().length ? DURATION : CUTS()[n - 1]);
export const setOf = (n: number) => SH[n - 1][1];
export const todOf = (n: number) => SH[n - 1][2];
// anchors for the picture and the sound mix
export const T = { switches: ws(4), seen: ws(11), count: ws(13), six: ws(21), shrink: ws(26), glass: ws(29), battery: ws(32), square: ws(36), nail: ws(41), again: ws(42), wider: ws(49), under: ws(55), million: ws(65), goin: ws(69), wires1: ws(75), wires2: ws(77), dozen: ws(79), wires3: ws(82), not: ws(83), picks: ws(88), phone: ws(91), lights: ws(98), atoms: ws(106), cross: ws(111), wraps: ws(114), no: ws(120), yes: ws(122), no2: ws(123), yes2: ws(124), trick: ws(128), one: ws(129), transistor: ws(132), hand: ws(142), printed: ws(145), light: ws(147), tin: ws(154), flash: ws(161), pattern: ws(164), cities: ws(167), appear: ws(168), more: ws(175), stood: ws(177), edge: ws(182), perfectly: ws(187), cat: ws(193), fall: ws(194), couch: ws(197), end: ws(197) };

// ---------- layout ----------
export const TOP = 0.925;                                   // the kitchen worktop
export const CHIP: V3 = [1.9, 0.1, -3.4];                   // the processor on the phone's board (1 unit = 1 cm)
export const HAIR: V3 = [1.75, 0, -1.9], HAIR_R = 1.35;     // 1 unit = about 28 micrometres: a 76 um hair beside a 50 um person
export const hairLift = (t: number) => 2.15 * sprog(t, T.under - 0.1, T.under + 0.55);
export const FLOOR_H = 3.2;                                 // one wiring floor
export const platY = (t: number) => shotNo(t) === 9 ? 12 * FLOOR_H - 2.2 * sprog(t, cutOf(9) + 0.25, cutOf(10)) : shotNo(t) === 12 ? 0.22 : lerp(11 * FLOOR_H, 1.4, clamp((t - cutOf(10)) / (cutOf(12) - cutOf(10))));
export const gateOpen = (t: number) => (t >= T.yes && t < T.no2) || t >= T.yes2;
export const gateDrop = (t: number) => 5.5 * (1 - Math.pow(prog(t, T.wraps - 0.05, T.wraps + 0.32), 2));   // how far the gate still hangs above the fin
export const groundAt = (n: number, _x: number, _z: number, t: number) => n === 4 ? TOP : setOf(n) === 'phone' ? CHIP[1] : setOf(n) === 'metal' ? platY(t) + 0.06 : 0;
type Box = [string, number, number, number, number, number, number];
const FINS: Box[] = [-2, -1, 0, 1, 2].map((i) => ['fin ' + i, i * 2.4 - 0.17, i * 2.4 + 0.17, 0, 2.6, -40, 0]);
export const SOLIDS: Record<SetId, Box[]> = {
  home: [['island', -1.1, 1.1, 0, 0.92, -0.55, 0.15], ['back counter', -3, 1.7, 0, 0.93, -3.1, -2.4], ['fridge', 1.75, 2.65, 0, 1.95, -3.1, -2.25], ['left wall', -3.4, -3, 0, 3, -4, 4], ['right wall', 3, 3.4, 0, 3, -4, 4], ['back wall', -3.4, 3.4, 0, 3, -3.5, -3.1]],
  phone: [['chip', CHIP[0] - 0.55, CHIP[0] + 0.55, 0.1, 0.22, CHIP[2] - 0.55, CHIP[2] + 0.55], ['battery', -3.6, 0.2, -0.3, 0.35, -5.4, 4.6]],
  die: [], metal: [['wires left', -9, -1.9, 0, 40, -9, 6], ['wires right', 1.9, 9, 0, 40, -9, 6], ['wires back', -9, 9, 0, 40, -9, -1.9]],
  fins: [...FINS], bench: [], euv: [['wafer stage', -1.9, 1.9, 0, 0.75, 0.9, 4.7], ['back wall', -9, 9, 0, 9, -5, -3.6]], city: [], edge: [],
};

// ---------- light set-ups ----------
export type Pal = { sun: string; sunI: number; hemiTop: string; hemiBot: string; hemi: number; zen: string; hor: string; fog: string; elev: number; az: number; exp: number; fogNear: number; fogFar: number; cover: number; belly: string; amb: string; ambI: number; level: number; bloom: number; rim: number };
const IN = { sun: '#FFF0D8', sunI: 0, zen: '#4A7AC8', hor: '#E8E0D0', fog: '#8A94B0', elev: 0.6, az: 0.6, fogNear: 30, fogFar: 200, cover: 0.3, belly: '#C8CCDC', rim: 0 };
export const PALS: Record<Tod, Pal> = {
  lamp: { ...IN, hemiTop: '#7C86F0', hemiBot: '#5A3E80', hemi: 0.8, exp: 1.15, amb: '#8E8CFF', ambI: 0.08, level: 1.45, bloom: 0.3 },
  lampEve: { ...IN, hemiTop: '#5258E8', hemiBot: '#3A2470', hemi: 0.5, exp: 1.1, amb: '#6E6CFF', ambI: 0.055, level: 1.4, bloom: 0.42 },
  inside: { ...IN, fog: '#2A2450', fogNear: 14, fogFar: 40, hemiTop: '#7C86F0', hemiBot: '#4A3478', hemi: 0.9, exp: 1.25, amb: '#8E8CFF', ambI: 0.08, level: 1.4, bloom: 0.26 },
  die: { ...IN, fog: '#5A4A9C', fogNear: 10, fogFar: 62, hemiTop: '#8A90FF', hemiBot: '#6A3E90', hemi: 1.1, exp: 1.25, amb: '#A89CFF', ambI: 0.1, level: 1.4, bloom: 0.24 },
  metal: { ...IN, fog: '#3A1E4A', fogNear: 7, fogFar: 34, hemiTop: '#7A6CF0', hemiBot: '#5A2450', hemi: 0.9, exp: 1.3, amb: '#9A8CFF', ambI: 0.1, level: 1.4, bloom: 0.26 },
  fins: { ...IN, fog: '#0C1A4A', fogNear: 8, fogFar: 46, hemiTop: '#3A58E8', hemiBot: '#2A1460', hemi: 0.75, exp: 1.3, amb: '#8C9CFF', ambI: 0.09, level: 1.3, bloom: 0.34 },
  euv: { ...IN, fog: '#1E1650', fogNear: 12, fogFar: 50, hemiTop: '#5A58E8', hemiBot: '#3A1E70', hemi: 0.9, exp: 1.25, amb: '#9A8CFF', ambI: 0.09, level: 1.3, bloom: 0.34 },
  city: { ...IN, fog: '#2A2070', fogNear: 22, fogFar: 120, hemiTop: '#5A60F0', hemiBot: '#4A2080', hemi: 0.9, exp: 1.3, amb: '#A89CFF', ambI: 0.1, level: 1.3, bloom: 0.34 },
  edge: { ...IN, fog: '#3A2A80', fogNear: 10, fogFar: 46, hemiTop: '#7C86F0', hemiBot: '#5A2E88', hemi: 1.0, exp: 1.25, amb: '#A89CFF', ambI: 0.1, level: 1.4, bloom: 0.24 },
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
  shot(1, [0, [0.5, 1.22, 0.56], [0.04, 1.1, -0.24], 46, { ap: 12, fd: 0.8 }], [1, [-0.3, 1.5, 1.75], [0.24, 1.24, -0.6], 49, { ap: 10, fd: 2.4 }]);
  shot(2, [0, [0.1, 1.5, 0.95], [0.42, 1.4, -1.05], 48, { ap: 12 }], [1, [0.28, 1.48, 0.62], [0.42, 1.44, -1.05], 46, { ap: 12 }]);
  shot(3, [0, [-0.7, 1.6, 2.2], [0.06, 1.25, -0.6], 51], [1, [-0.2, 1.52, 1.95], [0.06, 1.28, -0.6], 51]);
  shot(4, [0, [0.1, 1.5, 1.55], [-0.12, 1.3, -0.1], 50], [T.shrink, [0, 1.42, 1.2], [-0.12, 1.2, -0.08], 48], [1, [-0.02, 1.06, 0.42], [-0.08, 0.99, -0.08], 46, { ap: 12 }]);
  shot(5, [0, [-0.6, 9.5, 5.5], [-0.6, 0, 0.2], 54, { ap: 7 }], [T.glass + 0.1, [-1.3, 4.3, 4.2], [-1.5, 0, 0.0], 56, { ap: 7 }], [T.battery, [-1.6, 2.9, 4.0], [-1.7, 0.2, -0.9], 56, { ap: 9 }], [1, [0.6, 1.7, 0.4], [1.2, 0.1, -3.0], 54, { ap: 10 }]);
  shot(6, [0, [1.6, 2.9, 1.5], [1.9, 0.3, -3.4], 50, { ap: 10 }], [1, [1.85, 2.4, 1.0], [1.93, 0.3, -3.4], 50, { ap: 10 }]);
  shot(7, [0, [-1.6, 1.0, 7.6], [0.25, 2.4, -1.4], 59, { ap: 8 }], [1, [-0.9, 1.5, 6.6], [0.3, 1.7, -1.4], 59, { ap: 9 }]);
  shot(8, [0, [-0.5, 1.9, 5.8], [0.5, 1.6, -1.9], 59, { ap: 9 }], [1, [0.1, 1.5, 4.9], [0.5, 1.45, -1.9], 59, { ap: 10 }]);
  shot(9, [0, [1.0, 43.2, 6.2], [0, 38.2, -0.2], 56, { ap: 8 }], [1, [0.3, 42.4, 4.2], [0, 37.2, -0.2], 58, { ap: 9 }]);
  const py = (n: number) => platY(cutOf(n) + 0.001);
  shot(10, [0, [-0.5, py(10) + 1.9, 4.7], [0, py(10) + 0.9, -0.2], 56, { ap: 10 }], [1, [0.5, py(11) + 1.5, 4.3], [0, py(11) + 1.0, -0.2], 56, { ap: 10 }]);
  shot(11, [0, [0.9, 0.5, 5.4], [0, 19, -0.8], 72, { ap: 7, fd: 16 }], [1, [0.4, 0.7, 5.6], [0, 8.0, -0.8], 72, { ap: 8, fd: 8 }]);
  shot(12, [0, [0.3, 2.1, 4.1], [0, 1.95, 0], 52, { ap: 10 }], [1, [0.1, 2.0, 3.5], [0, 2.0, 0], 52, { ap: 11 }]);
  shot(13, [0, [-0.3, 1.5, 2.1], [0.32, 1.3, -0.7], 49, { ap: 10 }], [1, [0.1, 1.52, 1.5], [0.4, 1.38, -0.9], 50, { ap: 11 }]);
  shot(14, [0, [1.7, 1.3, 4.8], [0.9, 1.5, -3.0], 60, { ap: 8, fd: 5 }], [T.lights, [1.6, 1.8, 5.2], [0.9, 1.5, -3.0], 60, { ap: 8, fd: 5 }], [1, [1.4, 4.2, 7.4], [0.7, 1.2, -4.0], 60, { ap: 7, fd: 8 }]);
  shot(15, [0, [0.9, 2.5, 2.6], [0.0, 2.15, 0], 42, { ap: 10 }], [T.atoms - 0.1, [0.2, 2.5, 0.85], [0, 2.4, 0], 40, { ap: 8 }], [1, [0.12, 2.48, 0.7], [0, 2.4, 0], 40, { ap: 8 }]);
  shot(16, [0, [2.2, 3.4, 3.4], [0.2, 1.4, -2.0], 56, { ap: 9 }], [1, [1.9, 3.0, 2.8], [0.3, 1.4, -2.4], 56, { ap: 9 }]);
  shot(17, [0, [2.1, 3.5, 3.0], [0.5, 2.1, -3.0], 58, { ap: 9 }], [T.no, [1.7, 2.9, 2.5], [0.55, 2.25, -3.0], 58, { ap: 10 }], [1, [1.4, 2.6, 2.1], [0.6, 2.25, -3.0], 58, { ap: 10 }]);
  shot(18, [0, [1.0, 1.9, 3.6], [0.7, 2.2, -2.2], 56, { ap: 10, fd: 5.2 }], [1, [0.5, 2.2, 5.4], [0.45, 2.4, -2.2], 56, { ap: 9, fd: 7.0 }]);
  shot(19, [0, [-0.7, 1.8, 5.0], [0.0, 1.3, -0.4], 54, { ap: 9 }], [1, [0.2, 1.55, 4.2], [-0.02, 1.25, -0.4], 54, { ap: 10 }]);
  shot(20, [0, [1.8, 3.2, 9.6], [-0.1, 2.4, 0], 58, { ap: 7 }], [1, [1.2, 2.9, 8.6], [-0.1, 2.5, 0], 58, { ap: 7 }]);
  shot(21, [0, [0.9, 4.3, 3.0], [-0.1, 4.1, -1.6], 48, { ap: 10 }], [1, [0.3, 4.2, 1.9], [-0.05, 4.1, -1.6], 48, { ap: 10 }]);
  shot(22, [0, [1.9, 4.6, 8.4], [0, 3.0, 0.8], 54, { ap: 8 }], [1, [0.7, 3.3, 7.0], [0, 1.0, 2.6], 52, { ap: 9 }]);
  shot(23, [0, [-0.8, 1.8, 6.2], [0.1, 1.6, -3], 60, { ap: 8, fd: 6.4 }], [1, [0.6, 4.6, 9.6], [0, 1.4, -5], 60, { ap: 7, fd: 10 }]);
  shot(24, [0, [-0.9, 2.4, 6.6], [0.0, 0.8, -0.8], 56, { ap: 9 }], [1, [-0.4, 2.6, 6.3], [0, 0.9, -0.8], 56, { ap: 9 }]);
  shot(25, [0, [0.6, 2.9, 6.6], [0, 1.0, -0.8], 56, { ap: 9 }], [1, [0.1, 3.6, 7.4], [0, 1.0, -1.2], 56, { ap: 8 }]);
  shot(26, [0, [0.4, 2.6, 7.5], [0, 1.2, -6], 60, { ap: 8, fd: 10 }], [1, [0.8, 25, 27], [0, 0, -9], 58, { ap: 4, fd: 40 }]);
  shot(27, [0, [0.75, 1.62, 2.0], [0.34, 1.28, -0.5], 50, { ap: 10 }], [1, [0.6, 1.55, 1.65], [0.36, 1.27, -0.5], 50, { ap: 10 }]);
  shot(28, [0, [0.28, 1.22, 0.6], [0.1, 1.1, -0.1], 44, { ap: 10 }], [1, [0.12, 1.13, 0.4], [0.1, 1.1, -0.1], 44, { ap: 9 }]);
  return out;
};
let KEYS: Key[] | null = null;
const keys = () => (KEYS ??= K());
// monotone cubic Hermite through the keys of one shot (eases in and out at the shot ends)
const herm = (ks: Key[], t: number, get: (k: Key) => number) => {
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
  p[0] += 0.012 * Math.sin(t * 1.3); p[1] += 0.008 * Math.sin(t * 1.7 + 1);
  const dist = Math.hypot(l[0] - p[0], l[1] - p[1], l[2] - p[2]);
  return { p, l, f: gg((k) => k.f), r: gg((k) => k.r ?? 0), ap: gg((k) => k.ap ?? 10), fd: gg((k) => k.fd ?? dist), near: 0.05 };
};
