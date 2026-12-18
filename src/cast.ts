// Who stands where, with which face, at time t. ACTING.md: one strong face per phrase, changed on its word and held, with a head tilt.
// LOOK_MOTION.md: dead still between accents. Ids carry the shot number so the motion filter never blends across a cut. Nobody speaks on screen.
import { CharSpec, FEET, PX } from './draw';
import { YOU, GREG, CLERK, BOSS, DRIVER, LADY, KID, DAD } from './chars';
import { T, V3, shotNo, clamp, lerp, ws, groundY, setOf } from './cues';
export type Actor = { id: string; spec: CharSpec; pos: V3; facing: 1 | -1; roll?: number; s?: number; noShadow?: boolean; lie?: boolean; pivot?: number; router?: 'L' | 'R' };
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
  const n = shotNo(t), set = setOf(n), out: Actor[] = [];
  const add = (who: string, base: CharSpec, x: number, z: number, list: [number, string, F?][], pose: F = {}, o: Partial<Actor> = {}) =>
    out.push({ id: who + '_' + n, pos: [x, groundY(set, x, z), z], facing: 1, spec: mix(base, beats(t, list), pose, life(t, who.charCodeAt(0) + x)), ...o });
  switch (n) {
    case 1: add('you', YOU, 0.02, -1.05, [[0, 'scowl', { look: 0.7 }], [ws(4), 'shock', { look: 0.6, headRot: -0.16 }]],
      { armR: 2.05 + shakes(t, [0.35, 0.6]), bendR: 26, armL: 0.35 + 1.5 * act(t, ws(4) + 0.4, 0.2, 0.14) }, { router: 'R' }); break;
    case 2: { const hits = [ws(12), ws(14), ws(15)]; const k = hits.reduce((v, h) => v + Math.max(0, act(t, h, 0.2, 0.1)) * (1 - ease((t - h - 0.22) / 0.12)), 0);
      add('you', YOU, 0.45, -1.05, [[0, 'cross', { look: -0.4 }], [ws(14), 'scowl', { look: -0.3 }]], { armL: 0.9 + 0.5 * (1 - k) , bendL: 24, armR: 0.5, lean: -0.05 * k }); break; }
    case 3: { const sh = (p: number) => shakes(t, [0, 1, 2, 3, 4, 5].map((k) => ws(17) + p + k * 0.23));
      const up = (p: number, side: 'L' | 'R'): F => side === 'R' ? { armR: 2.35 + sh(p), bendR: 22, armL: 0.5 } : { armL: 2.35 + sh(p), bendL: 22, armR: 0.5 };
      add('you', YOU, -1.15, 0.9, [[0, 'cross', { look: -0.4 }]], up(0, 'L'), { router: 'L' });
      add('greg', GREG, 1.2, 0.3, [[0, 'scowl', { look: 0.5 }]], up(0.07, 'R'), { router: 'R' });
      add('lady', LADY, -1.9, -2.1, [[0, 'worried', { look: 0.5 }]], up(0.12, 'R'), { router: 'R' });
      add('dad', DAD, 2.35, -2.4, [[0, 'cross', { look: -0.5 }]], up(0.03, 'L'), { router: 'L' });
      add('kid', KID, 0.1, 2.5, [[0, 'puzzled', { look: 0.4 }]], up(0.1, 'R'), { router: 'R', s: 0.72 }); break; }
    case 4: add('you', YOU, 0.22, -1.05, [[0, 'deadpan', { look: -0.5 }], [T.lovely, 'bliss'], [ws(29), 'smug', { look: -0.6 }]], { propR: 'mug', armR: 1.15 + 0.25 * act(t, ws(29), 0.25, 0.16), bendR: 46, armL: 0.35, lean: 0.05 }); break;
    case 5: add('boss', BOSS, -2.45, 2.2, [[0, 'suspicious', { look: 0.9 }], [ws(35), 'cross', { look: -0.9 }]], { propR: 'telescope', armR: 1.5 + 0.35 * act(t, ws(35), 0.2, 0.14), bendR: 34, armL: 0.5 });
      add('you', YOU, -3.95, -0.5, [[0, 'smug', { look: 0.8 }], [ws(35), 'alarm', { look: 0.7 }]], {}); break;
    case 6: add('you', YOU, 0.0, -1.5, [[0, 'bliss', { headRot: 0.1 }]], { armR: 1.0, bendR: 24 }); add('clerk', CLERK, 1.72, -1.8, [[0, 'smug', { look: -0.6 }]], { armL: 0.5 }); break;
    case 7: break;
    case 8: add('you', YOU, 0.0, -1.5, [[0, 'worried', { look: 0.6, headDY: 6 }], [T.never, 'deadpan', { look: 0.8, headRot: -0.14 }]], { armR: 0.4 }); add('clerk', CLERK, 1.72, -1.6, [[0, 'worried', { look: -0.6, headRot: -0.14 }], [ws(57), 'deadpan', { look: -0.8, headRot: 0.16 }]], { armL: 0.4 }); break;
    case 9: add('you', YOU, 0.05, -1.5, [[0, 'smug', { look: 0.3, headRot: -0.18 }], [T.cant, 'shock', { look: 0.5, headRot: 0.2 }], [ws(67), 'sad', { look: 0.7 }]], { armL: 1.5 - 0.75 * ease((t - ws(65) - 0.35) / 0.2), bendL: 24, armR: 0.5 }); break;
    case 10: add('clerk', CLERK, 1.72, -1.7, [[0, 'deadpan', { look: -0.2 }], [ws(69), 'smug', { look: -0.3 }]], { armL: 0.55 }); break;
    case 11: add('you', YOU, -1.42, -3.15, [[0, 'worried', { look: -0.8, headRot: -0.1 }], [ws(77), 'alarm', { look: -0.8 }], [ws(79), 'sad', { look: -0.6 }]], { armL: 0.75, bendL: 26 });
      add('lady', LADY, -0.5, -3.0, [[0, 'deadpan', { look: -0.6 }], [ws(79), 'scowl', { look: -0.6 }]]); break;
    case 12: add('lady', LADY, -2.47, -0.9, [[0, 'suspicious', { look: 0.6 }], [T.thin, 'cross', { look: 0.4 }]], { armL: 1.45, bendL: 16 });
      add('dad', DAD, -2.0, -2.6, [[0, 'worried', { look: -0.7 }], [T.thin, 'sad', { look: -0.6 }]], { armL: 0.6 }); break;
    case 13: add('driver', DRIVER, 2.5, 4.35, [[0, 'smug', { look: -0.6 }]], { armL: 1.5, bendL: 14 }); break;
    case 14: add('driver', DRIVER, 3.15, 6.6, [[0, 'puzzled', { look: -0.2 }], [ws(96), 'gulp', { look: 0.6 }]], { armL: 0.95, armR: 0.95, bendL: 26, bendR: 26 }); break;
    case 15: add('you', YOU, 0.1, -1.05, [[0, 'sad', { look: -0.3 }], [ws(104), 'puzzled', { look: 0.3, headRot: -0.16 }]], { armL: 0.6, armR: 0.6 }); break;
    case 22: add('you', YOU, -1.15, 0.2, [[0, 'worried', { look: 0.5 }], [ws(157), 'bliss', { headRot: -0.16 }]], { armR: 0.3 + 1.0 * act(t, ws(157), 0.3, 0.16), bendR: 24 });
      add('lady', LADY, -0.42, -1.15, [[0, 'smug', { look: 0.6 }]], { armL: 0.5 });
      add('kid', KID, 0.42, 0.05, [[0, 'beam', { headRot: 0.12 }]], { armR: 2.5, bendR: 18 }, { s: 0.72 });
      add('dad', DAD, 2.05, 0.1, [[0, 'deadpan', { look: -0.6 }], [ws(158), 'beam']], { armR: 0.4 + 1.1 * act(t, ws(158), 0.3, 0.16), bendR: 14 });
      add('driver', DRIVER, 1.1, -0.6, [[0, 'worried', { look: 0.8, headRot: -0.12 }], [ws(158), 'beam', { headRot: 0.14 }]], { armL: 0.45 }); break;
    case 23: case 24: case 25: {
      const sw = act(t, T.batteries, 0.3, 0.18), give = n === 23 ? 1.05 + 0.15 * sw : 0.5;
      if (n !== 25) add('greg', GREG, 0.85, -1.6, n === 23 ? [[0, 'deadpan', { look: -0.6 }], [T.batteries, 'bliss', { headRot: -0.12 }]] : [[0, 'suspicious', { look: -0.5 }], [T.greg, 'beam', { headRot: 0.16 }]],
        { armL: n === 23 ? give : 0.4, bendL: 20, armR: n === 24 ? 0.4 + 2.0 * act(t, T.greg + 0.12, 0.25, 0.16) + shakes(t, [T.greg + 0.4]) : 0.35, bendR: 22 });
      if (n !== 24) add('you', YOU, -0.85, -1.6, n === 23 ? [[0, 'suspicious', { look: 0.7 }], [ws(165), 'smug', { look: 0.6 }]] : [[0, 'bliss', { headRot: 0.12 }], [T.nine, 'shock', { look: 0.4 }], [we2(177), 'gulp', { look: 0 }]],
        { armR: n === 23 ? give : 0.4, bendR: 20, armL: n === 25 ? 0.35 + 0.9 * act(t, T.nine + 0.3, 0.2, 0.14) : 0.35 }); break; }
    case 27: add('you', YOU, 1.3, -1.25, [[0, 'beam', { headRot: 0.12 }], [ws(196), 'bliss', { headRot: -0.16 }]], { propL: 'none', propR: 'mug', armR: 1.1, bendR: 40 });
      add('greg', GREG, 2.75, -1.25, [[0, 'bliss', { look: -0.4, headRot: -0.12 }], [ws(196), 'beam', { headRot: 0.16 }]], { armL: 0.9, bendL: 24 }); break;
  }
  return out;
}
const we2 = (i: number) => ws(i) + 0.22;
