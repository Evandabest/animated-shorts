// The sets of the quartz film. MOVE: a giant watch movement to walk on (battery, chip, crystal can, coil, magnet rotor, gears). FORK: inside the
// crystal can, a tuning fork taller than the visitor, with its chip, a factory laser and a vacuum hose. COUNT: a staircase of halvings. DIAL: the
// watch face. ROOM: quartz against mechanical. Layout and dimensions are chosen for looks, not real ratios. Everything is a function of t.
import React from 'react';
import * as THREE from 'three';
import { V3, T, shotNo, clamp, rnd, sprog, prog, MOVE, FORK, COUNT, DIAL, ROOM, forkBend, forkAmp, stepTop, stepNow, STEP_W, secondAngle, TICKS } from './cues';
import { Bx, Cy, Sp, Tube, Pool, Sign, txt, tm, flat, glow, pm } from './kit';
import { steel, Halo, Plate } from './parts';
import type { Fx } from './world';

const PI = Math.PI;
const brass = () => tm('q_brass', null, { color: '#E9B95C', rough: 0.3, metal: 0.85 });
const copper = () => tm('q_copper', null, { color: '#E0804A', rough: 0.3, metal: 0.8 });
const gold = () => tm('q_gold', null, { color: '#F4C850', rough: 0.25, metal: 0.9 });
const silver = () => tm('q_silver', null, { color: '#C8CEDC', rough: 0.22, metal: 0.9 });
const MATS = new Map<string, THREE.Material>();
const see = (color: string, opacity: number, emi = 0) => {
  const k = color + opacity + emi; let m = MATS.get(k);
  if (!m) { m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: emi, transparent: true, opacity, roughness: 0.15, metalness: 0.1, depthWrite: false }); MATS.set(k, m); }
  return m;
};
const skip = { auditSkip: true };

// a jagged bolt along a path, redrawn every few frames
const Bolt: React.FC<{ a: V3; b: V3; col: string; t: number; seed?: number; r?: number }> = ({ a, b, col, t, seed = 0, r = 0.04 }) => {
  const f = Math.floor(t * 15) + seed * 31;
  const pts: V3[] = Array.from({ length: 7 }, (_, i) => { const u = i / 6, k = i === 0 || i === 6 ? 0 : 0.34; return [a[0] + (b[0] - a[0]) * u + (rnd(f + i) - 0.5) * k, a[1] + (b[1] - a[1]) * u + (rnd(f + i + 9) - 0.5) * k, a[2] + (b[2] - a[2]) * u]; });
  return <group userData={skip}>{pts.slice(0, -1).map((p, i) => { const q = pts[i + 1], d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), len = d.length(); const rot = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return <mesh key={i} position={[(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]} rotation={rot} material={glow(col, 5)}><cylinderGeometry args={[r, r, len, 6]} /></mesh>; })}</group>;
};
// a bright pulse running along a polyline, u 0..1
const Pulse: React.FC<{ pts: V3[]; u: number; col: string; s?: number }> = ({ pts, u, col, s = 0.16 }) => {
  if (u <= 0 || u >= 1) return null;
  const n = pts.length - 1, i = Math.min(n - 1, Math.floor(u * n)), v = u * n - i;
  const p: V3 = [0, 1, 2].map((j) => pts[i][j] + (pts[i + 1][j] - pts[i][j]) * v) as V3;
  return <group position={p} userData={skip}><mesh material={glow(col, 5)}><sphereGeometry args={[s, 12, 8]} /></mesh><Halo p={[0, 0, 0]} s={s * 9} col={col} o={0.6} /></group>;
};
const Gear: React.FC<{ p: V3; r: number; a: number; m: THREE.Material; teeth?: number }> = ({ p, r, a, m, teeth = 24 }) => (
  <group position={p} rotation={[0, a, 0]}>
    <mesh material={m} castShadow receiveShadow><torusGeometry args={[r * 0.84, r * 0.1, 8, 40]} /></mesh>
    <group rotation={[PI / 2, 0, 0]}><mesh material={m} castShadow><torusGeometry args={[r * 0.84, r * 0.1, 8, 40]} /></mesh></group>
    {Array.from({ length: teeth }, (_, i) => <group key={i} rotation={[0, (i * 2 * PI) / teeth, 0]}><Bx p={[0, 0, r * 0.98]} s={[r * 0.13, 0.12, r * 0.16]} m={m} e={0.01} /></group>)}
    {[0, 1, 2, 3].map((i) => <group key={i} rotation={[0, (i * PI) / 4, 0]}><Bx p={[0, 0, 0]} s={[r * 0.13, 0.09, r * 1.7]} m={m} e={0.01} /></group>)}
    <Cy p={[0, 0.02, 0]} a={r * 0.2} h={0.2} m={steel()} /><Cy p={[0, 0.14, 0]} a={r * 0.1} h={0.06} m={tm('q_ruby', null, { color: '#C4123C', rough: 0.15, emissive: '#FF1844', emi: 0.5 })} />
  </group>
);
const Screw: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => <group position={p} scale={s}><Cy p={[0, 0.05, 0]} a={0.24} h={0.1} m={silver()} /><Bx p={[0, 0.105, 0]} s={[0.4, 0.02, 0.07]} r={[0, rnd(p[0] * 7 + p[2]) * 3, 0]} m={flat('#2A2838')} e={0.003} /></group>;

