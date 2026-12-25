// Who stands where, with which face, at time t. One strong face per phrase, changed on its word and held. Dead still between accents.
import { CharSpec } from './draw';
import { VISITOR, TRIMMER } from './chars';
import { T, V3, shotNo, cutOf, clamp, lerp, sprog, stepNow, stepTop, STEP_W, MOVE, FORK, COUNT, DIAL, ROOM } from './cues';
export type Actor = { id: string; spec: CharSpec; pos: V3; facing: 1 | -1; roll?: number; s?: number; noShadow?: boolean; lie?: boolean; pivot?: number };
type F = Partial<CharSpec>;
const MOOD: Record<string, F> = {
  deadpan: { eyes: 'half', mouth: 'line', brow: 0.05, headRot: 0.1, headDY: 2, look: 0 },
  puzzled: { eyes: 'dot', mouth: 'squiggle', brow: -0.45, headRot: 0.2, headDY: 4, look: 0 },
  worried: { eyes: 'dot', mouth: 'line', brow: -0.45, headRot: 0.14, headDY: 4, look: 0 },
  shock: { eyes: 'ring', mouth: 'open', brow: -0.6, headRot: -0.2, headDY: -4, look: 0, sweat: true },
  alarm: { eyes: 'ring', mouth: 'o', brow: -0.4, headRot: -0.14, headDY: -4, look: 0 },
  gulp: { eyes: 'dot', mouth: 'squiggle', brow: -0.55, headRot: 0.16, headDY: 6, look: 0, sweat: true },
  bliss: { eyes: 'arc', mouth: 'smile', brow: -0.15, headRot: 0.16, headDY: 2, look: 0 },
  beam: { eyes: 'arc', mouth: 'grin', brow: -0.3, headRot: -0.12, headDY: -3, look: 0, blush: true },
  smug: { eyes: 'half', mouth: 'smirk', brow: 0.25, headRot: -0.14, headDY: -2, look: 0.45 },
};
const face = (m: string, extra: F = {}): F => ({ ...MOOD[m], ...extra });
const beats = (t: number, list: [number, string, F?][]): F => { let cur: F = {}; for (const [a, m, x] of list) if (t >= a) cur = face(m, x ?? {}); return cur; };
const ease = (x: number) => { const u = clamp(x); return u * u * (3 - 2 * u); };
const act = (t: number, at: number, wind = 0.3, hit = 0.14) => t < at - wind ? 0 : t < at ? -0.18 * ease((t - (at - wind)) / wind) : -0.18 + 1.18 * (1 - (1 - clamp((t - at) / hit)) ** 3);

