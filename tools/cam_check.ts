// node tools/run-ts.mjs tools/cam_check.ts -> frames where the camera (or a point 6 cm round it) is inside a solid, below ground, or outside a room
import { camAt, FPS, DURATION, shotNo, setOf, SOLIDS, groundY, FIRE, TRUCK } from '../src/cues';
let bad = 0; const n = Math.round(DURATION * FPS), R = 0.06;
for (let f = 0; f < n; f++) { const t = (f + 0.5) / FPS, s = setOf(shotNo(t)), c = camAt(t).p; let why = '';
  for (const d of [[0, 0, 0], [R, 0, 0], [-R, 0, 0], [0, R, 0], [0, -R, 0], [0, 0, R], [0, 0, -R]]) { const [x, y, z] = c.map((v, i) => v + d[i]);
    if (s !== 'sky' && y < groundY(s, x, z) + 0.1) why = 'ground';
    for (const [k, a, b, c0, d0, e, g] of SOLIDS[s]) if (x > a && x < b && y > c0 && y < d0 && z > e && z < g) why = k;
    if (s === 'home' && (y > 2.7 || z > 3.4)) why = 'room'; if (s === 'shop' && (y > 2.9 || z > 4.9)) why = 'room';
    const sh = shotNo(t); if (sh >= 13 && sh <= 18 && s === 'street' && x > TRUCK.x0 && x < TRUCK.x1 + 0.2 && z > TRUCK.z0 && z < TRUCK.z1 && y < 3.3) why = 'truck';
    if (sh >= 22 && sh <= 25 && Math.hypot(x - FIRE[0], z - FIRE[2]) < 0.55 && y < 1.0) why = 'fire'; }
  if (why) { bad++; if (bad < 15) console.log('S' + shotNo(t), 'frame', f, why); } }
console.log(n + ' frames, ' + bad + ' inside the set.' + (bad ? '' : ' CLEAN.')); if (bad) process.exitCode = 1;