// ---------------- MOVE: the movement ----------------
const Can: React.FC<{ t: number; open: number; lit: number }> = ({ t, open, lit }) => {
  const shell = silver(), inner = flat('#6A7088', 0.35, 0.7), crystal = see('#BFEFFF', 0.85, 0.35), b = forkBend(t);
  return (
    <group position={[2.9, 0.75, -0.6]}>
      {/* the back half stays, the front half lifts off like a lid */}
      <mesh material={shell} rotation={[0, 0, PI / 2]} castShadow receiveShadow><cylinderGeometry args={[0.72, 0.72, 3.0, 32, 1, true, PI / 2, PI]} /></mesh>
      <mesh material={inner} rotation={[0, 0, PI / 2]}><cylinderGeometry args={[0.69, 0.69, 2.96, 32, 1, true, PI / 2, PI]} /></mesh>
      <group position={[0, open * 1.9, -open * 0.9]} rotation={[-open * 0.9, 0, 0]}>
        <mesh material={shell} rotation={[0, 0, PI / 2]} castShadow><cylinderGeometry args={[0.73, 0.73, 3.0, 32, 1, true, -PI / 2, PI]} /></mesh>
        <Sign p={[0, 0, 0.74]} w={1.9} h={0.5} tex={txt('q_canl', 570, 150, '#C8CEDC', [['32.768 kHz', 84, 78, '#2A2438']])} k="q_canl" />
      </group>
      {[-1.5, 1.5].map((x) => <Cy key={x} p={[x, 0, 0]} r={[0, 0, PI / 2]} a={0.73} h={0.07} m={shell} />)}
      <Bx p={[-1.15, 0, 0]} s={[0.35, 0.8, 0.3]} m={crystal} e={0.04} />
      {[-1, 1].map((s) => <group key={s} position={[-1.0, s * 0.22, 0]} rotation={[0, 0, s * b * 0.6]}><Bx p={[1.05, 0, 0]} s={[2.1, 0.2, 0.2]} m={crystal} e={0.03} /><Bx p={[0.9, 0, 0.11]} s={[1.6, 0.07, 0.02]} m={gold()} e={0.003} /></group>)}
      {[-0.2, 0.2].map((y) => <Tube key={y} pts={[[-1.5, y, 0], [-2.0, y - 0.2, 0], [-2.4, -0.68, -0.6 + y]]} a={0.045} m={gold()} />)}
      {lit > 0 && <Halo p={[0, 0, 0.3]} s={3.4} col="#7AD8FF" o={0.35 * lit} />}
    </group>
  );
};
export const Move: React.FC<{ t: number }> = ({ t }) => {
  const n = shotNo(t), green = tm('q_pcb', null, { color: '#1F7A5A', rough: 0.45, metal: 0.2 });
  const open = n === 5 ? sprog(t, T.open + 0.1, T.open + 0.7) : 0, lit = n === 2 ? 0.7 + 0.3 * Math.sin(t * 22) : n === 4 ? (t > T.can - 0.1 ? 1 : 0) : n === 5 ? 1 : 0;
  // the magnet flips half a turn on each pulse; the gears step after it
  const flips = n < 21 ? 0 : sprog(t, T.flips, T.flips + 0.18) + sprog(t, T.magnet + 0.6, T.magnet + 0.78) + (n === 22 ? [T.gears, T.gears + 0.45, T.on, T.on + 0.45].reduce((a, at) => a + sprog(t, at, at + 0.16), 0) : 0);
  const rot = flips * PI, step = flips * (PI / 9);
  const bright = (at: number, to: number) => (n === 4 && t > at - 0.05 && t < to ? 1 : 0);
  const coilPath: V3[] = [[0.2, 0.3, -1.8], [-1.0, 0.3, -0.4], [-2.6, 0.3, 0.6], [-2.6, 0.9, 2.4]];
  return (
    <group position={MOVE}>
      {/* main plate, its ground rings, and the rim of the case */}
      <Cy p={[0, -0.3, 0]} a={8.6} h={0.6} n={72} m={tm('q_plate', null, { color: '#8C8FA6', rough: 0.38, metal: 0.65 })} />
      {Array.from({ length: 7 }, (_, i) => <mesh key={i} position={[0, 0.006, 0]} rotation={[-PI / 2, 0, 0]} material={flat('#A6A9BE', 0.3, 0.7)} receiveShadow><ringGeometry args={[1.0 + i * 1.1, 1.06 + i * 1.1, 72]} /></mesh>)}
      <mesh position={[0, 0.1, 0]} rotation={[PI / 2, 0, 0]} material={gold()} castShadow><torusGeometry args={[8.8, 0.45, 16, 96]} /></mesh>
      <Bx p={[0, -1.2, 0]} s={[60, 1, 60]} m={flat('#221C36', 0.9)} e={0} />
      {[[-6.5, -1.5], [-4.6, 5.2], [5.6, -4.4], [6.8, 1.8], [1.2, -6.4], [-1.0, 5.6], [5.0, 5.0], [-6.2, -4.6]].map(([x, z], i) => <Screw key={i} p={[x, 0, z]} s={1 + (i % 3) * 0.2} />)}
      {/* circuit board, the black chip blob, gold traces */}
      <Bx p={[0, 0.05, -2.6]} s={[3.4, 0.1, 2.6]} m={green} e={0.04} />
      <Sp p={[0, 0.1, -2.6]} a={0.95} s={[1, 0.45, 1]} m={flat('#14121C', 0.18, 0.1)} />
      {Array.from({ length: 14 }, (_, i) => { const x = -1.5 + i * 0.23; return <Bx key={i} p={[x, 0.11, -1.55]} s={[0.07, 0.02, 0.4]} m={gold()} e={0.003} />; })}
      {bright(T.chip, T.can - 0.1) > 0 && <Halo p={[0, 0.9, -2.3]} s={3.0} col="#8AB8FF" o={0.5} />}
      {/* coin cell, under its clip */}
      <Cy p={[-2.6, 0.45, -3.2]} a={1.7} h={0.9} n={48} m={silver()} /><Cy p={[-2.6, 0.93, -3.2]} a={1.35} h={0.06} n={48} m={tm('q_cell', null, { color: '#AEB4C6', rough: 0.35, metal: 0.8 })} />
      <mesh position={[-2.6, 0.97, -3.2]} rotation={[-PI / 2, 0, 0]} material={tm('q_celltx', txt('q_cellt', 256, 256, '#AEB4C6', [['+', 96, 72, '#2A2438'], ['1.55 V', 56, 156, '#2A2438']]), { noBump: true, rough: 0.4, metal: 0.4 })}><circleGeometry args={[1.2, 40]} /></mesh>
      <Bx p={[-4.1, 0.95, -3.2]} s={[1.0, 0.1, 0.5]} m={brass()} />
      {bright(T.battery, T.chip - 0.05) > 0 && <Halo p={[-2.6, 1.5, -2.8]} s={4.2} col="#FFD070" o={0.45} />}
      <Can t={t} open={open} lit={lit} />
      {/* coil on its core, the pole pieces and the little two-pole magnet */}
      <Cy p={[-2.6, 0.55, 2.4]} r={[0, 0, PI / 2]} a={0.2} h={2.8} m={silver()} />
      {Array.from({ length: 34 }, (_, i) => <mesh key={i} position={[-3.45 + i * 0.052, 0.55, 2.4]} rotation={[0, PI / 2, 0]} material={copper()} castShadow><torusGeometry args={[0.42, 0.045, 8, 28]} /></mesh>)}
      {[-0.62, 0.62].map((z) => <group key={z}><Bx p={[-0.75, 0.3, 2.4 + z]} s={[1.8, 0.24, 0.3]} m={silver()} /><Bx p={[0.1, 0.3, 2.4 + z * 1.22]} s={[0.7, 0.24, 0.26]} m={silver()} /></group>)}
      <group position={[0.15, 0.4, 2.4]} rotation={[0, rot, 0]}>
        {([['#E0404A', 0], ['#3A62D8', PI]] as const).map(([c, a]) => <mesh key={c} rotation={[0, a, 0]} material={tm('q_mag' + c, null, { color: c, rough: 0.3, metal: 0.3 })} castShadow><cylinderGeometry args={[0.55, 0.55, 0.42, 32, 1, false, -PI / 2, PI]} /></mesh>)}
        <Bx p={[0, 0.26, 0]} s={[0.16, 0.1, 0.9]} m={flat('#FFFFFF', 0.4)} />
      </group>
      {n >= 21 && t > T.coil - 0.1 && <Halo p={[-2.6, 0.9, 2.6]} s={3.2} col="#FFD070" o={0.55 * Math.max(0, 1 - Math.abs(t - T.coil - 0.25) * 1.6, 1 - Math.abs(t - T.flips) * 2.5)} />}
      {n === 21 && <Pulse pts={coilPath} u={prog(t, T.coil - 0.75, T.coil + 0.05)} col="#FFE070" />}
      <Tube pts={coilPath.slice(0, 3).concat([[-3.2, 0.4, 2.2]])} a={0.04} m={gold()} />
      <Gear p={[1.45, 0.42, 2.4]} r={0.82} a={-step * 2} m={brass()} teeth={20} />
      <Gear p={[2.95, 0.3, 1.75]} r={0.95} a={step} m={copper()} teeth={28} />
      <Gear p={[3.55, 0.45, 3.35]} r={0.9} a={-step * 1.4} m={brass()} />
      <Gear p={[5.2, 0.3, 3.0]} r={0.95} a={step * 0.7} m={silver()} />
      {[[-4.6, 1.2, 0.8], [5.4, -1.8, 1.1], [-5.8, 2.8, 0.7], [3.6, -3.9, 1.0]].map(([x, z, r], i) => <Gear key={i} p={[x, 0.3, z]} r={r} a={step * (i % 2 ? 1 : -1) * 0.5} m={i % 2 ? brass() : silver()} />)}
      <Pool p={[2.9, 0, -0.6]} w={3.6} d={1.8} /><Pool p={[-2.6, 0, -3.2]} w={4.2} d={3.8} />
    </group>
  );
};
export const moveLights = (t: number): Fx[] => [{ pos: [MOVE[0] - 3.5, 4.5, 2.5], col: '#FFC880', i: 26, rim: 0.9 }, { pos: [MOVE[0] + 3.2, 2.6, 1.2], col: '#70B8FF', i: shotNo(t) === 5 ? 12 : 7, rim: 0.5 }];