export function castAt(t: number, _cam: V3): Actor[] {
  const n = shotNo(t), out: Actor[] = [];
  const add = (base: CharSpec, pos: V3, list: [number, string, F?][], pose: F = {}, o: Partial<Actor> = {}, who = 'you') => {
    const spec = { ...base, ...beats(t, list), ...pose } as CharSpec;
    spec.headDY = (spec.headDY ?? 0) + Math.sin(t * 2.1 + pos[0]);
    out.push({ id: who + '_' + n, pos, facing: 1, spec, s: 0.9, ...o });
  };
  const at = (O: V3) => (x: number, y: number, z: number, list: [number, string, F?][], pose: F = {}, o: Partial<Actor> = {}) => add(VISITOR, [O[0] + x, O[1] + y, O[2] + z], list, pose, o);
  const M = at(MOVE), Fk = at(FORK), D = at(DIAL), R = at(ROOM);
  const trim = (x: number, z: number, list: [number, string, F?][], pose: F = {}) => add(TRIMMER, [FORK[0] + x, 0, z], list, pose, {}, 'lab');
  const up = (a: number) => ({ armL: 0.3 + 2.0 * act(t, a), armR: 0.3 + 2.0 * act(t, a) });
  const point = (a: number) => ({ armR: 0.3 + 1.5 * act(t, a) });
  const pointL = (a: number) => ({ armL: 0.3 + 1.5 * act(t, a) });
  switch (n) {
    case 2: M(1.0, 0, 1.0, [[0, 'puzzled', { look: 0.7 }], [T.thirty, 'alarm', { look: 0.7 }]]); break;
    case 3: { // drops in from above and lands with a squash
      const u = clamp((t - T.shrink + 0.05) / 0.6), y = 5 * (1 - u * u), land = t > T.shrink + 0.55 ? Math.exp(-(t - T.shrink - 0.55) * 7) : 0;
      M(0, y, 0.6, [[0, 'alarm'], [T.climb, 'beam']], { ...up(T.imagine), sq: -0.16 * land }); break; }
    case 4: M(t < T.chip ? 0.05 : t < T.can - 0.15 ? 2.15 : 0.9, 0, t < T.chip ? -0.6 : t < T.can - 0.15 ? -1.9 : 0.4, [[0, 'smug', { look: -0.7 }], [T.chip, 'puzzled', { look: -0.6 }], [T.can - 0.15, 'beam', { look: 0.7 }]], t < T.chip ? pointL(T.battery) : t < T.can - 0.15 ? pointL(T.chip) : point(T.can)); break;
    case 5: M(0.7, 0, 0.5, [[0, 'deadpan', { look: 0.7 }], [T.there, 'alarm', { look: 0.7 }], [T.tuning, 'beam', { look: 0.7 }]], point(T.open), { s: 0.8 }); break;
    case 6: Fk(1.7, 0, 1.2, [[0, 'alarm', { look: -0.7 }], [T.tuning + 0.5, 'beam', { look: -0.6 }]], pointL(T.tuning)); break;
    case 7: Fk(1.9, 0, 1.2, [[0, 'deadpan', { look: -0.6 }], [T.strange, 'puzzled', { look: -0.7 }]]); break;
    case 8: Fk(1.5, 0, 1.2, [[0, 'smug', { look: -0.6 }], [T.zap, 'alarm', { look: -0.7 }], [T.bends, 'shock', { look: -0.7 }]], up(T.zap)); break;
    case 9: Fk(1.35, 0, 1.2, [[0, 'worried', { look: -0.6 }], [T.back, 'alarm', { look: -0.6 }], [T.makes, 'beam', { look: -0.8 }]], pointL(T.makes)); break;
    case 10: Fk(1.25, 0, 1.4, [[0, 'deadpan', { look: -0.7 }], [T.swings, 'bliss'], [T.answers, 'puzzled', { look: -0.7 }], [T.again, 'beam']], point(T.pushes)); break;
    case 11: Fk(1.75, 0, 0.9, [[0, 'smug', { look: -0.6 }], [T.hates, 'shock', { look: -0.6 }], [T.other, 'gulp', { look: -0.6 }]], pointL(T.hates - 0.15), { roll: -0.22 * sprog(t, T.hates + 0.25, T.hates + 0.4) * (1 - sprog(t, T.other + 0.1, T.other + 0.4)) }); break;
    case 12: trim(-1.55, 1.3, [[0, 'deadpan', { look: 0.7 }], [T.shape, 'puzzled', { look: 0.8 }]], point(T.shape)); break;
    case 13: trim(-1.55, 1.3, [[0, 'smug', { look: 0.7 }], [T.laser, 'alarm', { look: 0.8 }], [T.laser + 0.8, 'deadpan', { look: 0.8 }]], point(T.factory)); break;
    case 14: trim(-1.55, 1.3, [[0, 'deadpan', { look: 0.7 }], [T.eight, 'beam']], up(T.eight)); break;
    case 15: D(-1.6, 0, 2.6, [[0, 'puzzled', { look: 0.6 }], [T.no, 'alarm', { look: 0.6 }], [T.move, 'shock', { look: 0.6 }], [T.fast + 0.3, 'deadpan']], up(T.move), { s: 1.2 }); break;
    case 16: add(VISITOR, [COUNT[0] - 0.1, stepTop(0), 0.3], [[0, 'deadpan'], [T.cuts, 'alarm'], [T.halfagain, 'beam']], up(T.half), { s: 0.9 }); break;
    case 17: case 18: case 19: case 20: {
      const k = stepNow(t), i = Math.floor(k), u = k - i;   // a hop from step to step
      const y = u > 0.001 && i < 15 ? lerp(stepTop(i), stepTop(i + 1), u) + Math.sin(Math.PI * u) * (n === 18 ? 0.25 : 0.55) : stepTop(Math.round(k));
      add(VISITOR, [COUNT[0] + k * STEP_W - (n === 20 ? 0.05 : 0), y, 0.3], [[0, 'deadpan'], [T.sixteen, 'beam'], [T.doit, 'alarm'], [T.one, 'beam'], [T.pulse, 'bliss']], n === 19 ? up(T.one) : n === 20 ? point(T.everysec) : {}); break; }
    case 21: M(1.2, 0, 1.0, [[0, 'deadpan', { look: -0.7 }], [T.coil, 'puzzled', { look: -0.7 }], [T.flips, 'alarm', { look: -0.7 }]], pointL(T.coil), { s: 0.85 }); break;
    case 23: D(-0.6, 0, -1.2, [[0, 'deadpan', { look: 0.7 }], [T.jumps, 'alarm', { look: 0.7 }], [T.tick + 0.3, 'beam']], up(T.tick), { s: 1.1 }); break;
    case 24: Fk(1.9, 0, 1.3, [[0, 'puzzled', { look: -0.6 }], [T.pumped, 'gulp'], [T.slows, 'bliss', { look: -0.6 }]], up(T.pumped)); break;
    case 25: R(0, 0, 1.4, [[0, 'deadpan', { look: -0.7 }], [T.month, 'beam', { look: -0.7 }]], pointL(T.drifts), { s: 0.95 }); break;
    case 26: R(0, 0, 1.4, [[0, 'puzzled', { look: 0.7 }], [T.days, 'smug', { look: 0.7 }]], point(T.mech), { s: 0.95 }); break;
    case 27: D(-1.5, 0, 2.4, [[0, 'puzzled'], [T.feel, 'deadpan', { look: 0.6 }]], {}, { s: 1.2 }); break;
    case 28: D(-1.5, 0, 2.4, [[0, 'smug', { look: 0.6 }], [T.counts2, 'bliss'], [T.well, 'beam']], up(T.well), { s: 1.2 }); break;
  }
  return out;
}
