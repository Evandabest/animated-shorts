// THE CONTRACT: timing, layout, palettes and the camera. Every other file reads its numbers from here.
// "What If the Internet Disappeared for 24 Hours?": 26 shots, 53 s, Type B. Cuts, faces and camera are tied to words (src/words.json).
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


// ---------- shots: [first word, set, time of day] ----------
export type SetId = 'home' | 'street' | 'shop' | 'sky' | 'sea';
export type Tod = 'morning' | 'evening' | 'night' | 'lamp' | 'lampEve' | 'shop' | 'sky' | 'deep';
const SH: [number, SetId, Tod][] = [
  [0, 'home', 'lamp'], [8, 'home', 'lamp'], [17, 'street', 'morning'], [23, 'home', 'lamp'], [32, 'street', 'morning'],      // 1-5
  [37, 'shop', 'shop'], [43, 'shop', 'shop'], [54, 'shop', 'shop'], [58, 'shop', 'shop'], [68, 'shop', 'shop'], [71, 'shop', 'shop'], // 6-11
  [81, 'shop', 'shop'], [87, 'street', 'evening'], [91, 'street', 'evening'], [99, 'home', 'lampEve'],                     // 12-15
  [107, 'shop', 'shop'], [110, 'shop', 'shop'], [114, 'street', 'evening'],                                                 // 16-18
  [118, 'sky', 'sky'], [125, 'sea', 'deep'], [139, 'sea', 'deep'],                                                          // 19-21
  [152, 'street', 'night'], [160, 'street', 'night'], [167, 'street', 'night'], [173, 'street', 'night'],                   // 22-25
  [178, 'home', 'lamp'], [191, 'street', 'morning'],                                                                       // 26-27
];
let CUTS_: number[] | null = null;
export const CUTS = () => (CUTS_ ??= SH.map(([i]) => (i === 0 ? 0 : cutAt(ws(i) - 0.07))));
export const shotNo = (t: number) => { const c = CUTS(); let n = 1; for (let i = 0; i < c.length; i++) if (t >= c[i]) n = i + 1; return n; };
export const cutOf = (n: number) => (n > CUTS().length ? DURATION : CUTS()[n - 1]);
export const setOf = (n: number) => SH[n - 1][1];
export const todOf = (n: number) => SH[n - 1][2];
// anchors for the sound mix
export const T = { vanished: ws(4), times: ws(16), everyone: ws(19), lovely: ws(27), milk: ws(42), asks: ws(46), never: ws(56), cant: ws(65), cashonly: ws(69), bank2: ws(80), thin: ws(86), full: ws(90), nobody: ws(92), nothing: ws(104), money: ws(108), milk2: ws(111), trucks: ws(115), cloud: ws(124), between: ws(125), hose: ws(133), questions: ws(144), yes: ws(148), paid: ws(149), turn: ws(150), night: ws(154), batteries: ws(166), greg: ws(172), nine: ws(176), back: ws(185), four: ws(186), notif: ws(190), end: ws(198) };

// ---------- solid things (axis-aligned boxes: x0,x1,y0,y1,z0,z1), for the camera and overlap checks ----------
export const SOLIDS: Record<string, [string, number, number, number, number, number, number][]> = {
  home: [['island', -1.1, 1.1, 0, 0.93, -0.55, 0.15], ['back counter', -3, 1.7, 0, 0.93, -3.1, -2.4], ['fridge', 1.75, 2.65, 0, 1.95, -3.1, -2.25], ['left wall', -3.4, -3, 0, 3, -4, 4], ['right wall', 3, 3.4, 0, 3, -4, 4], ['back wall', -3.4, 3.4, 0, 3, -3.5, -3.1]],
  shop: [['counter', 0.6, 1.1, 0, 0.95, -2.7, -0.7], ['ATM', -2.45, -1.95, 0, 1.75, -4.4, -3.7], ['cooler', -1.35, 1.35, 0, 2.2, -4.4, -3.75], ['gondola', -3.6, -3.1, 0, 1.75, -2.6, 2.6], ['back wall', -3.8, 3.8, 0, 3, -4.8, -4.4], ['left wall', -4, -3.6, 0, 3, -5, 5], ['tobacco wall', 2.5, 3.0, 0, 2.4, -3.2, 0.6]],
  street: [['hedge', -4.7, -2.9, 0, 1.2, -0.05, 0.55], ['fence', -0.04, 0.04, 0, 0.95, -6, -0.9], ['my house', -12, -3.0, 0, 7, -13.5, -6.5], ['gregs house', 3.0, 12, 0, 7, -13.5, -6.5]],
  sky: [], sea: [],
};
export const TRUCK = { x0: -6.8, x1: 1.0, z0: 4.3, z1: 6.7 };    // parked along the road, nose toward -x, rear doors at x1
export const FIRE: V3 = [0, 0, 1.15];
export const PATIO: V3 = [2.0, 0, -0.5];                            // the folding table on Greg's lawn (last shot)
export const seaY = (x: number, z: number) => 0.16 * Math.sin(x * 0.7 + z * 0.4) + 0.12 * Math.sin(x * 0.31 - z * 0.9 + 2) + 0.5 * smooth((Math.abs(x) - 2) / 8) * (1 + Math.sin(z * 0.2 + x * 0.1)) - 0.1;
export const cableAt = (z: number): V3 => { const x = 0.35 * Math.sin(z * 0.32); return [x, seaY(x, z) + 0.045, z]; };
export const groundY = (set: SetId, x: number, z: number) => (set === 'sea' ? seaY(x, z) : set === 'street' && z > 3.6 && z < 11 ? -0.13 : 0);