// ---------------- FORK: inside the crystal can ----------------
const CHIP: V3 = [-3.3, 1.0, -0.2];
export const ForkSet: React.FC<{ t: number }> = ({ t }) => {
  const n = shotNo(t), lab = n >= 12 && n <= 14, vac = n === 24;
  const bend = forkBend(t), amp = forkAmp(t), quartz = tm('q_quartz', null, { color: '#BCE6F6', rough: 0.08, metal: 0.25, emissive: '#3A9CC8', emi: 0.22 });
  const wire = (s: number): V3[] => [[s * 0.45, 0.75, 0.42], [s * 0.6, 0.14, 0.75 + s * 0.12], [-1.8, 0.1, 0.55 + s * 0.14], [CHIP[0] + 1.0, 0.2, 0.1 + s * 0.14], [CHIP[0] + 0.66, 0.6, CHIP[2] + 0.15 + s * 0.14]];
  const Tine: React.FC<{ s: number; a: number; m: THREE.Material; bare?: boolean }> = ({ s, a, m, bare }) => (
    <group position={[s * 0.68, 1.15, 0]} rotation={[0, 0, -s * a]}>
      <Bx p={[0, 2.05, 0]} s={[0.66, 4.1, 0.5]} m={m} e={0.07} />
      {!bare && <><Bx p={[0, 1.55, 0.262]} s={[0.3, 2.7, 0.02]} m={gold()} e={0.004} /><Bx p={[0, 3.75, 0.262]} s={[0.56, 0.6, 0.02]} m={gold()} e={0.004} /></>}
    </group>
  );
  const pulses: [number, boolean][] = [[T.pushes, true], [T.swings - 0.25, false], [T.answers, false], [T.again, true]];
  return (
    <group position={FORK}>
      <Bx p={[0, -0.25, 0]} s={[40, 0.5, 30]} m={tm('q_canfloor', null, { color: lab ? '#B8AE9C' : '#565C80', rough: 0.45, metal: lab ? 0.1 : 0.6 })} e={0} />
      {!lab && <>
        {/* the inside of the can: a curved wall with its seams */}
        <mesh position={[0, 6, 1.5]} material={tm('q_canwall', null, { color: '#7C84AC', rough: 0.3, metal: 0.75, side: THREE.BackSide })} receiveShadow><cylinderGeometry args={[7.5, 7.5, 16, 48, 1, true, PI / 2, PI]} /></mesh>
        {[0.6, 3.4, 6.2, 9.0].map((y) => <mesh key={y} position={[0, y, 1.5]} rotation={[PI / 2, 0, PI]} material={steel('#A8B0D0')}><torusGeometry args={[7.4, 0.07, 8, 64, PI]} /></mesh>)}
        {[-4.6, 4.6].map((x) => <group key={x} position={[x, 7.2, -4.2]}><mesh material={glow('#BFE4FF', 3)}><sphereGeometry args={[0.2, 14, 10]} /></mesh><Halo p={[0, 0, 0.2]} s={2.6} col="#7AB8FF" o={0.45} /></group>)}
      </>}
      {lab && <>
        <Bx p={[0, 7, -4.2]} s={[40, 16, 0.4]} m={pm('tiles', '#A8D4D0', [14, 6])} e={0} />
        <Bx p={[-4.4, 1.4, -3.2]} s={[2.6, 2.8, 1.2]} m={steel('#4E7A8A')} /><Bx p={[4.6, 0.9, -3.0]} s={[2.4, 1.8, 1.4]} m={steel('#8A6A9A')} />
        {[0, 1, 2].map((i) => <group key={i} position={[-5.0 + i * 0.6, 2.82, -2.9]}><Cy p={[0, 0.35, 0]} a={0.2} h={0.7} m={see(['#FFB050', '#60D0A0', '#FF7090'][i], 0.7, 0.3)} /></group>)}
        {n !== 14 && <Plate p={[0, 8.9, -3.9]} w={4.6} h={1.0} k="q_fact" bg="#F4EAD0" lines={[['TUNING BENCH', 140, 150]]} />}
        {[-2.6, 2.6].map((x) => <group key={x} position={[x, 10.4, -2]}><Cy p={[0, 0, 0]} a={0.7} b={0.3} h={0.5} m={steel('#D8A030')} /><Sp p={[0, -0.25, 0]} a={0.25} m={glow('#FFF0C0', 4)} /><Halo p={[0, -0.3, 0.2]} s={3} col="#FFE0A0" o={0.4} /></group>)}
      </>}
      {/* the fork: a base, two tines, gold electrodes; faint copies show how far they swing */}
      <Bx p={[0, 0.65, 0]} s={[2.0, 1.3, 0.62]} m={quartz} e={0.1} />
      {[-0.45, 0.45].map((x) => <Bx key={x} p={[x, 0.75, 0.32]} s={[0.4, 0.55, 0.03]} m={gold()} e={0.005} />)}
      {[-1, 1].map((s) => <group key={s}>
        <Tine s={s} a={bend} m={quartz} />
        {amp > 0.02 && <group userData={skip}><Tine s={s} a={amp * 1.25} m={see('#9AE0FF', 0.16, 0.6)} bare /><Tine s={s} a={-amp * 1.25} m={see('#9AE0FF', 0.16, 0.6)} bare /></group>}
      </group>)}
      {/* the chip and its two wires */}
      <group position={[CHIP[0], 0, CHIP[2]]}>
        <Bx p={[0, 0.5, 0]} s={[1.3, 1.0, 0.9]} m={tm('q_chip', null, { color: '#1C1A28', rough: 0.3 })} e={0.08} />
        {[-0.45, -0.15, 0.15, 0.45].map((x) => <Bx key={x} p={[x, 0.08, 0.55]} s={[0.12, 0.1, 0.3]} m={silver()} e={0.01} />)}
        <Sign p={[0, 0.55, 0.456]} w={0.9} h={0.5} tex={txt('q_chipt', 270, 150, '#1C1A28', [['CHIP', 90, 80, '#E8E4F4']])} k="q_chipt" />
      </group>
      {[-1, 1].map((s) => <Tube key={s} pts={wire(s)} a={0.05} m={gold()} />)}
      {/* zap, the answer back, and the loop */}
      {n === 8 && t > T.zap && t < T.bends + 0.6 && <>
        {[-1, 1].map((s) => <Pulse key={s} pts={[...wire(s)].reverse()} u={prog(t, T.zap, T.elec + 0.1)} col="#FFE860" s={0.2} />)}
        {t > T.elec - 0.05 && [-1, 1].map((s) => <Bolt key={'b' + s} a={[s * 0.1, 2.4, 0.4]} b={[s * 1.1, 4.6, 0.4]} col="#FFE860" t={t} seed={s + 2} r={0.05} />)}
      </>}
      {n === 9 && t > T.makes - 0.1 && <>
        {[-1, 1].map((s) => [0, 0.45, 0.9].map((d) => <Pulse key={s + '' + d} pts={wire(s)} u={prog(t, T.makes + d, T.makes + d + 0.8)} col="#60E8FF" s={0.17} />))}
        {t < T.makes + 0.8 && <Bolt a={[-1.0, 4.4, 0.4]} b={[-0.3, 2.0, 0.4]} col="#60E8FF" t={t} seed={5} />}
      </>}
      {n === 10 && <>
        {pulses.map(([at, out], i) => <Pulse key={i} pts={out ? [...wire(-1)].reverse() : wire(-1)} u={prog(t, at - 0.12, at + 0.38)} col={out ? '#FFE860' : '#60E8FF'} s={0.22} />)}
        <Plate p={[-3.1, 2.9, -0.2]} w={2.1} h={0.8} k={t > T.again ? 'q_l3' : t > T.answers ? 'q_l2' : t > T.swings ? 'q_l1' : 'q_l0'} bg={t > T.answers && t < T.again ? '#60E8FF' : '#FFE860'} lines={[[t > T.again ? 'AGAIN!' : t > T.answers ? 'ANSWER' : t > T.swings ? 'SWING' : 'PUSH', 120, 108]]} />
      </>}
      {n === 11 && <Plate p={[0, 6.4, 0]} w={3.0} h={0.8} k="q_own" lines={[['ITS OWN SPEED', 108, 124]]} emi={0.6} />}
      {/* shape: a caliper across the tines, then the laser that trims the tips */}
      {n === 12 && <group>
        <Bx p={[0, 5.62, 0.45]} s={[3.0, 0.18, 0.1]} m={steel('#E8C040')} />
        {[-1, 1].map((s) => <Bx key={s} p={[s * (1.1 + 0.35 * (1 - sprog(t, T.shape - 0.5, T.shape))), 5.2, 0.45]} s={[0.14, 0.85, 0.12]} m={steel('#E8C040')} />)}
        <Sign p={[0, 6.05, 0.45]} w={2.2} h={0.55} tex={txt('q_shape', 660, 165, '#F4EAD0', [['SIZE + SHAPE', 88, 86]])} k="q_shape" emi={0.5} />
      </group>}
      {n === 13 && (() => {
        const down = sprog(t, T.factory, T.trims + 0.3), fire = t > T.laser - 0.05, x = 0.72 + 0.16 * Math.sin(t * 9);
        return <group>
          <group position={[x, 9.6 - 2.6 * down, 0.3]}><Cy p={[0, 1.6, 0]} a={0.16} h={2.6} m={steel('#D8DCE6')} /><Bx p={[0, 0, 0]} s={[0.9, 0.7, 0.7]} m={steel('#C8503C')} /><Cy p={[0, -0.48, 0]} a={0.1} b={0.2} h={0.3} m={silver()} /></group>
          {fire && <group userData={skip}>
            <Cy p={[x, (9.6 - 2.6 * down - 0.6 + 5.25) / 2, 0.3]} a={0.035} h={9.6 - 2.6 * down - 0.6 - 5.25} m={glow('#FF3040', 7)} ns />
            <Halo p={[x, 5.25, 0.45]} s={1.5} col="#FF5040" o={0.85} />
            {Array.from({ length: 22 }, (_, i) => { const u = (t * 2.2 + rnd(i)) % 1, a = rnd(i + 4) * PI; return <mesh key={i} position={[x + Math.cos(a) * u * 1.3, 5.25 + Math.sin(a) * u * 0.9 - u * u * 1.2, 0.45]} material={glow('#FFC850', 5)}><sphereGeometry args={[0.035 * (1 - u) + 0.008, 6, 4]} /></mesh>; })}
          </group>}
        </group>;
      })()}
      {n === 14 && (() => {
        const u = sprog(t, T.thousand - 1.0, T.eight + 0.05), v = u >= 0.999 ? 32768 : Math.round(31900 + 868 * u), done = v === 32768;
        return <group><Plate p={[0, 7.5, 0.4]} w={4.2} h={1.35} k={'q_n' + v} bg={done ? '#7CF0A0' : '#F4EAD0'} lines={[[v.toLocaleString('en-US'), 250, 190], ['swings a second', 92, 345]]} emi={0.55} />{done && <Halo p={[0, 7.5, 0.3]} s={6} col="#60FF90" o={0.3} />}</group>;
      })()}
      {/* the pump: air is drawn out through a hose */}
      {vac && <>
        <Tube pts={[[2.6, 4.2, -0.4], [3.6, 5.0, -1.0], [3.8, 2.0, -1.6], [3.2, 1.0, -1.8]]} a={0.2} m={steel('#8A6AA8')} />
        <Cy p={[2.5, 4.15, -0.35]} r={[0, 0, 1.15]} a={0.42} b={0.22} h={0.5} m={steel('#D8A030')} />
        <Bx p={[3.2, 0.55, -1.8]} s={[1.4, 1.1, 1.0]} m={steel('#C8503C')} /><Sign p={[3.2, 0.6, -1.29]} w={1.1} h={0.45} tex={txt('q_pump', 330, 135, '#F4EAD0', [['PUMP', 80, 72]])} k="q_pump" />
        <group userData={skip}>{Array.from({ length: 90 }, (_, i) => {
          const start = T.air + rnd(i) * 1.5, u = sprog(t, start, start + 0.7); if (u >= 0.999) return null;
          const p0 = [(rnd(i + 1) - 0.5) * 6, 0.8 + rnd(i + 2) * 5.4, (rnd(i + 3) - 0.3) * 2], e = [2.4, 4.1, -0.3];
          return <mesh key={i} position={[p0[0] + (e[0] - p0[0]) * u + 0.1 * Math.sin(t * 3 + i), p0[1] + (e[1] - p0[1]) * u + 0.1 * Math.cos(t * 2.6 + i), p0[2] + (e[2] - p0[2]) * u]} material={see('#E8F4FF', 0.75, 0.9)}><sphereGeometry args={[0.07, 8, 6]} /></mesh>;
        })}</group>
        <Plate p={[0, 6.4, 0]} w={2.6} h={0.75} k={t > T.pumped + 0.9 ? 'q_vac' : 'q_air'} lines={[[t > T.pumped + 0.9 ? 'VACUUM' : 'AIR', 130, 116]]} emi={0.6} />
      </>}
      <Pool p={[0, 0, 0.1]} w={3.6} d={1.6} /><Pool p={[CHIP[0], 0, 0.1]} w={2.2} d={1.6} />
    </group>
  );
};
export const forkLights = (t: number): Fx[] => {
  const n = shotNo(t), zap = n === 8 && t > T.zap;
  return [{ pos: [FORK[0] - 3.0, 6.0, 3.6], col: n >= 12 && n <= 14 ? '#FFF0D0' : '#FFD0A0', i: 34, rim: 0.8 }, { pos: [FORK[0] + 3.0, 2.8, 2.2], col: zap ? '#FFE060' : '#70A8FF', i: zap ? 26 : 14, rim: 0.6 }];
};

