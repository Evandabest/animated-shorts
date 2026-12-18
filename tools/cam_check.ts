// node tools/run-ts.mjs tools/cam_check.ts -> frames where the camera (or a point 6 cm round it) is inside a solid, below ground, or outside a room
import { camAt, FPS, DURATION, shotNo, setOf, SOLIDS, HAIR, HAIR_R, T } from '../src/cues';
let bad = 0; const n = Math.round(DURATION * FPS), R = 0.06;
for (let f = 0; f < n; f++) { const t = f / FPS, s = setOf(shotNo(t)), c = camAt(t).p; let why = '';
  for (const d of [[0, 0, 0], [R, 0, 0], [-R, 0, 0], [0, R, 0], [0, -R, 0], [0, 0, R], [0, 0, -R]]) { const [x, y, z] = c.map((v, i) => v + d[i]);
    if (y < 0.1) why = 'ground';
    for (const [k, a, b, c0, d0, e, g] of SOLIDS[s]) if (x > a && x < b && y > c0 && y < d0 && z > e && z < g) why = k;
    if (s === 'home' && (y > 2.7 || z > 3.4)) why = 'room';
    if (s === 'die' && Math.hypot(x - HAIR[0], z - HAIR[2]) < HAIR_R) why = 'hair';
    if (s === 'city' && y < 3.4 && Math.abs(x) > (shotNo(t) === 26 ? 2.0 : 1.3) && (shotNo(t) === 26 || z < 2.8)) why = 'buildings';
    if (shotNo(t) === 5 && y > 4.1 && y < 4.7 && Math.abs(t - T.glass) > 0.35) why = 'glass (off its word)'; }
  if (why) { bad++; if (bad < 25) console.log('S' + shotNo(t), 'frame', f, why, c.map((v) => v.toFixed(2)).join()); } }
console.log(n + ' frames, ' + bad + ' inside the set.' + (bad ? '' : ' CLEAN.')); if (bad) process.exitCode = 1;
