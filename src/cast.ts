// Who stands where, with which face, at time t. ACTING.md: one strong face per phrase, changed on its word and held, with a head tilt.
// LOOK_MOTION.md: dead still between accents. Ids carry the shot number so the motion filter never blends across a cut. Nobody speaks on screen.
import { CharSpec, FEET, PX } from './draw';
import { YOU, LADY } from './chars';
import { T, V3, shotNo, clamp, sprog, ws, groundAt } from './cues';
export type Actor = { id: string; spec: CharSpec; pos: V3; facing: 1 | -1; roll?: number; s?: number; noShadow?: boolean; lie?: boolean; pivot?: number; };
type F = Partial<CharSpec>;
const MOOD: Record<string, F> = {
  deadpan: { eyes: 'half', mouth: 'line', brow: 0.05, headRot: 0.12, headDY: 2, look: 0 },
  puzzled: { eyes: 'dot', mouth: 'squiggle', brow: -0.45, headRot: 0.2, headDY: 4, look: 0 },
  worried: { eyes: 'dot', mouth: 'line', brow: -0.45, headRot: 0.14, headDY: 4, look: 0 },
  shock: { eyes: 'ring', mouth: 'open', brow: -0.6, headRot: -0.2, headDY: -4, look: 0, sweat: true },
  alarm: { eyes: 'ring', mouth: 'o', brow: -0.4, headRot: -0.14, headDY: -4, look: 0 },
  gulp: { eyes: 'dot', mouth: 'squiggle', brow: -0.55, headRot: 0.16, headDY: 6, look: 0, sweat: true },
  cross: { eyes: 'half', mouth: 'teeth', brow: 0.6, headRot: -0.18, headDY: 3, look: 0 },
  scowl: { eyes: 'half', mouth: 'squiggle', brow: 0.6, headRot: 0.16, headDY: 5, look: 0 },
  bliss: { eyes: 'arc', mouth: 'smile', brow: -0.15, headRot: 0.18, headDY: 2, look: 0 },
  beam: { eyes: 'arc', mouth: 'grin', brow: -0.3, headRot: -0.14, headDY: -3, look: 0, blush: true },
  smug: { eyes: 'half', mouth: 'smirk', brow: 0.25, headRot: -0.16, headDY: -2, look: 0.45 },
  sad: { eyes: 'half', mouth: 'line', brow: -0.55, headRot: 0.24, headDY: 8, look: 0 },
  suspicious: { eyes: 'dot', mouth: 'line', brow: 0.2, headRot: -0.1, headDY: 0, look: 0.8 },
};
const face = (m: string, extra: F = {}): F => ({ ...MOOD[m], ...extra });
// breathing only: a 1 px rise every ~3 s, nothing else (LOOK_MOTION rule 1)
const life = (t: number, ph: number, k = 1): F => ({ __life: true, headDY: k * 1.0 * Math.sin(t * 2.1 + ph) } as F);
const mix = (base: CharSpec, ...fs: F[]): CharSpec => {
  const out = { ...base } as Record<string, unknown>;
  const adds: F[] = [];
  for (const f of fs) { if ((f as Record<string, unknown>).__life) { adds.push(f); continue; } for (const [k, v] of Object.entries(f)) out[k] = v; }
  for (const f of adds) for (const [k, v] of Object.entries(f)) if (k !== '__life') out[k] = ((out[k] as number | undefined) ?? 0) + (v as number);
  return out as CharSpec;
};
// the face that is current at t: [start time, mood, extra]
const beats = (t: number, list: [number, string, F?][]): F => { let cur: F = {}; for (const [a, m, x] of list) if (t >= a) cur = face(m, x ?? {}); return cur; };
const ease = (x: number) => { const u = clamp(x); return u * u * (3 - 2 * u); };
// act(t, at, wind, hit): an eased wind-up back to -0.18 over `wind` s ending at `at`, then a fast eased-out move to 1 in `hit` s
const act = (t: number, at: number, wind = 0.3, hit = 0.14) => t < at - wind ? 0 : t < at ? -0.18 * ease((t - (at - wind)) / wind) : -0.18 + 1.18 * (1 - (1 - clamp((t - at) / hit)) ** 3);