// ---------------- COUNT: sixteen steps, 32,768 down to 1 ----------------
export const Count: React.FC<{ t: number }> = ({ t }) => {
  const n = shotNo(t), k = stepNow(t), at = Math.round(k);
  const cuts = n === 16 ? (t > T.halfagain ? 2 : t > T.half ? 1 : 0) : 0;
  const fallAt = [T.half, T.halfagain];
  return (
    <group position={COUNT}>
      <Bx p={[10, -0.3, 0]} s={[80, 0.6, 30]} m={pm('concrete', '#3E5E72', [24, 9])} e={0} />
      <Bx p={[10, 8, -4]} s={[80, 20, 0.4]} m={pm('tiles', '#2E6A7A', [28, 8])} e={0} />
      {Array.from({ length: 22 }, (_, i) => <group key={i} position={[-4 + i * 1.5, 0, -3.75]}><Bx p={[0, 7, 0]} s={[0.05, 14, 0.05]} m={gold()} />{[0, 1, 2].map((j) => <Sp key={j} p={[0, 1.6 + j * 3.6 + rnd(i * 3 + j) * 1.6, 0.05]} a={0.09} m={(Math.floor(t * 8 / (1 + j * 2) + i) % 2) ? glow('#60E8FF', 3) : flat('#1C3A48')} />)}</group>)}
      {Array.from({ length: 16 }, (_, i) => {
        const h = stepTop(i), val = 32768 / 2 ** i, on = i === at, x = i * STEP_W;
        return <group key={i} position={[x, 0, 0]}>
          <Bx p={[0, h / 2, 0]} s={[1.22, h, 1.6]} m={steel(i % 2 ? '#5A6A9A' : '#6E5E96')} e={0.04} />
          <Bx p={[0, h - 0.04, 0]} s={[1.24, 0.09, 1.62]} m={on ? glow('#FFD860', 2.2) : flat('#C8B070', 0.4, 0.5)} e={0.01} />
          <Plate p={[0, h - 0.5, 0.86]} w={1.02} h={0.5} k={`q_s${i}${on ? 'on' : ''}`} bg={on ? '#FFE890' : '#E8E0F4'} lines={[[val.toLocaleString('en-US'), val > 9999 ? 80 : 96, 78]]} emi={on ? 0.75 : 0.4} />
          {on && <Halo p={[0, h + 0.2, 0.5]} s={2.4} col="#FFC840" o={0.35} />}
        </group>;
      })}
      {/* the chip counting: a bar of sixteen blocks that loses half, then half again */}
      {n === 16 && <group position={[0, 10.05, 0]}>
        {Array.from({ length: 16 }, (_, i) => { const cut = i >= 8 ? 0 : i >= 4 ? 1 : -1; const u = cut < 0 ? 0 : Math.max(0, t - fallAt[cut]); if (u > 0.9) return null; return <Bx key={i} p={[-1.92 + i * 0.256 + (cut >= 0 ? u * 1.2 : 0), -u * u * 9, 0.2 - u * 2.6]} s={[0.21, 0.7, 0.4]} r={[0, 0, -u * (1 + (i % 3))]} m={u > 0 ? glow('#FF7060', 1.6) : glow('#60D8FF', 1.5)} e={0.02} />; })}
        {[T.half, T.halfagain].map((a, i) => t > a - 0.06 && t < a + 0.22 && <Bx key={i} p={[i ? -0.96 : 0, 0, 0.45]} s={[0.07, 1.9, 0.05]} r={[0, 0, -0.35]} m={glow('#FFFFFF', 6)} />)}
        <Plate p={[0, 1.15, 0]} w={2.6} h={0.85} k={'q_bar' + cuts} lines={[[['32,768', '16,384', '8,192'][cuts], 175, 132]]} emi={0.55} />
      </group>}
      {n >= 19 && <group position={[15 * STEP_W, stepTop(15), 0]}>
        {(() => { const beat = Math.max(0, 1 - Math.abs(t - T.one - 0.05) * 3, 1 - Math.abs(t - T.pulse - 0.05) * 4, 1 - Math.abs(t - T.everysec - 0.2) * 4);
          return <><Cy p={[0, 2.7, -0.4]} a={0.42} h={0.3} m={steel('#D8A030')} /><Sp p={[0, 3.1, -0.4]} a={0.38} m={beat > 0.3 ? glow('#FFE070', 6) : flat('#8A7A50', 0.2, 0.3)} /><Cy p={[0, 1.3, -0.45]} a={0.07} h={2.6} m={steel()} />{beat > 0 && <Halo p={[0, 3.1, 0]} s={5 * beat + 1} col="#FFD040" o={0.8 * beat} />}
            {(t > T.pulse) && <Plate p={[0, 4.3, -0.4]} w={2.7} h={0.8} k="q_1hz" bg="#FFE890" lines={[['1 PULSE / SEC', 108, 124]]} emi={0.6} />}</>; })()}
      </group>}
    </group>
  );
};
export const countLights = (t: number): Fx[] => { const k = stepNow(t), x = COUNT[0] + k * STEP_W, y = stepTop(k); return [{ pos: [x - 2.2, y + 3.6, 3.0], col: '#FFD098', i: 24, rim: 0.9 }, { pos: [x + 2.6, y + 1.4, 2.0], col: '#60C8FF', i: 11, rim: 0.5 }]; };

