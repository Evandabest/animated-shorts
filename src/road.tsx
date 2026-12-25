// The road and the car (rear-wheel drive, engine in front, drawn as a see-through cutaway), and the bike-pedal close-up.
// Reference (Wikipedia "Drivetrain"): engine, flywheel/clutch, gearbox, shaft, differential, axle. All a function of t.
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { V3, T, shotNo, carDist, carRolling, carFire, ROAD, BIKE, clamp, rnd, sprog } from './cues';
import { Bx, Cy, Sp, Tube, Pool, Sign, txt, tm, flat, glow, pm } from './kit';
import { steel, Halo, Plate } from './engine';
import type { Fx } from './world';

const PI = Math.PI;
const dark = () => flat('#1E1C28', 0.55, 0.3);
const sky = () => txt('rd_sky', 64, 512, '#000', [], (g) => { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#2A2270'); gr.addColorStop(0.55, '#8A4C98'); gr.addColorStop(0.82, '#F08A62'); gr.addColorStop(1, '#FFD08A'); g.fillStyle = gr; g.fillRect(0, 0, 64, 512); });
const nightSky = () => txt('rd_night', 64, 512, '#000', [], (g) => { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#0E0C32'); gr.addColorStop(0.6, '#2A2064'); gr.addColorStop(1, '#8A4C88'); g.fillStyle = gr; g.fillRect(0, 0, 64, 512); });
const SKYM = new Map<boolean, THREE.Material>();
const skyMat = (night: boolean) => { let m = SKYM.get(night); if (!m) { m = new THREE.MeshBasicMaterial({ map: night ? nightSky() : sky(), side: THREE.BackSide, fog: false, toneMapped: false }); SKYM.set(night, m); } return m; };
const wrap = (x: number, a: number, L: number) => ((((x - a) % L) + L) % L) + a;

const Scenery: React.FC<{ t: number; night: boolean }> = ({ t, night }) => {
  const d = carDist(t);
  return (
    <group>
      <mesh position={[0, 0, 0]} material={skyMat(night)} userData={{ auditSkip: true }}><cylinderGeometry args={[90, 90, 60, 40, 1, true]} /></mesh>
      <Bx p={[0, -0.12, 0]} s={[180, 0.2, 180]} m={pm('grass', night ? '#3E6A5A' : '#7A9A4E', [60, 60])} e={0} />
      <Bx p={[0, -0.03, 0]} s={[180, 0.06, 7]} m={pm('asphalt', '#55506A', [60, 3], { rough: 0.6 })} e={0} />
      {[-3.25, 3.25].map((z) => <Bx key={z} p={[0, 0.004, z]} s={[180, 0.008, 0.14]} m={flat('#E8E4D8', 0.7)} e={0.002} ns />)}
      {Array.from({ length: 26 }, (_, i) => <Bx key={i} p={[wrap(i * 3.4 - d, -44, 88.4), 0.004, -1.9]} s={[1.7, 0.008, 0.13]} m={flat('#F2C84A', 0.7)} e={0.002} ns />)}
      {/* guard posts, trees, street lamps and far hills */}
      {Array.from({ length: 30 }, (_, i) => <group key={i} position={[wrap(i * 3 - d, -45, 90), 0, -4.0]}><Bx p={[0, 0.3, 0]} s={[0.12, 0.6, 0.12]} m={flat('#D8D4C8', 0.6)} /><Bx p={[0, 0.5, 0.065]} s={[0.1, 0.09, 0.01]} m={glow('#FF7030', 1.6)} ns /><Bx p={[1.5, 0.45, -0.05]} s={[3, 0.16, 0.05]} m={steel('#9AA0B0')} /></group>)}
      {Array.from({ length: 44 }, (_, i) => { const x = wrap(i * 4.1 + rnd(i) * 2 - d * 0.8, -80, 180), z = -7 - rnd(i + 3) * 16, h = 1.6 + rnd(i + 7) * 2.4; return <group key={i} position={[x, 0, z]}><Cy p={[0, h * 0.22, 0]} a={0.14} h={h * 0.45} m={flat('#4A3228', 0.9)} n={8} />{[0, 1, 2].map((k) => <mesh key={k} position={[0, h * (0.45 + 0.24 * k), 0]} material={flat(['#2E5A52', '#3A6A50', '#487A52'][k], 0.85)} castShadow><coneGeometry args={[h * (0.34 - 0.07 * k), h * 0.42, 9]} /></mesh>)}</group>; })}
      {Array.from({ length: 6 }, (_, i) => <group key={i} position={[wrap(i * 15 + 6 - d, -45, 90), 0, -4.7]}><Cy p={[0, 2.3, 0]} a={0.07} h={4.6} m={steel('#5E6274')} /><Bx p={[0, 4.6, 0.45]} s={[0.12, 0.09, 1.0]} m={steel('#5E6274')} /><mesh position={[0, 4.52, 0.9]} material={glow('#FFD890', 3)}><sphereGeometry args={[0.13, 14, 10]} /></mesh><Halo p={[0, 4.52, 0.95]} s={1.6} col="#FFB050" o={0.45} /></group>)}
      {Array.from({ length: 12 }, (_, i) => <mesh key={i} position={[-70 + i * 13 + rnd(i) * 6, -1, -48 - rnd(i + 2) * 14]} scale={[1, 0.34 + rnd(i + 5) * 0.2, 0.6]} material={flat(night ? '#241E52' : '#5A4A7E', 1)}><sphereGeometry args={[11, 20, 12]} /></mesh>)}
      {Array.from({ length: 700 }, (_, i) => <Bx key={i} p={[wrap(rnd(i) * 70 - d, -35, 70), 0.08, -3.6 - rnd(i + 900) * 5.5]} s={[0.04, 0.16 + rnd(i + 2) * 0.2, 0.04]} r={[0, 0, (rnd(i + 4) - 0.5) * 0.7]} m={flat(i % 2 ? '#8AAA4E' : '#6A8A46', 0.9)} e={0.001} ns />)}
      {night && Array.from({ length: 110 }, (_, i) => <mesh key={i} position={[(rnd(i) - 0.5) * 150, 8 + rnd(i + 1) * 30, -70]} material={glow('#E8E4FF', 2)}><sphereGeometry args={[0.08 + rnd(i + 4) * 0.1, 6, 4]} /></mesh>)}
    </group>
  );
};
const Wheel: React.FC<{ x: number; z: number; ang: number }> = ({ x, z, ang }) => (
  <group position={[x, 0.62, z]} rotation={[0, 0, -ang]}>
    <mesh material={flat('#17151E', 0.85)} castShadow receiveShadow><torusGeometry args={[0.45, 0.17, 16, 40]} /></mesh>
    <Cy p={[0, 0, 0]} a={0.33} h={0.2} r={[PI / 2, 0, 0]} m={steel('#C8CCD8')} />
    {[0, 1, 2, 3, 4].map((i) => <group key={i} rotation={[0, 0, (i * PI * 2) / 5]}><Bx p={[0, 0.17, z > 0 ? 0.12 : -0.12]} s={[0.075, 0.26, 0.04]} m={steel('#8A90A0')} /></group>)}
    <Cy p={[0, 0, z > 0 ? 0.14 : -0.14]} a={0.085} h={0.06} r={[PI / 2, 0, 0]} m={flat('#D8382C', 0.3, 0.3)} />
  </group>
);
const BODY: [number, number][] = [[-3.2, 0.62], [-3.25, 1.35], [-2.95, 1.52], [-2.0, 1.6], [-1.35, 2.3], [-1.0, 2.42], [0.35, 2.42], [0.7, 2.32], [1.45, 1.7], [1.55, 1.36], [2.85, 1.3], [3.2, 1.16], [3.22, 0.62], [2.88, 0.55], [2.75, 0.95], [2.45, 1.2], [2.0, 1.27], [1.55, 1.14], [1.33, 0.62], [1.28, 0.42], [-1.15, 0.42], [-1.22, 0.62], [-1.45, 1.2], [-1.9, 1.38], [-2.35, 1.3], [-2.65, 0.95], [-2.78, 0.55]];
const WIN: [number, number][][] = [[[-1.72, 1.64], [-1.22, 2.2], [-0.98, 2.29], [-0.52, 2.29], [-0.52, 1.64]], [[-0.38, 1.64], [-0.38, 2.29], [0.3, 2.29], [0.6, 2.2], [1.2, 1.66]]];
const shell = () => {
  const s = new THREE.Shape(BODY.map(([x, y]) => new THREE.Vector2(x, y)));
  s.holes = WIN.map((h) => new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  return s;
};
let GLASS: THREE.Material | null = null;
const Car: React.FC<{ t: number }> = ({ t }) => {
  const n = shotNo(t), xray = n !== 23, ang = carDist(t) / 0.62, night = n >= 21;
  const side = useMemo(() => { const g = new THREE.ExtrudeGeometry(shell(), { depth: 0.05, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.02, bevelSegments: 2 }); g.translate(0, 0, -0.025); return g; }, []);
  const far = tm('rd_far', null, { color: '#C8402E', rough: 0.3, metal: 0.45 });
  const near = xray ? (GLASS ??= new THREE.MeshStandardMaterial({ color: '#FF7A5A', roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.16, depthWrite: false })) : far;
  const trim = steel('#C8CCD8'), paintM = tm('rd_paint', null, { color: '#D2452E', rough: 0.28, metal: 0.45 });
  const pulse = (a: number) => (n === 18 ? sprog(t, a - 0.1, a + 0.15) : 0);
  const spin = n === 18 ? (t > T.spin ? (t - T.spin) * 9 : 0) : t * 9;
  const flow = (pts: V3[], on: number) => { if (on <= 0) return null; const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.05); return Array.from({ length: 6 }, (_, i) => { const p = c.getPoint((t * 1.6 + i / 6) % 1); return <Halo key={i} p={[p.x, p.y, 1.14]} s={0.62 * on} col="#FFC040" o={0.9 * on} />; }); };
  const bob = carRolling(t) ? 0.012 * Math.sin(carDist(t) * 2.3) : 0.006 * Math.sin(t * 40) * (n === 18 ? 1 : 0);
  return (
    <group position={[0, bob, 0]}>
      <mesh geometry={side} material={far} position={[0, 0, -1.05]} castShadow receiveShadow />
      <mesh geometry={side} material={near} position={[0, 0, 1.05]} renderOrder={5} userData={{ auditSkip: true }} />
      {/* outline of the near side, so the x-ray still reads as a car */}
      {[BODY, ...WIN].map((ring, k) => <Tube key={k} pts={ring.flatMap(([x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return [[x, y, 1.09], [x + (a - x) * 0.06, y + (b - y) * 0.06, 1.09], [x + (a - x) * 0.94, y + (b - y) * 0.94, 1.09]] as V3[]; }).concat([[ring[0][0], ring[0][1], 1.09]])} a={k ? 0.022 : 0.034} m={k ? trim : paintM} n={320} ns />)}
      {/* roof, hood edge, boot lid, floor, bumpers */}
      <Bx p={[-0.32, 2.42, -0.45]} s={[1.5, 0.07, 1.25]} m={paintM} />
      <Bx p={[-2.55, 1.55, 0]} s={[1.0, 0.07, 2.1]} m={paintM} />
      <Bx p={[0.05, 0.4, 0]} s={[2.4, 0.08, 2.0]} m={dark()} />
      {[-3.25, 3.22].map((x) => <Bx key={x} p={[x, 0.72, 0]} s={[0.16, 0.24, 2.16]} m={trim} e={0.05} />)}
      {[-0.7, 0.7].map((z) => <group key={z}><mesh position={[3.29, 1.12, z]} material={glow('#FFF0C0', night ? 5 : 2.4)}><sphereGeometry args={[0.11, 16, 10]} /></mesh><Halo p={[3.38, 1.12, z]} s={night ? 1.4 : 0.7} col="#FFE0A0" o={0.6} /><mesh position={[-3.33, 1.12, z]} material={glow('#FF2A20', 3)}><boxGeometry args={[0.04, 0.14, 0.3]} /></mesh><Halo p={[-3.4, 1.12, z]} s={0.6} col="#FF3020" o={0.5} /></group>)}
      {[-0.45].map((x) => <group key={x}><Bx p={[x - 0.3, 0.9, -0.35]} s={[0.18, 1.0, 0.7]} r={[0, 0, 0.16]} m={flat('#3A3450', 0.8)} e={0.07} /><Bx p={[x, 0.55, -0.35]} s={[0.65, 0.18, 0.7]} m={flat('#3A3450', 0.8)} e={0.07} /></group>)}
      <mesh position={[0.62, 1.3, 0.1]} rotation={[0, PI / 2, 0.35]} material={dark()} castShadow><torusGeometry args={[0.28, 0.035, 10, 32]} /></mesh>
      <Tube pts={[[0.62, 1.3, 0.1], [1.05, 1.1, 0.0]]} a={0.035} m={dark()} />
      <Wheel x={2.0} z={1.02} ang={ang} /><Wheel x={-1.9} z={1.02} ang={ang + (n === 18 && t > T.wheels ? (t - T.wheels) * 7 : 0)} /><Wheel x={2.0} z={-1.02} ang={ang} /><Wheel x={-1.9} z={-1.02} ang={ang} />
      <Pool p={[0, 0.01, 0]} w={7.6} d={3.4} />
      {/* radiator, four-cylinder engine, gearbox, shaft, differential, axles, exhaust */}
      <Bx p={[2.98, 1.0, 0]} s={[0.1, 0.72, 1.3]} m={dark()} />
      {Array.from({ length: 9 }, (_, i) => <Bx key={i} p={[3.04, 1.0, -0.56 + i * 0.14]} s={[0.02, 0.7, 0.03]} m={steel(night && n === 22 ? '#FF7A30' : '#8A90A0')} e={0.003} />)}
      {/* the engine, standing proud of an open bay so its four cylinders can be seen working */}
      <Bx p={[2.15, 1.04, 0]} s={[1.36, 0.72, 0.62]} m={steel('#5E6A8A')} />
      {[0, 1, 2, 3].map((k) => { const f = carFire(t, k), x = 2.63 - k * 0.32; return <group key={k} position={[x, 0, 0.32]}>
        <Bx p={[0, 1.72, -0.06]} s={[0.29, 0.66, 0.1]} m={steel('#9AA2BC')} />
        <Bx p={[0, 1.71, 0.0]} s={[0.2, 0.57, 0.02]} m={flat('#1A1626', 0.8)} e={0.003} />
        <Bx p={[0, 1.54 + 0.2 * (1 - f), 0.018]} s={[0.19, 0.13, 0.025]} m={steel('#E4E8F0')} e={0.006} />
        <Bx p={[0, 1.38 + 0.1 * (1 - f), 0.016]} s={[0.05, 0.22, 0.02]} m={steel('#E0A030')} e={0.004} />
        <Bx p={[0, 1.9, 0.015]} s={[0.19, 0.16 * f + 0.01, 0.02]} m={glow('#FF8A20', 6 * f)} e={0.003} />
        {f > 0.05 && <><Halo p={[0, 1.88, 0.14]} s={1.15 * f} col="#FF8A20" o={0.95 * f} /><Halo p={[0, 1.88, 0.2]} s={0.42} col="#FFF0B0" o={f} /></>}
      </group>; })}
      <Bx p={[2.15, 2.1, 0.13]} s={[1.36, 0.14, 0.52]} m={steel('#E8B028')} />
      {[0, 1, 2, 3].map((k) => <group key={k}><Cy p={[2.63 - k * 0.32, 2.23, 0.25]} a={0.035} h={0.13} m={flat('#F4F0E6', 0.3)} n={8} /><Tube pts={[[2.63 - k * 0.32, 2.29, 0.25], [2.5 - k * 0.28, 2.4, 0.0], [1.8, 2.25, -0.3]]} a={0.018} m={flat('#B8302C', 0.45)} n={12} ns /></group>)}
      <Cy p={[1.38, 0.82, 0.1]} a={0.3} h={0.14} r={[0, 0, PI / 2]} m={steel('#B8BCCA')} />
      <Cy p={[0.95, 0.78, 0.1]} a={0.17} b={0.29} h={0.75} r={[0, 0, PI / 2]} m={steel('#E0A030')} />
      <group position={[-0.65, 0.66, 0.12]} rotation={[spin, 0, 0]}><Cy p={[0, 0, 0]} a={0.085} h={2.5} r={[0, 0, PI / 2]} m={steel('#D8DCE6')} />{[-1.15, -0.4, 0.4, 1.15].map((x) => <Bx key={x} p={[x, 0.08, 0]} s={[0.12, 0.05, 0.08]} m={flat('#D8382C')} e={0.005} />)}</group>
      <Sp p={[-1.9, 0.62, 0.1]} a={0.27} m={steel('#3E8A5A')} />
      <Cy p={[-1.9, 0.62, 0]} a={0.075} h={2.0} r={[PI / 2, 0, 0]} m={steel('#B8BCCA')} />
      <Tube pts={[[1.9, 0.75, -0.45], [1.3, 0.42, -0.7], [0, 0.36, -0.75], [-2.4, 0.42, -0.75], [-3.35, 0.45, -0.75]]} a={0.08} m={steel('#8A7A72')} />
      {flow([[2.5, 0.85, 0.35], [1.4, 0.82, 0.12]], n === 18 ? sprog(t, T.spin - 0.1, T.spin + 0.2) : 0)}
      {flow([[1.4, 0.82, 0.12], [0.6, 0.72, 0.12]], pulse(T.gearbox))}
      {flow([[0.6, 0.66, 0.12], [-1.7, 0.66, 0.12]], pulse(T.shaft))}
      {flow([[-1.9, 0.65, 0.3], [-1.9, 0.62, 1.15]], pulse(T.wheels))}
      {n === 18 && t > T.wheels && <Halo p={[-1.9, 0.62, 1.3]} s={1.9} col="#FFC040" o={0.55} />}
      {/* heat rising off the radiator and out of the tail pipe */}
      {(n === 21 || n === 22 || n === 23) && Array.from({ length: 22 }, (_, i) => { const u = (t * 0.75 + i / 22) % 1; return <group key={i}><Halo p={[2.7 + (rnd(i) - 0.5) * 0.9 - u * 0.5, 1.55 + u * 1.7, 0.4 + (rnd(i + 5) - 0.5) * 0.9]} s={0.25 + u * 0.7} col="#FF5A20" o={0.42 * (1 - u) * sprog(t, T.fuels - 0.3, T.fuels + 0.5)} />{i < 12 && <Halo p={[-3.45 - u * 2.4, 0.45 + u * 0.6, -0.75 + (rnd(i + 9) - 0.5) * 0.4]} s={0.2 + u * 0.8} col={i % 2 ? '#FF7A30' : '#B8A8C8'} o={0.4 * (1 - u)} />}</group>; })}
      {n === 23 && <Halo p={[2.1, 1.1, 1.3]} s={3.2} col="#FF6A18" o={0.35 * sprog(t, T.furnace - 0.1, T.furnace + 0.4) * (0.85 + 0.15 * Math.sin(t * 23))} />}
    </group>
  );
};
export const Road: React.FC<{ t: number }> = ({ t }) => {
  const n = shotNo(t), night = n >= 21;
  return (
    <group position={[ROAD[0], 0, 0]}>
      <Scenery t={t} night={night} />
      <Car t={t} />
      {n === 21 && <group position={[-0.2, 0, -3.6]}>
        {[-1.3, 1.3].map((x) => <Cy key={x} p={[x, 1.7, -0.1]} a={0.09} h={3.4} m={steel('#5E6274')} />)}
        <Plate p={[0, 4.25, 0]} w={3.6} h={1.8} k={t < T.road - 0.6 ? 'rd_bb1' : 'rd_bb2'} bg={t < T.road - 0.6 ? '#F4EAD0' : '#FFD24A'} lines={t < T.road - 0.6 ? [["THE FUEL'S", 130, 170], ['ENERGY', 170, 360]] : [['ONLY 12–30%', 150, 180], ['REACHES THE WHEELS', 86, 370]]} px={[1080, 540]} emi={0.75} />
      </group>}
      {n === 22 && t > T.heat - 0.15 && <Plate p={[2.3, 2.75, 0.6]} w={1.0} h={0.45} k="rd_heat" bg="#F2641E" ink="#FFFFFF" lines={[['HEAT', 100, 70]]} px={[300, 135]} emi={0.8} />}
    </group>
  );
};
export const roadLights = (t: number): Fx[] => {
  const n = shotNo(t), x = ROAD[0];
  const f = Math.max(carFire(t, 0), carFire(t, 1), carFire(t, 2), carFire(t, 3));
  const heat = n >= 22 ? 5 : 0;
  return [{ pos: [x + 2.2, 1.5, 1.6], col: '#FF8A28', i: 0.4 + 3.5 * f + heat, rim: 0.7 }, { pos: [x - 0.3, 2.05, 0.8], col: '#FFD8A0', cardCol: '#FFF2E0', i: n >= 21 ? 3.5 : 1.6, rim: 0.5 }];
};

// ---------- the pedals ----------
export const Bike: React.FC<{ t: number }> = ({ t }) => {
  const a = (t - T.bike + 0.6) * 5.2, red = tm('bk_red', null, { color: '#2E8AC8', rough: 0.25, metal: 0.5 }), chrome = steel('#D4D8E2'), tyre = flat('#17151E', 0.85);
  const BB: V3 = [0, 0.75, 0], rear: V3 = [-1.25, 0.82, 0], front: V3 = [1.6, 0.82, 0], seat: V3 = [-0.35, 1.85, 0], head: V3 = [1.1, 1.75, 0];
  const pedal = (ph: number): V3 => [Math.sin(a + ph) * 0.34, BB[1] + Math.cos(a + ph) * 0.34, ph ? -0.24 : 0.24];
  const Leg: React.FC<{ ph: number }> = ({ ph }) => {
    const p = pedal(ph), z = p[2], hip: V3 = [-0.3, 2.15, z], ankle: V3 = [p[0] - 0.1, p[1] + 0.17, z];
    const L1 = 0.82, L2 = 0.82, dx = ankle[0] - hip[0], dy = ankle[1] - hip[1], d = Math.min(Math.hypot(dx, dy), L1 + L2 - 0.01), base = Math.atan2(dy, dx), off = Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d));
    const knee: V3 = [hip[0] + Math.cos(base + off) * L1, hip[1] + Math.sin(base + off) * L1, z];
    const jeans = flat(ph ? '#26305A' : '#35447A', 0.85);
    return (
      <group>
        <Tube pts={[hip, [(hip[0] + knee[0]) / 2, (hip[1] + knee[1]) / 2, z], knee]} a={0.12} m={jeans} n={8} /><Sp p={knee} a={0.12} m={jeans} />
        <Tube pts={[knee, [(knee[0] + ankle[0]) / 2, (knee[1] + ankle[1]) / 2, z], ankle]} a={0.095} m={jeans} n={8} />
        <Bx p={[p[0] + 0.02, p[1] + 0.11, z]} s={[0.36, 0.14, 0.17]} m={flat('#F2A81E', 0.5)} e={0.06} /><Bx p={[p[0] + 0.02, p[1] + 0.045, z]} s={[0.38, 0.04, 0.18]} m={flat('#F4F0E6', 0.6)} e={0.01} />
      </group>
    );
  };
  const push = Math.sin(a) > 0 ? 1 : 0;
  return (
    <group position={[BIKE[0], 0, 0]}>
      <Bx p={[0, -0.1, 0]} s={[24, 0.2, 10]} m={pm('wood_floor', '#B07848', [10, 4])} e={0} />
      <Bx p={[0, 3, -2.2]} s={[24, 8, 0.2]} m={pm('brick', '#B8605A', [10, 4])} e={0} ns />
      {[rear, front].map((w, i) => <group key={i} position={[w[0], w[1], -0.05]} rotation={[0, 0, -a * 0.9]}>
        <mesh material={tyre} castShadow><torusGeometry args={[0.74, 0.065, 12, 48]} /></mesh><mesh material={chrome}><torusGeometry args={[0.66, 0.025, 8, 48]} /></mesh>
        {Array.from({ length: 14 }, (_, k) => <Cy key={k} p={[0, 0, 0]} a={0.006} h={1.3} r={[0, 0, (k * PI) / 14]} m={chrome} n={6} />)}<Cy p={[0, 0, 0]} a={0.08} h={0.14} r={[PI / 2, 0, 0]} m={chrome} />
      </group>)}
      {([[BB, seat], [BB, head], [seat, head], [BB, rear], [seat, rear], [head, front]] as [V3, V3][]).map(([p, q], i) => <Tube key={i} pts={[p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0], q]} a={0.048} m={red} n={6} />)}
      <Tube pts={[seat, [-0.4, 2.02, 0]]} a={0.035} m={chrome} n={4} /><Bx p={[-0.42, 2.07, 0]} s={[0.46, 0.08, 0.18]} m={tyre} e={0.04} />
      <Tube pts={[head, [1.04, 2.08, 0], [1.24, 2.14, 0]]} a={0.035} m={chrome} n={8} /><Bx p={[1.24, 2.14, 0]} s={[0.14, 0.08, 0.62]} m={tyre} e={0.035} />
      {/* chain wheel, chain, cranks and pedals */}
      <group position={[BB[0], BB[1], 0.13]} rotation={[0, 0, -a]}><mesh material={chrome} castShadow><torusGeometry args={[0.25, 0.028, 8, 48]} /></mesh>{Array.from({ length: 30 }, (_, i) => <group key={i} rotation={[0, 0, (i / 30) * PI * 2]}><Bx p={[0, 0.28, 0]} s={[0.022, 0.05, 0.03]} m={chrome} e={0.003} /></group>)}{[0, 1, 2, 3].map((i) => <Bx key={i} p={[0, 0, 0]} s={[0.04, 0.48, 0.02]} r={[0, 0, (i * PI) / 4]} m={chrome} />)}</group>
      {[0.28, -0.28].map((dy) => <Tube key={dy} pts={[[0, BB[1] + dy, 0.13], [rear[0], rear[1] + dy * 0.4, 0.13]]} a={0.014} m={dark()} n={2} />)}
      {[0, PI].map((ph) => { const p = pedal(ph); return <group key={ph}><Tube pts={[[0, BB[1], p[2] * 0.75], [p[0], p[1], p[2] * 0.75]]} a={0.036} m={steel('#C8503C')} n={2} /><Bx p={p} s={[0.24, 0.05, 0.19]} m={dark()} /></group>; })}
      <Leg ph={0} /><Leg ph={PI} />
      <Pool p={[0.2, 0, 0]} w={3.6} d={0.9} />
      <Plate p={[0.1, 0.24, 1.0]} w={1.5} h={0.4} k={'bk_' + push} bg="#FFD24A" lines={[['PUSH ↓  =  TURN ↻', 62, 76]]} px={[570, 150]} />
      {[-2.6, 2.7].map((x, i) => <group key={x} position={[x, 0, -1.6]}><Bx p={[0, 0.45, 0]} s={[0.9, 0.9, 0.7]} m={pm('wood_floor', '#C89058', [1, 1])} /><Cy p={[0, 1.1, 0]} a={0.17} h={0.4} m={steel(i ? '#C8503C' : '#3E6AA0')} /></group>)}
      <group position={[-1.1, 3.9, -0.7]}><Cy p={[0, 1, 0]} a={0.015} h={1.7} m={dark()} /><Cy p={[0, 0.1, 0]} a={0.1} b={0.36} h={0.28} m={steel('#2E7A6A')} /><mesh position={[0, -0.06, 0]} material={glow('#FFD890', 2.8)}><sphereGeometry args={[0.1, 14, 10]} /></mesh><Halo p={[0, -0.06, 0.1]} s={1.3} col="#FFB050" o={0.4} /></group>
    </group>
  );
};
export const bikeLights = (_t: number): Fx[] => [{ pos: [BIKE[0] + 1.2, 3.0, 2.4], col: '#FFD092', i: 18, rim: 1 }, { pos: [BIKE[0] - 2.6, 1.8, 1.8], col: '#7A96FF', i: 12, rim: 0 }];
