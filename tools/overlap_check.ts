// node tools/run-ts.mjs tools/overlap_check.ts -> every actor's filtered pose: feet on the floor, body clear of solids, and clear of each other
import { castLook } from '../src/lookmotion';
import { camAt, DURATION, FPS, SOLIDS, groundAt, setOf, shotNo, HAIR, HAIR_R } from '../src/cues';
const bad = new Map<string, number[]>(); const issue = (l: string, f: number) => { if (!bad.has(l)) bad.set(l, []); bad.get(l)!.push(f); }; let samples = 0; const n = Math.round(DURATION * FPS);
for (let f = 0; f < n; f++) { const t = f / FPS, cam = camAt(t).p, sh = shotNo(t), set = setOf(sh), cast = castLook(t, cam);
  for (const a of cast) { samples++; const [x, y, z] = a.pos, s = a.s ?? 1, yaw = Math.atan2(cam[0] - x, cam[2] - z);
    if (Math.abs(y - groundAt(sh, x, z, t)) > 0.012) issue(a.id + ' / feet off the floor', f);
    for (const [lo, hi, w] of [[0.02, 0.5, 0.12], [0.5, 1.05, 0.22], [1.05, 1.85, 0.4]]) for (const k of [-1, -0.5, 0, 0.5, 1]) { const px = x + k * w * s * Math.cos(yaw), pz = z - k * w * s * Math.sin(yaw);
      for (const [nm, a0, b0, c0, d0, e0, g0] of SOLIDS[set]) if (px > a0 - 0.03 && px < b0 + 0.03 && pz > e0 - 0.03 && pz < g0 + 0.03 && y + lo * s < d0 && y + hi * s > c0) issue(a.id + ' / ' + nm, f);
      if (set === 'die' && Math.hypot(px - HAIR[0], pz - HAIR[2]) < HAIR_R + 0.05) issue(a.id + ' / hair', f); }
    for (const b of cast) if (b.id > a.id && Math.hypot(b.pos[0] - x, b.pos[2] - z) < 0.45 * (s + (b.s ?? 1)) / 2) issue(a.id + ' x ' + b.id, f); } }
for (const [l, fs] of bad) console.log(l + ' frames ' + fs[0] + '..' + fs[fs.length - 1] + ' (' + fs.length + ')');
console.log(n + ' frames, ' + samples + ' poses. ' + (bad.size ? bad.size + ' failures' : 'CLEAN.')); if (bad.size) process.exitCode = 1;
