// node tools/run-ts.mjs tools/cam_check.ts -> frames where the camera (or a point 6 cm round it) is inside a solid, below the floor, or outside its room
import { camAt, FPS, DURATION, shotNo, setOf, SOLIDS, LAY } from '../src/cues';
let bad = 0; const n = Math.round(DURATION * FPS), R = 0.06;
for (let f = 0; f < n; f++) { const t = f / FPS, s = setOf(shotNo(t)), c = camAt(t).p; let why = '';
  for (const d of [[0, 0, 0], [R, 0, 0], [-R, 0, 0], [0, R, 0], [0, -R, 0], [0, 0, R], [0, 0, -R]]) { const [x, y, z] = c.map((v, i) => v + d[i]);
    if (s === 'hall' && (y < 0.1 || y > 13.4 || Math.abs(x) > 25 || z < -25 || z > 25)) why = 'room';
    if (s === 'fork' && y < 0.1) why = 'floor';
    if (s === 'layers' && (y < 0.05 || Math.hypot(x - LAY[0], z) > 60)) why = 'void';
    for (const [k, a, b, c0, d0, e, g] of SOLIDS[s]) if (x > a && x < b && y > c0 && y < d0 && z > e && z < g) why = k; }
  if (why) { bad++; if (bad < 25) console.log('S' + shotNo(t), 'frame', f, why, c.map((v) => v.toFixed(2)).join()); } }
console.log(n + ' frames, ' + bad + ' inside the set.' + (bad ? '' : ' CLEAN.')); if (bad) process.exitCode = 1;