// ---------------- DIAL: the watch face ----------------
const Hand: React.FC<{ a: number; len: number; w: number; y: number; m: THREE.Material; tail?: number }> = ({ a, len, w, y, m, tail = 0.8 }) => <group position={[0, y, 0]} rotation={[0, -a, 0]}><Bx p={[0, 0, -(len - tail) / 2]} s={[w, 0.09, len + tail]} m={m} e={0.02} /></group>;
export const Dial: React.FC<{ t: number }> = ({ t }) => {
  const n = shotNo(t), a = secondAngle(t), night = n >= 27;
  const tickFlash = n === 23 || night ? Math.max(0, ...TICKS().map((at) => (t >= at ? 1 - (t - at) * 3 : 0))) : 0;
  return (
    <group position={DIAL}>
      <Cy p={[0, -0.25, 0]} a={6.4} h={0.5} n={96} m={tm('q_dial', null, { color: '#E2D8C0', rough: 0.55 })} />
      <mesh position={[0, 0.15, 0]} rotation={[PI / 2, 0, 0]} material={gold()} castShadow><torusGeometry args={[6.55, 0.42, 16, 96]} /></mesh>
      <Bx p={[0, -1.4, 0]} s={[60, 1, 60]} m={flat(night ? '#1E1A40' : '#5A3A58', 0.9)} e={0} />
      {Array.from({ length: 60 }, (_, i) => <group key={i} rotation={[0, (-i * PI) / 30, 0]}><Bx p={[0, 0.02, i % 5 === 0 ? -5.4 : -5.65]} s={[i % 5 === 0 ? 0.2 : 0.06, 0.03, i % 5 === 0 ? 0.75 : 0.28]} m={flat('#2A2438', 0.5)} e={0.004} /></group>)}
      {Array.from({ length: 12 }, (_, i) => { const h = i + 1, q = (h * PI) / 6; return <mesh key={h} position={[Math.sin(q) * 4.4, 0.02, -Math.cos(q) * 4.4]} rotation={[-PI / 2, 0, 0]} material={tm('q_num' + h, txt('q_num' + h, 128, 128, '#E2D8C0', [[String(h), 84, 68, '#2A2438']]), { noBump: true, rough: 0.55 })} receiveShadow><planeGeometry args={[0.9, 0.9]} /></mesh>; })}
      <mesh position={[0, 0.015, 2.2]} rotation={[-PI / 2, 0, 0]} material={tm('q_brand', txt('q_brand', 512, 160, '#E2D8C0', [['QUARTZ', 96, 84, '#2A2438']]), { noBump: true, rough: 0.55 })} receiveShadow><planeGeometry args={[3.0, 0.94]} /></mesh>
      <Hand a={-1.05} len={2.8} w={0.34} y={0.1} m={flat('#2A2438', 0.35, 0.4)} />
      <Hand a={1.1} len={4.3} w={0.24} y={0.2} m={flat('#2A2438', 0.35, 0.4)} />
      <Hand a={a + 0.45} len={5.2} w={0.11} y={0.31} m={tm('q_red', null, { color: '#E02C34', rough: 0.3, metal: 0.3 })} tail={1.3} />
      {n === 15 && t > T.move && t < T.fast + 0.25 && <group userData={skip}>{[0.25, 0.5, 0.75, 1.0].map((d) => <Hand key={d} a={a + 0.45 - d * 0.5} len={5.2} w={0.11} y={0.3} m={see('#FF4050', 0.3 * (1.2 - d), 0.6)} tail={1.3} />)}</group>}
      <Cy p={[0, 0.3, 0]} a={0.34} h={0.3} m={brass()} />
      {tickFlash > 0 && <Halo p={[Math.sin(a + 0.45) * 4.6, 0.6, -Math.cos(a + 0.45) * 4.6]} s={2.6} col="#FF6050" o={0.8 * tickFlash} />}
    </group>
  );
};
export const dialLights = (t: number): Fx[] => (shotNo(t) >= 27 ? [{ pos: [DIAL[0] - 3.5, 4.0, 3.0], col: '#FFC880', i: 22, rim: 1 }, { pos: [DIAL[0] + 3.5, 2.5, -2.0], col: '#7A8CFF', i: 14, rim: 0.7 }] : [{ pos: [DIAL[0] - 3.5, 5.0, 3.0], col: '#FFD0A0', i: 20, rim: 0.9 }, { pos: [DIAL[0] + 4.0, 3.0, -1.0], col: '#8AA0FF', i: 10, rim: 0.4 }]);

