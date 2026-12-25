// A posed cover shot worked out from a frame of the film, so a thumb.ts only says what differs from it.
// Screen positions are shares of the 1080x1920 picture, x from the left and y from the top.
type V3 = [number, number, number];
type Cam = { p: V3; l: V3; f: number; r: number; fd: number; ap: number };

const MOOD = {
  shock: { eyes: 'ring', mouth: 'open', brow: -0.6, headRot: -0.12, headDY: -4, sweat: true },
  wow: { eyes: 'ring', mouth: 'o', brow: -0.5, headRot: -0.1, headDY: -4 },
  puzzled: { eyes: 'dot', mouth: 'squiggle', brow: -0.5, headRot: 0.16, headDY: 2 },
  gulp: { eyes: 'dot', mouth: 'squiggle', brow: -0.55, headRot: 0.12, headDY: 4, sweat: true },
  beam: { eyes: 'arc', mouth: 'grin', brow: -0.3, headRot: -0.1, headDY: -3, blush: true },
  smug: { eyes: 'half', mouth: 'smirk', brow: 0.25, headRot: -0.12, headDY: -2 },
};

export type Pose = {
  frame: number;
  zoom?: number;                 // 1.5 makes the set half as big again
  dx?: number; dy?: number;      // moves the set right / down, as shares of the picture
  face?: [number, number, number] | null; // centre x, y and width of the character's face; null hides the cast
  mood?: keyof typeof MOOD;
  arms?: [number, number];
  who?: number;                  // which of the frame's actors
  from?: number;                 // take the actor from this frame instead
  keep?: boolean;                // leave the film's other actors where they are
  near?: number;                 // the character's distance, as a share of the camera-to-target distance
  cam?: Partial<Cam>;
  pal?: Record<string, unknown>;
  spec?: Record<string, unknown>;
};

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (...v: V3[]): V3 => v.reduce((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const len = (a: V3) => Math.hypot(...a);
const norm = (a: V3) => mul(a, 1 / (len(a) || 1));
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const ASPECT = 1080 / 1920;
const basis = (c: Cam) => {
  const fwd = norm(sub(c.l, c.p));
  const right = norm(cross(fwd, Math.abs(fwd[1]) > 0.999 ? [0, 0, -1] : [0, 1, 0]));
  return { fwd, right, up: cross(right, fwd), tan: Math.tan((c.f * Math.PI) / 360), dist: len(sub(c.l, c.p)) };
};

export const pose = (o: Pose) => ({
  frame: o.frame,
  pal: o.pal,
  cam: (film: Cam): Cam => {
    const f = (2 * Math.atan(Math.tan((film.f * Math.PI) / 360) / (o.zoom ?? 1)) * 180) / Math.PI;
    const { right, up, tan, dist } = basis({ ...film, f });
    const l = add(film.l, mul(up, (o.dy ?? 0) * 2 * tan * dist), mul(right, -(o.dx ?? 0) * 2 * tan * ASPECT * dist));
    return { ...film, l, f, r: 0, ap: film.ap * 0.3, ...o.cam };
  },
  cast: (film: any[], cam: Cam, at: (t: number, p: V3) => any[]): any[] => {
    if (o.face === null) return [];
    const source = o.from === undefined ? film : at(o.from / 30, cam.p);
    const a = source[o.who ?? 0];
    if (!a) return film;
    const [fx, fy, fw] = o.face ?? [0.27, 0.69, 0.36];
    const { fwd, right, up, tan, dist } = basis(cam);
    const d = (o.near ?? 0.55) * dist;
    const head = add(cam.p, mul(fwd, d), mul(right, (2 * fx - 1) * d * tan * ASPECT), mul(up, (1 - 2 * fy) * d * tan));
    const s = (fw * 2 * d * tan * ASPECT) / 0.78;
    const hero = {
      ...a, pos: add(head, [0, -1.1 * s, 0]), s, roll: 0, lie: false, noShadow: true, pivot: undefined,
      facing: fx < 0.5 ? 1 : -1,
      spec: { ...a.spec, lean: 0, headDX: 0, look: 0, sweat: false, blush: false, ...MOOD[o.mood ?? 'shock'], armL: o.arms?.[0] ?? 2.0, armR: o.arms?.[1] ?? 2.0, bendL: 0, bendR: 0, ...o.spec },
    };
    return o.keep ? [...film.filter((x) => x.id !== a.id), hero] : [hero];
  },
});