// ---------- light set-ups ----------
export type Pal = { sun: string; sunI: number; hemiTop: string; hemiBot: string; hemi: number; zen: string; hor: string; fog: string; elev: number; az: number; exp: number; fogNear: number; fogFar: number; cover: number; belly: string; amb: string; ambI: number; level: number; bloom: number; rim: number };
const IN = { zen: '#4A7AC8', hor: '#E8E0D0', fog: '#8A94B0', elev: 0.6, az: 0.6, fogNear: 30, fogFar: 200, cover: 0.3, belly: '#C8CCDC', rim: 0 };
export const PALS: Record<Tod, Pal> = {
  morning: { sun: '#FFE9C4', sunI: 3.2, hemiTop: '#8C9CFF', hemiBot: '#6A5A8C', hemi: 1.0, zen: '#2E6AC8', hor: '#DCE8F0', fog: '#C4D6E6', elev: 0.62, az: 0.95, exp: 1.5, fogNear: 25, fogFar: 260, cover: 0.34, belly: '#C8CCDC', amb: '#DCDCFF', ambI: 0.5, level: 1.3, bloom: 0.14, rim: 0 },
  evening: { sun: '#FFA04E', sunI: 3.4, hemiTop: '#7A78E0', hemiBot: '#5A3A78', hemi: 0.85, zen: '#3A4A9C', hor: '#FFB070', fog: '#D89A88', elev: 0.22, az: 1.15, exp: 1.35, fogNear: 22, fogFar: 220, cover: 0.4, belly: '#E89A78', amb: '#A89CFF', ambI: 0.3, level: 1.15, bloom: 0.3, rim: 0.6 },
  night: { sun: '#8CA4FF', sunI: 0.5, hemiTop: '#3A48C0', hemiBot: '#1E1436', hemi: 0.75, zen: '#0A1238', hor: '#2C3A7A', fog: '#1E2858', elev: 0.7, az: -0.8, exp: 1.35, fogNear: 14, fogFar: 120, cover: 0.1, belly: '#26305C', amb: '#C0B4F0', ambI: 0.14, level: 1.0, bloom: 0.36, rim: 0.8 },
  lamp: { ...IN, sun: '#FFF0D8', sunI: 0, hemiTop: '#7C86F0', hemiBot: '#5A3E80', hemi: 0.8, exp: 1.15, amb: '#8E8CFF', ambI: 0.08, level: 1.45, bloom: 0.3 },
  lampEve: { ...IN, sun: '#FFB070', sunI: 0, hemiTop: '#5258E8', hemiBot: '#3A2470', hemi: 0.5, exp: 1.1, amb: '#6E6CFF', ambI: 0.055, level: 1.4, bloom: 0.42 },
  shop: { ...IN, sun: '#FFFFFF', sunI: 0, hemiTop: '#8088F0', hemiBot: '#4A3478', hemi: 0.75, exp: 1.1, amb: '#8E8CFF', ambI: 0.07, level: 1.4, bloom: 0.26 },
  sky: { sun: '#FFF0D0', sunI: 3.2, hemiTop: '#9CB0FF', hemiBot: '#6A6AB0', hemi: 1.2, zen: '#2A66C8', hor: '#CFE4F4', fog: '#B8D4EA', elev: 0.6, az: 0.9, exp: 1.3, fogNear: 60, fogFar: 500, cover: 0.2, belly: '#C8D0E4', amb: '#DCDCFF', ambI: 0.5, level: 1.3, bloom: 0.14, rim: 0 },
  deep: { sun: '#4C8CFF', sunI: 0.7, hemiTop: '#2E62D8', hemiBot: '#1A1450', hemi: 0.7, zen: '#0A2058', hor: '#0C2A66', fog: '#0B2358', elev: 1.2, az: 0.4, exp: 1.5, fogNear: 2, fogFar: 26, cover: 0, belly: '#0A1840', amb: '#6E8CFF', ambI: 0.1, level: 1, bloom: 0.45, rim: 0.6 },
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
  shot(1, [0, [0.75, 1.66, 2.5], [0.22, 1.36, -1.05], 47, { ap: 11 }], [ws(4), [0.5, 1.6, 2.1], [0.24, 1.38, -1.05], 46, { ap: 12 }], [1, [0.35, 1.55, 1.75], [0.24, 1.39, -1.05], 46, { ap: 12 }]);
  shot(2, [0, [-0.9, 1.75, 2.9], [0.85, 1.2, -1.4], 54], [ws(14), [-0.5, 1.72, 2.5], [0.95, 1.22, -1.4], 53], [ws(15) + 0.15, [1.75, 1.5, -0.55], [2.2, 1.38, -2.25], 47], [1, [1.85, 1.47, -0.75], [2.2, 1.38, -2.25], 45]);
  shot(3, [0, [-0.9, 1.1, 5.4], [0, 1.5, -1.5], 54, { ap: 8 }], [1, [0.3, 4.6, 10.2], [0, 1.6, -2.5], 56, { ap: 7 }]);
  shot(4, [0, [0.75, 1.55, 2.75], [-0.08, 1.2, -0.9], 48, { ap: 10 }], [1, [-0.45, 1.48, 2.35], [0.0, 1.22, -0.9], 48, { ap: 10 }]);
  shot(5, [0, [-2.7, 1.5, 7.6], [-2.95, 1.12, 0.9], 47], [1, [-2.95, 1.45, 6.9], [-2.95, 1.15, 0.9], 47]);
  shot(6, [0, [-0.9, 2.1, 4.1], [0.7, 1.15, -1.8], 54, { ap: 8 }], [1, [0.2, 1.8, 3.7], [0.83, 1.15, -1.7], 52, { ap: 9 }]);
  shot(7, [0, [0.5, 1.48, 0.35], [0.84, 1.03, -0.98], 42, { ap: 12 }], [1, [0.8, 1.36, -0.38], [0.85, 1.04, -0.98], 40, { ap: 12 }]);
  shot(8, [0, [1.0, 1.45, 4.3], [0.85, 1.22, -1.5], 49, { ap: 9 }], [1, [0.75, 1.45, 3.7], [0.85, 1.22, -1.5], 49, { ap: 9 }]);
  shot(9, [0, [0.6, 1.52, 2.3], [-0.02, 1.3, -1.5], 48, { ap: 11 }], [ws(65), [0.5, 1.5, 2.05], [0.08, 1.31, -1.5], 48, { ap: 11 }], [1, [0.55, 1.48, 1.5], [0.26, 1.33, -1.5], 46, { ap: 12 }]);
  shot(10, [0, [0.75, 1.4, 2.4], [1.2, 1.2, -1.3], 48, { ap: 11 }], [1, [1.05, 1.4, 2.0], [1.22, 1.22, -1.3], 48, { ap: 11 }]);
  shot(11, [0, [-0.7, 1.75, 1.0], [-1.6, 1.2, -3.6], 52], [ws(78), [-1.3, 1.55, 0.0], [-1.78, 1.22, -3.6], 49], [1, [-1.65, 1.5, -0.6], [-1.85, 1.24, -3.7], 48]);
  shot(12, [0, [-0.7, 1.55, 3.9], [-2.75, 0.98, -0.6], 50], [1, [-0.95, 1.45, 3.1], [-2.7, 1.05, -0.8], 50]);
  shot(13, [0, [7.6, 2.0, 8.0], [0.8, 1.5, 4.9], 50], [1, [6.4, 1.8, 7.2], [0.8, 1.55, 4.85], 50]);
  shot(14, [0, [5.6, 1.6, 10.4], [3.3, 1.2, 6.6], 46, { ap: 11 }], [1, [4.5, 1.45, 9.6], [3.2, 1.25, 6.6], 43, { ap: 12 }]);
  shot(15, [0, [-0.95, 1.55, 1.75], [0.05, 1.2, -0.7], 47, { ap: 13, fd: 2.3 }], [1, [0.35, 1.45, 1.65], [0.1, 1.24, -0.7], 46, { ap: 13, fd: 2.0 }]);
  shot(16, [0, [-1.8, 1.1, -1.75], [-2.2, 0.72, -3.9], 46], [1, [-2.05, 0.9, -2.1], [-2.2, 0.66, -3.9], 45]);
  shot(17, [0, [-0.5, 1.45, -1.6], [0, 1.2, -4.1], 48], [1, [0.15, 1.3, -2.2], [0.05, 1.2, -4.1], 46]);
  shot(18, [0, [-13.6, 1.5, 7.9], [-4, 1.35, 7.1], 50, { ap: 6 }], [1, [-12.2, 1.7, 7.8], [-4, 1.4, 7.1], 50, { ap: 6 }]);
  shot(19, [0, [1.5, 7.2, 15], [0, 8.4, 0], 50, { ap: 5 }], [ws(124), [0.5, 7.0, 12], [0, 7.8, 0], 50, { ap: 5 }], [1, [0.2, 5.0, 10.5], [0, 3.6, 0], 52, { ap: 5 }]);
  shot(20, [0, [1.6, 5.2, 8.5], [0.2, 0.2, -1.5], 54, { ap: 7 }], [ws(129), [0.9, 1.15, 3.6], [0.1, 0.15, -0.8], 50, { ap: 9 }], [ws(133) + 0.1, [0.75, 0.55, 1.55], [0.22, 0.1, 0.35], 44, { ap: 10, fd: 1.4 }], [1, [0.95, 0.75, 2.7], [0.2, 0.35, -2.5], 50, { ap: 8, fd: 3 }]);
  shot(21, [0, [0.95, 0.62, 2.6], [0.1, 0.4, -2.2], 50, { ap: 8, fd: 3 }], [ws(147), [0.7, 0.6, 2.0], [0.05, 0.42, -1.6], 48, { ap: 8, fd: 2.4 }], [1, [0.45, 0.6, 1.7], [0.0, 0.42, -1.6], 47, { ap: 8, fd: 2.4 }]);
  shot(22, [0, [-1.9, 3.4, 9.2], [0.1, 1.2, -0.1], 52, { ap: 7 }], [1, [0.35, 1.8, 7.4], [0.12, 1.15, -0.1], 51, { ap: 8 }]);
  shot(23, [0, [0.35, 1.7, 4.5], [0, 1.2, -1.6], 49, { ap: 9, fd: 6.0 }], [1, [-0.05, 1.65, 4.0], [0, 1.22, -1.6], 49, { ap: 9, fd: 5.6 }]);
  shot(24, [0, [0.35, 1.55, 1.2], [0.85, 1.36, -1.6], 45, { ap: 12 }], [1, [0.5, 1.52, 0.65], [0.85, 1.38, -1.6], 43, { ap: 13 }]);
  shot(25, [0, [-0.3, 1.55, 1.3], [-0.85, 1.34, -1.6], 45, { ap: 12 }], [1, [-0.55, 1.5, 0.85], [-0.85, 1.37, -1.6], 45, { ap: 12 }]);
  shot(26, [0, [-0.75, 1.6, 1.7], [-0.25, 1.0, -0.35], 46, { ap: 12 }], [ws(185), [-0.1, 1.4, 1.35], [0.15, 1.05, -0.25], 44, { ap: 12 }], [ws(188), [0.42, 1.24, 0.75], [0.45, 1.1, -0.15], 42, { ap: 12 }], [1, [0.44, 1.2, 0.6], [0.45, 1.11, -0.15], 40, { ap: 12 }]);
  shot(27, [0, [-1.6, 2.5, 7.4], [1.6, 1.2, -0.6], 48, { ap: 8 }], [ws(195), [1.1, 1.75, 5.3], [2.03, 1.15, -0.6], 47, { ap: 8 }], [1, [1.8, 1.65, 4.8], [2.05, 1.16, -0.6], 47, { ap: 9 }]);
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