// ---------------- ROOM: quartz against mechanical ----------------
const Watch: React.FC<{ x: number; t: number; face: string; strap: string; off: number }> = ({ x, face, strap, off }) => (
  <group position={[x, 2.45, 0]}>
    {[-1, 1].map((s) => <Bx key={s} p={[0, s * 0.98, -0.18]} s={[0.66, 0.62, 0.2]} m={flat(strap, 0.7)} e={0.06} />)}
    <Cy p={[0, 0, -0.08]} r={[PI / 2, 0, 0]} a={0.82} h={0.3} n={48} m={silver()} />
    <mesh position={[0, 0, 0.09]} material={flat(face, 0.5)}><circleGeometry args={[0.7, 48]} /></mesh>
    <mesh position={[0, 0, 0.11]} material={silver()}><torusGeometry args={[0.74, 0.07, 10, 56]} /></mesh>
    {Array.from({ length: 12 }, (_, i) => <group key={i} rotation={[0, 0, (i * PI) / 6]}><Bx p={[0, 0.58, 0.105]} s={[0.04, 0.12, 0.01]} m={flat('#2A2438')} e={0.002} /></group>)}
    <group rotation={[0, 0, 1.05]}><Bx p={[0, 0.17, 0.12]} s={[0.07, 0.38, 0.01]} m={flat('#2A2438')} e={0.003} /></group>
    <group rotation={[0, 0, -1.0 - off]}><Bx p={[0, 0.25, 0.135]} s={[0.05, 0.55, 0.01]} m={flat('#2A2438')} e={0.003} /></group>
    <Cy p={[0.9, 0, -0.05]} r={[0, 0, PI / 2]} a={0.1} h={0.16} m={brass()} />
  </group>
);
export const Room: React.FC<{ t: number }> = ({ t }) => {
  const n = shotNo(t), day = n === 25 ? 1 + Math.floor(29 * prog(t, T.drifts, T.month + 0.2)) : 1 + Math.floor(2 * prog(t, T.mech, T.days));
  return (
    <group position={ROOM}>
      <Bx p={[0, -0.25, 0]} s={[30, 0.5, 20]} m={pm('wood_floor', '#C8905E', [8, 6])} e={0} />
      <Bx p={[0, 7, -2.6]} s={[30, 16, 0.4]} m={pm('painted_plaster_wall', '#7A5A86', [8, 5])} e={0} />
      <Bx p={[0, 0.3, -2.35]} s={[30, 0.6, 0.15]} m={flat('#4A3050', 0.6)} />
      {[-1.55, 1.55].map((x) => <group key={x}><Bx p={[x, 0.6, -0.1]} s={[1.6, 1.2, 1.0]} m={pm('cabinet', x < 0 ? '#3E8A86' : '#B86A4A', [1, 1])} e={0.04} /><Pool p={[x, 0, 0]} w={2.3} d={1.5} /></group>)}
      <Watch x={-1.55} t={t} face="#DDF4E8" strap="#2E8A86" off={0} />
      <Watch x={1.55} t={t} face="#F4E4CC" strap="#8A4A2E" off={n === 26 ? 0.6 * sprog(t, T.mech, T.days + 0.3) : 0} />
      <Plate p={[-1.55, 0.72, 0.45]} w={1.42} h={0.78} k="q_cmpq" bg="#D8FCE8" lines={[['QUARTZ', 78, 68], ['15 sec a MONTH', 46, 168]]} />
      <Plate p={[1.55, 0.72, 0.45]} w={1.42} h={0.78} k="q_cmpm" bg="#FCE8D0" lines={[['MECHANICAL', 60, 68], ['15 sec in DAYS', 46, 168]]} />
      {/* a calendar counting the days off */}
      <group position={[0, 5.0, -2.3]}><Sign p={[0, 0, 0]} w={2.0} h={2.0} tex={txt('q_cal' + day, 400, 400, '#F8F4EC', [[String(day), 200, 270, '#2A2438']], (g) => { g.fillStyle = '#D8404A'; g.fillRect(0, 0, 400, 96); g.fillStyle = '#FFF'; g.font = '900 62px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DAY', 200, 50); })} k={'q_cal' + day} emi={0.45} />{[-0.6, 0.6].map((x) => <Cy key={x} p={[x, 1.05, 0.02]} r={[PI / 2, 0, 0]} a={0.09} h={0.1} m={silver()} />)}</group>
      {[-4.0, 4.0].map((x) => <group key={x} position={[x, 6.0, -2.2]}><Sp p={[0, 0, 0]} a={0.3} m={glow('#FFE0A0', 3.6)} /><Halo p={[0, 0, 0.2]} s={3.4} col="#FFB050" o={0.45} /></group>)}
    </group>
  );
};
export const roomLights = (_t: number): Fx[] => [{ pos: [ROOM[0] - 3.2, 4.6, 3.2], col: '#FFC880', i: 26, rim: 0.9 }, { pos: [ROOM[0] + 3.4, 3.0, 2.0], col: '#90A0FF', i: 13, rim: 0.5 }];
