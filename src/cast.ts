// Who stands where, with which face, at time t. ACTING.md: one strong face per phrase, changed on its word and held, with a head tilt.
// LOOK_MOTION.md: dead still between accents. Ids carry the shot number so the motion filter never blends across a cut. Nobody speaks on screen.
import { CharSpec, FEET, PX } from './draw';
import { YOU, GENIUS } from './chars';
import { T, V3, shotNo, clamp, ws, GEN_X, laneZ, YOU_AT, FORK } from './cues';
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


export function castAt(t: number, _cam: V3): Actor[] {
  const n = shotNo(t), out: Actor[] = [];
  const add = (who: string, base: CharSpec, pos: V3, list: [number, string, F?][], pose: F = {}, o: Partial<Actor> = {}) =>
    out.push({ id: who + '_' + n, pos, facing: 1, spec: mix(base, beats(t, list), pose, life(t, who.charCodeAt(0) + pos[0] + pos[2])), ...o });
  // the eight geniuses stand along the left edge, one per lane of the grid, looking at their lane
  const geniuses = (list: [number, string, F?][], only?: number[], pose: (k: number) => F = () => ({ armL: 0.4 })) => {
    for (let k = 0; k < 8; k++) { if (only && !only.includes(k)) continue; const off = (k * 0.037) % 0.2; add('gen' + k, GENIUS[k], [GEN_X, 0, laneZ(k)], list.map(([a, m, x]) => [a + off, m, x] as [number, string, F?]), pose(k), { s: 0.95, facing: 1 }); }
  };
  switch (n) {
    // the hook: the geniuses, smug
    case 2: geniuses([[0, 'smug', { look: 0.6 }]]); break;
    case 3: geniuses([[0, 'smug', { look: 0.6 }]]); break;
    // you, at the edge of the grid
    case 4: add('you', YOU, YOU_AT, [[0, 'deadpan', { look: 0.7 }], [T.multiply - 0.6, 'smug', { look: 0.7, headRot: 0.16 }]], { armL: 0.4 }, { s: 0.8, facing: 1 }); break;
    // hire the geniuses: you wave a hand along the row
    case 7: geniuses([[0, 'deadpan', { look: 0.4 }], [T.eight + 0.1, 'smug', { look: 0.4 }]]);
      add('you', YOU, [-12.7, 0, 17.3], [[0, 'smug', { look: -0.5 }]], { armL: 0.4, armR: 0.4 + 1.2 * act(t, T.hire + 0.05, 0.3, 0.14) }, { s: 0.8, facing: -1 }); break;
    case 8: geniuses([[0, 'smug', { look: 0.7 }], [T.eight + 0.9, 'beam', { look: 0.7 }]], [2, 3, 4]); break;
    // one cell at a time: the smugness wears off as the grid waits
    case 9: geniuses([[0, 'smug', { look: 0.7 }], [T.slow + 0.9, 'puzzled', { look: 0.7 }]]); break;
    case 10: geniuses([[0, 'worried', { look: 0.7 }]], [2, 3, 4]); break;
    case 11: geniuses([[0, 'sad', { look: 0.7 }], [T.waits + 0.5, 'gulp', { look: 0.7 }]]); break;
    // one morning: you notice
    case 12: add('you', YOU, YOU_AT, [[0, 'puzzled', { look: 0.7 }], [T.notice, 'alarm', { look: 0.7, headRot: -0.1 }], [T.nocell - 0.05, 'smug', { look: 0.7, headRot: 0.16 }]], { armL: 0.4 }, { s: 0.8, facing: 1 }); break;
    // sixteen thousand workers stand up: the geniuses watch
    case 14: geniuses([[0, 'sad', { look: 0.6 }], [T.sixteen + 0.4, 'shock', { look: 0.6 }]]); break;
    case 17: geniuses([[0, 'shock', { look: 0.6 }], [T.beat + 0.1, 'alarm', { look: 0.6 }]]); break;
    // the fork: one genius gets it done
    case 21: add('gen1', GENIUS[1], [FORK[0] + 1.5, 0, FORK[2] + 0.3], [[0, 'smug', { look: 0.6 }]], { armL: 0.4, armR: 0.4 + 1.1 * act(t, T.useless - 0.5, 0.3, 0.14) }, { s: 0.95, facing: 1 }); break;
    // the end
    case 22: geniuses([[0, 'scowl', { look: 0.6 }], [T.end + 0.9, 'sad', { look: 0.6 }]]); break;
    case 23: geniuses([[0, 'sad', { look: 0.6 }]]); add('you', YOU, YOU_AT, [[0, 'smug', { look: 0.7 }], [T.easy, 'beam', { look: 0.7, headRot: 0.14 }]], { armL: 0.4 }, { s: 0.8, facing: 1 }); break;
  }
  return out;
}