// where a card's mitten is in the world (the limb maths of draw.ts: shoulders at body x 90/166, y 220, arm 80 px; body x 128 is
// the card centre line, FEET the soles), on the card that faces the camera
export const handWorld = (a: Actor, cam: V3, side: 'L' | 'R', fwd = 0.03): V3 => {
  const sp = a.spec as unknown as { armL: number; armR: number; bodyY?: number };
  const [hx, hy] = side === 'L' ? [90 + Math.sin(-sp.armL) * 80, 220 + Math.cos(-sp.armL) * 80 + (sp.bodyY ?? 0)] : [166 + Math.sin(sp.armR) * 80, 220 + Math.cos(sp.armR) * 80 + (sp.bodyY ?? 0)];
  const yaw = Math.atan2(cam[0] - a.pos[0], cam[2] - a.pos[2]); const s = a.s ?? 1;
  const right = ((hx - 128) / PX) * s, up = ((FEET - hy) / PX) * s;
  return [a.pos[0] + Math.cos(yaw) * right + Math.sin(yaw) * fwd, a.pos[1] + up, a.pos[2] - Math.sin(yaw) * right + Math.cos(yaw) * fwd];
};


// a repeated short shake of a raised hand: n quick accents, each a 3-frame move, then still
const shakes = (t: number, times: number[]) => times.reduce((v, a, i) => v + (i % 2 ? -1 : 1) * 0.22 * ease((t - a) / 0.1) * (1 - ease((t - a - 0.13) / 0.1)), 0);
export function castAt(t: number, _cam: V3): Actor[] {
  const n = shotNo(t), out: Actor[] = [];
  const add = (who: string, base: CharSpec, x: number, z: number, list: [number, string, F?][], pose: F = {}, o: Partial<Actor> = {}) =>
    out.push({ id: who + '_' + n, pos: [x, groundAt(n, x, z, t), z], facing: 1, spec: mix(base, beats(t, list), pose, life(t, who.charCodeAt(0) + x)), ...o });
  switch (n) {
    case 1: add('you', YOU, 0.42, -1.05, [[0, 'deadpan', { look: -0.6 }], [T.switches, 'puzzled', { look: -0.6, headRot: -0.14 }]], { armL: 0.5 }); break;
    case 2: add('you', YOU, 0.42, -1.05, [[0, 'suspicious', { look: -0.8 }], [T.seen, 'alarm', { look: -0.5, headRot: 0.16 }]], { armL: 0.4 + 0.9 * act(t, T.seen + 0.1, 0.2, 0.14), bendL: 26 }); break;
    case 3: add('you', t < T.six ? YOU : { ...YOU, mustache: true, beard: '#B4B0BE', beardStyle: 'full' } as CharSpec, 0.3, -1.05, [[0, 'smug', { look: 0.3 }], [T.six, 'sad', { look: 0, headRot: 0.2 }]], { armR: 0.7 + shakes(t, [ws(13), ws(14), ws(15), ws(16)]), bendR: 26 }); break;
    case 4: { const s = 0.45 * Math.pow(0.16, sprog(t, T.shrink - 0.1, T.shrink + 0.42)); add('you', YOU, -0.12, -0.08, [[0, 'smug', { look: 0.3 }], [T.shrink, 'shock']], { armL: 0.4 + 1.5 * act(t, T.shrink + 0.1, 0.2, 0.14), armR: 0.4 + 1.5 * act(t, T.shrink + 0.1, 0.2, 0.14) }, { s }); break; }
    case 6: add('you', YOU, 1.06, -3.1, [[0, 'puzzled', { look: 0.7 }], [T.nail, 'alarm', { look: 0.8 }]], { armR: 0.5 + 0.8 * act(t, T.square, 0.3, 0.16), bendR: 22 }, { s: 0.42 }); break;
    case 7: add('you', YOU, -0.45, -0.6, [[0, 'shock', { look: 0.5, headRot: 0.14 }], [T.wider - 0.3, 'worried', { look: 0.8, headRot: 0.18, headDY: -4 }]], { armR: 0.4 + 0.9 * act(t, T.wider, 0.3, 0.16), bendR: 22 }); break;
    case 8: add('you', YOU, -0.8, -0.8, [[0, 'worried', { look: 0.8 }], [T.million, 'shock', { look: 0.7, headRot: 0.16 }]], { armL: 0.4 + 0.7 * act(t, T.million + 0.15, 0.2, 0.14), lean: 0.1 }); break;
    case 9: case 10: case 12: add('you', YOU, 0, n === 9 ? 0.32 : 0, n === 9 ? [[0, 'smug', { look: 0.2 }], [T.goin, 'suspicious', { look: 0.6, headDY: 5 }]] : n === 10 ? [[0, 'puzzled', { look: 0.7 }], [T.wires2, 'deadpan', { look: -0.7, headRot: -0.14 }]] : [[0, 'scowl', { look: 0 }], [ws(85), 'sad', { headRot: -0.2 }]],
      { armL: 0.55, armR: n === 12 ? 0.5 + 0.9 * act(t, T.not + 0.1, 0.2, 0.14) : 0.55 }); break;
    case 11: add('you', YOU, 0, 0, [[0, 'worried', { look: 0.5 }]], { armL: 1.8, armR: 1.8 }); break;
    case 13: add('lady', LADY, 0.15, -1.05, [[0, 'deadpan', { look: 0.6 }], [T.picks + 0.1, 'bliss', { headRot: 0.16 }]], { propR: t > T.picks + 0.12 ? 'phone' : undefined, armR: 0.45 + 0.85 * act(t, T.picks + 0.12, 0.35, 0.18), bendR: 30 } as F); break;
    case 14: add('you', YOU, 1.2, 1.1, [[0, 'worried', { look: -0.5 }], [T.lights, 'shock', { look: -0.6, headRot: 0.16 }]], { armL: 0.4 + 1.3 * act(t, T.lights + 0.3, 0.2, 0.14), armR: 0.4 + 1.3 * act(t, T.lights + 0.3, 0.2, 0.14) }); break;
    case 16: case 17: add('you', YOU, 1.2, -1.5, n === 16 ? [[0, 'puzzled', { look: -0.7 }]] : [[0, 'alarm', { look: -0.6 }], [T.no, 'scowl', { look: -0.6 }], [T.yes, 'beam', { headRot: 0.16 }], [T.no2, 'cross', { look: -0.6 }], [T.yes2, 'beam', { headRot: 0.18 }]], { armL: 0.45, armR: 0.4 }); break;
    case 18: add('you', YOU, 1.2, 0.9, [[0, 'smug', { look: -0.5 }], [T.transistor, 'beam', { headRot: 0.16 }]], { armL: 0.45 + 1.0 * act(t, T.one, 0.3, 0.16), bendL: 22 }); break;
    case 19: add('you', YOU, 0.35, -0.5, [[0, 'cross', { look: -0.7, headDY: 5 }], [T.hand - 0.1, 'sad', { look: -0.3, headRot: 0.2 }]], { armL: 0.75 + shakes(t, [ws(134), ws(136), ws(138)]), bendL: 20, armR: 0.5, lean: -0.08 }); break;
    case 20: add('you', YOU, 1.05, -2.3, [[0, 'suspicious', { look: -0.8 }], [T.light, 'alarm', { look: -0.8, headRot: 0.14 }]], { armR: 0.4 }); break;
    case 23: add('you', YOU, 0, 0.6, [[0, 'puzzled', { look: 0.5 }], [T.appear, 'shock', { look: 0.3, headRot: 0.16 }]], { armL: 0.4 + 1.4 * act(t, T.appear + 0.25, 0.2, 0.14), armR: 0.4 + 1.4 * act(t, T.appear + 0.25, 0.2, 0.14) }); break;
    case 24: case 25: add('you', YOU, 0, 1.9, n === 24 ? [[0, 'scowl', { look: 0.6 }]] : [[0, 'alarm', { look: 0.4 }], [T.edge, 'beam', { headRot: -0.16 }]], n === 24 ? { armL: 0.6, armR: 0.6 } : { armL: 0.5 + 1.5 * act(t, T.stood, 0.25, 0.14), armR: 0.5 + 1.5 * act(t, T.stood, 0.25, 0.14) }); break;
    case 26: add('you', YOU, 0, 0.6, [[0, 'beam', { headRot: 0.12 }]], { armR: 1.9, bendR: 20 }); break;
    case 27: add('you', YOU, 0.42, -1.05, [[0, 'deadpan', { look: -0.6 }]], { propR: 'mug', armR: 1.15, bendR: 46, armL: 0.4 }); break;
  }
  return out;
}
