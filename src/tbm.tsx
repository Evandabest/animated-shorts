// The main set: a city street, the ground cut open under it, and the tunnel boring machine with the tunnel it leaves behind.
// Parts follow an earth-pressure-balance machine: cutting wheel, pressurised chamber and bulkhead, screw conveyor, belt, thrust jacks,
// segment erector, shield skin, precast segment rings and grout behind the tail. All a function of t.
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { V3, T, shotNo, cutOf, machineX, ringFront, segSeat, groutFill, spinAng, sinkAt, AXIS, BORE, RO, RI, DECK, STREET, clamp, lerp, rnd, sprog, prog } from './cues';
import { Bx, Cy, Sp, Tube, Pool, txt, tm, flat, glow, pm, paint, Boxes, Inst } from './kit';
import { steel, Halo, Plate } from './parts';
import type { Fx } from './world';

const PI = Math.PI;
const skyTex = (night: boolean) => night
  ? txt('sk_n', 64, 512, '#000', [], (g) => { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#100E36'); gr.addColorStop(0.6, '#32246C'); gr.addColorStop(1, '#8A4C88'); g.fillStyle = gr; g.fillRect(0, 0, 64, 512); })
  : txt('sk_d', 64, 512, '#000', [], (g) => { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#3A3E9A'); gr.addColorStop(0.45, '#9A62A8'); gr.addColorStop(0.72, '#F59A6A'); gr.addColorStop(1, '#FFD890'); g.fillStyle = gr; g.fillRect(0, 0, 64, 512); });
const SKYM = new Map<boolean, THREE.Material>();
export const Sky: React.FC<{ night?: boolean; y?: number }> = ({ night = false, y = STREET }) => {
  let m = SKYM.get(night); if (!m) { m = new THREE.MeshBasicMaterial({ map: skyTex(night), side: THREE.BackSide, fog: false, toneMapped: false }); SKYM.set(night, m); }
  return <group><mesh position={[0, y + 24, 0]} material={m} userData={{ auditSkip: true }}><cylinderGeometry args={[140, 140, 56, 40, 1, true]} /></mesh>
    {night && Array.from({ length: 120 }, (_, i) => <mesh key={i} position={[(rnd(i) - 0.5) * 220, y + 8 + rnd(i + 1) * 40, -120]} material={glow('#E8E4FF', 2)}><sphereGeometry args={[0.14 + rnd(i + 4) * 0.16, 6, 4]} /></mesh>)}</group>;
};

// a building with stepped roof, window frames and lit panes
export const Block: React.FC<{ p: V3; w: number; h: number; d: number; col: string; seed: number; lit?: number }> = ({ p, w, h, d, col, seed, lit = 0.45 }) => {
  const nx = Math.max(2, Math.floor(w / 0.75)), ny = Math.max(2, Math.floor((h - 0.8) / 0.85));
  const [frames, panes, warm] = useMemo(() => {
    const f: Inst[] = [], a: Inst[] = [], b: Inst[] = [];
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const x = -w / 2 + (i + 0.5) * (w / nx), y = 1.05 + j * 0.85, z = d / 2;
      f.push({ p: [x, y, z + 0.015], s: [0.46, 0.6, 0.04], c: '#EAD8C0' }, { p: [x, y - 0.33, z + 0.05], s: [0.54, 0.07, 0.1], c: '#D8C4AC' });
      (rnd(seed + i * 13 + j * 7) < lit ? b : a).push({ p: [x, y, z + 0.04], s: [0.36, 0.5, 0.02], c: rnd(seed + i + j) < 0.5 ? '#FFD890' : '#FFC070' });
      f.push({ p: [x, y, z + 0.055], s: [0.025, 0.5, 0.01], c: '#8A7A70' });
    }
    return [f, a, b];
  }, [w, h, d, seed]);
  return (
    <group position={p}>
      <Bx p={[0, h / 2, 0]} s={[w, h, d]} m={pm('brick', col, [w / 2, h / 2])} e={0.03} />
      <Bx p={[0, h + 0.08, 0]} s={[w + 0.22, 0.18, d + 0.22]} m={flat('#E8D4B8', 0.8)} />
      <Bx p={[0, 0.62, d / 2 + 0.03]} s={[w, 0.12, 0.08]} m={flat('#E8D4B8', 0.8)} />
      <Bx p={[w * 0.2, h + 0.38, 0]} s={[w * 0.3, 0.45, d * 0.5]} m={pm('brick', col, [1, 1])} />
      <Cy p={[-w * 0.25, h + 0.6, 0]} a={0.3} h={0.6} m={steel('#8A6A58')} /><mesh position={[-w * 0.25, h + 1.05, 0]} material={steel('#6A5A62')} castShadow><coneGeometry args={[0.34, 0.3, 20]} /></mesh>
      <Bx p={[-w * 0.1, 0.45, d / 2 + 0.02]} s={[0.55, 0.9, 0.05]} m={flat('#4A2E3A', 0.6)} />
      <Boxes list={frames} m={flat('#FFFFFF', 0.7)} ns />
      <Boxes list={panes} m={flat('#3A4470', 0.2, 0.4)} ns />
      <Boxes list={warm} m={tm('win_warm', null, { color: '#000000', emissive: '#FFC878', emi: 1.25, rough: 1 })} ns />
    </group>
  );
};
export const Lamp: React.FC<{ p: V3; on?: number }> = ({ p, on = 1 }) => <group position={p}><Cy p={[0, 1.3, 0]} a={0.055} h={2.6} m={steel('#4E5266')} /><Cy p={[0, 0.08, 0]} a={0.12} b={0.16} h={0.16} m={steel('#4E5266')} /><Bx p={[0.22, 2.58, 0]} s={[0.5, 0.06, 0.06]} m={steel('#4E5266')} /><mesh position={[0.45, 2.5, 0]} material={glow('#FFD890', 3 * on)}><sphereGeometry args={[0.11, 14, 10]} /></mesh><Halo p={[0.45, 2.5, 0.1]} s={1.3} col="#FFB050" o={0.45 * on} /></group>;
export const Tree: React.FC<{ p: V3; s?: number; seed?: number }> = ({ p, s = 1, seed = 1 }) => <group position={p} scale={s}><Cy p={[0, 0.6, 0]} a={0.09} h={1.2} m={flat('#5A3A2E', 0.9)} n={8} />{Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[(rnd(seed + i) - 0.5) * 0.9, 1.35 + rnd(seed + i + 4) * 0.8, (rnd(seed + i + 9) - 0.5) * 0.7]} material={flat(['#3E7A5A', '#548A50', '#2E6A5A'][i % 3], 0.9)} castShadow><icosahedronGeometry args={[0.34 + rnd(seed + i + 2) * 0.18, 1]} /></mesh>)}</group>;

// loose stones pressed into a cut face
export const pebbles = (seed: number, n: number, x0: number, x1: number, y0: number, y1: number, z = 0.02, cols = ['#C8A080', '#8A6458', '#E0BC94', '#6E5066']): Inst[] =>
  Array.from({ length: n }, (_, i) => { const s = 0.04 + rnd(seed + i * 3) ** 3 * 0.26; return { p: [lerp(x0, x1, rnd(seed + i)), lerp(y0, y1, rnd(seed + i + 500)), z] as V3, s: [s, s * (0.5 + rnd(seed + i + 9) * 0.5), 0.06] as V3, c: cols[i % cols.length], r: (rnd(seed + i + 11) - 0.5) * 0.6 }; });
export const Stones: React.FC<{ list: Inst[] }> = ({ list }) => { const g = useMemo(() => new THREE.IcosahedronGeometry(0.62, 0), []); return <Boxes list={list} m={flat('#FFFFFF', 0.85)} geo={g} ns />; };
export const Layer: React.FC<{ x0: number; x1: number; y0: number; y1: number; col: string; plate?: 'sand' | 'concrete' | 'brick'; z0?: number; z1?: number }> = ({ x0, x1, y0, y1, col, plate = 'sand', z0 = -4, z1 = 0 }) =>
  x1 - x0 < 0.01 || y1 - y0 < 0.01 ? null : <Bx p={[(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]} s={[x1 - x0, y1 - y0, z1 - z0]} m={pm(plate, col, [Math.max(1, Math.round((x1 - x0) / 4)), Math.max(1, Math.round((y1 - y0) / 3))])} e={0} />;

// ---------- the ground and the city on top of it ----------
const SHAFT_X: [number, number] = [-9.4, -7.4];
const City: React.FC<{ t: number; night: boolean }> = ({ t, night }) => {
  const n = shotNo(t), sink = sinkAt(t), lit = night ? 0.65 : 0.4;
  const stones = useMemo(() => [...pebbles(1, 420, -30, 40, -7, -0.4), ...pebbles(2, 140, -30, SHAFT_X[0] - 0.2, 4.8, 9), ...pebbles(3, 260, SHAFT_X[1] + 0.2, 40, 4.8, 9)], []);
  const above: [number, number, string, 'sand' | 'concrete'][] = [[AXIS + BORE, 6.0, '#A8705A', 'sand'], [6.0, 7.8, '#C89466', 'sand'], [7.8, STREET - 0.3, '#8A6A70', 'concrete']];
  return (
    <group>
      <Sky night={night} />
      <Layer x0={-36} x1={46} y0={-12} y1={-3.6} col="#6A5478" plate="concrete" />
      <Layer x0={-36} x1={46} y0={-3.6} y1={AXIS - BORE} col="#B07A58" />
      {above.map(([y0, y1, c, pl]) => <group key={y0}><Layer x0={-36} x1={SHAFT_X[0]} y0={y0} y1={y1} col={c} plate={pl} /><Layer x0={SHAFT_X[1]} x1={46} y0={y0} y1={y1} col={c} plate={pl} /></group>)}
      {[-3.6, AXIS - BORE - 0.05, 6.0, 7.8].map((y, i) => <Bx key={i} p={[5, y, 0.01]} s={[82, 0.05, 0.01]} m={flat('#4A3450', 0.9)} e={0.001} ns />)}
      <Stones list={stones} />
      {/* buried services: a water main, a sewer and cables, seen end on */}
      {([[-4.6, 8.5, 0.34, '#3E8AA8'], [1.0, 8.2, 0.22, '#C85A3E'], [6.2, 8.6, 0.14, '#E8B028'], [15, 7.4, 0.5, '#6A8A5A']] as [number, number, number, string][]).map(([x, y, r, c]) => <group key={x} position={[x, y, 0.04]} rotation={[PI / 2, 0, 0]}><Cy p={[0, 0, 0]} a={r} h={0.12} m={steel(c)} /><Cy p={[0, 0.062, 0]} a={r * 0.62} h={0.01} m={flat('#1E1426', 0.9)} ns /></group>)}
      {/* pile foundations under the blocks */}
      {[-14.4, -13.2, -5.0, -3.9, -2.8, 4.6, 5.6, 19, 20.2].map((x) => <Bx key={x} p={[x, STREET - 1.15, -0.02]} s={[0.22, 1.7, 0.1]} m={pm('concrete', '#B8ACB0', [1, 2])} e={0.04} />)}
      {/* pavement, road and everything standing on it */}
      <Layer x0={-36} x1={SHAFT_X[0]} y0={STREET - 0.3} y1={STREET} col="#8E8AA0" plate="concrete" />
      <Layer x0={SHAFT_X[1]} x1={46} y0={STREET - 0.3} y1={STREET} col="#8E8AA0" plate="concrete" />
      <Bx p={[5, STREET - 0.27, -44]} s={[82, 0.5, 80]} m={pm('asphalt', '#55506A', [20, 20])} e={0} ns />
      {Array.from({ length: 40 }, (_, i) => <Bx key={i} p={[-32 + i * 2, STREET + 0.004, -0.02]} s={[0.04, 0.008, 0.06]} m={flat('#3A344A', 0.8)} e={0.001} ns />)}
      <Block p={[-14, STREET, -4.4]} w={3.6} h={5.2} d={2.4} col="#B86A58" seed={3} lit={lit} />
      <group position={[-3.8, STREET - 0.34 * sink, -3.0]} rotation={[0, 0, 0.055 * sink]}>
        <Block p={[0, 0, 0]} w={3.4} h={4.4} d={2.2} col="#C87A52" seed={11} lit={lit} />
        {n >= 19 && n <= 20 && [[-1.3, 1.5], [1.3, 1.5], [-1.3, 3.2], [1.3, 3.2], [0, 0.95]].map(([x, y], i) => { const on = n === 19 ? sprog(t, T.sensors - 0.25 + i * 0.09, T.sensors - 0.1 + i * 0.09) : 1; const c = sink > 0.25 ? '#FF3A2A' : '#3CFF9A'; return on > 0 && <group key={i} position={[x, y, 1.22]}><Bx p={[0, 0, 0]} s={[0.24, 0.3, 0.1]} m={flat('#F4F0E6', 0.4)} e={0.03} /><mesh position={[0, 0.03, 0.06]} material={glow(c, 5)}><sphereGeometry args={[0.07, 12, 8]} /></mesh><Halo p={[0, 0.03, 0.14]} s={0.55 + 0.25 * Math.max(0, Math.sin(t * 9 - i))} col={c} o={0.7} /></group>; })}
      </group>
      <Block p={[1.0, STREET, -5.2]} w={3.2} h={6.4} d={2.4} col="#7A6AA0" seed={23} lit={lit} />
      <Block p={[5.2, STREET, -4.6]} w={3.0} h={3.8} d={2.2} col="#5E8A88" seed={31} lit={lit} />
      <Block p={[19.8, STREET, -4.4]} w={3.8} h={5.0} d={2.4} col="#C88A50" seed={41} lit={lit} />
      {Array.from({ length: 22 }, (_, i) => <Block key={i} p={[-44 + i * 4.6 + rnd(i) * 1.4, STREET, -15 - rnd(i + 2) * 12]} w={2.6 + rnd(i + 3) * 1.4} h={4 + rnd(i + 5) * 7} d={2} col={['#8A5A78', '#6A5A90', '#A8685A', '#5A6A8A'][i % 4]} seed={60 + i} lit={lit} />)}
      {[-11.4, -0.9, 7.2, 17.4].map((x) => <Lamp key={x} p={[x, STREET, -1.9]} />)}
      {[-12.6, 8.6, 10.8, 13.0, 15.2].map((x, i) => <Tree key={x} p={[x, STREET, -5.2 - (i % 2)]} s={0.9 + rnd(i) * 0.3} seed={i * 7} />)}
      <group position={[2.0, STREET, -2.1]}><Bx p={[0, 0.42, 0]} s={[1.3, 0.09, 0.45]} m={pm('wood_floor', '#C07848', [1, 1])} /><Bx p={[0, 0.72, -0.22]} s={[1.3, 0.36, 0.07]} m={pm('wood_floor', '#C07848', [1, 1])} />{[-0.55, 0.55].map((x) => <Bx key={x} p={[x, 0.2, 0]} s={[0.09, 0.4, 0.4]} m={steel('#4E5266')} />)}<Pool p={[0, 0.01, 0]} w={1.6} d={0.7} /></group>
      {/* the coffee she is holding steams */}
      {n <= 2 && [0, 1, 2].map((i) => { const u = (t * 0.6 + i / 3) % 1; return <Halo key={i} p={[3.66 + Math.sin(u * 5 + i) * 0.05, STREET + 1.12 + u * 0.55, -0.5]} s={0.1 + u * 0.22} col="#FFF0E0" o={0.35 * (1 - u)} />; })}
      {/* the park with the tennis court */}
      <group position={[12.3, STREET, -2.1]}>
        <Bx p={[0, 0.012, 0]} s={[8.4, 0.024, 3.0]} m={pm('grass', '#4E9A68', [4, 2])} e={0} />
        {[-1.35, -0.95, 0.95, 1.35].map((z) => <Bx key={z} p={[0, 0.03, z]} s={[8, 0.012, 0.05]} m={flat('#F8F4E8', 0.6)} e={0.002} ns />)}
        {[-4, -2.2, 0, 2.2, 4].map((x) => <Bx key={x} p={[x, 0.03, 0]} s={[0.05, 0.012, 2.7]} m={flat('#F8F4E8', 0.6)} e={0.002} ns />)}
        {[-1.45, 1.45].map((z) => <Cy key={z} p={[0, 0.28, z]} a={0.035} h={0.56} m={steel('#D8DCE6')} />)}
        {Array.from({ length: 9 }, (_, i) => <Bx key={i} p={[0, 0.28, -1.36 + i * 0.34]} s={[0.015, 0.4, 0.012]} m={flat('#F8F4E8', 0.6)} e={0.001} ns />)}
        {[0.1, 0.28, 0.48].map((y) => <Bx key={y} p={[0, y, 0]} s={[0.02, 0.02, 2.9]} m={flat('#F8F4E8', 0.6)} e={0.002} ns />)}
      </group>
      {n === 18 && <group>
        {[[8.3, 16.3]].map(([a, b]) => <group key={a}>
          <Bx p={[(a + b) / 2, STREET + 0.9, 0.0]} s={[b - a, 0.09, 0.05]} m={glow('#FFE070', 3)} ns />
          {[a, b].map((x) => <Bx key={x} p={[x, STREET + 0.9, 0.0]} s={[0.09, 0.6, 0.05]} m={glow('#FFE070', 3)} ns />)}
          <Plate p={[12.3, STREET + 2.0, -0.2]} w={5.2} h={1.1} k="court" bg="#FFD24A" lines={[['1 TENNIS COURT ≈ 24 m', 112, 170]]} emi={0.7} />
          {machineX(t) > 2.1 && <Bx p={[(a + 6.3 + machineX(t)) / 2, AXIS + BORE + 0.45, 0.06]} s={[6.3 + machineX(t) - a, 0.16, 0.05]} m={glow('#FFE070', 3.4)} ns />}
          <Bx p={[a, AXIS + BORE + 0.45, 0.06]} s={[0.1, 0.55, 0.05]} m={glow('#FFE070', 3)} ns />
        </group>)}
      </group>}
      {/* compensation grouting: pipes down under the leaning block, and the grout swelling there */}
      {n === 20 && t > T.pump - 0.5 && <group>
        {[[-0.4, -2.8, 7.8], [-0.1, -3.9, 7.4], [-7.0, -4.8, 7.6]].map(([x0, x1, y1], i) => { const u = sprog(t, T.pump - 0.45 + i * 0.08, T.pump + 0.05 + i * 0.08); const a: V3 = [x0, STREET + 0.25, 0.14], b: V3 = [lerp(x0, x1, u), lerp(STREET + 0.25, y1, u), 0.14]; const g = sprog(t, T.pump + 0.15 + i * 0.1, T.hold + 0.5); return <group key={i}>
          <Tube pts={[a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.14], b]} a={0.075} m={steel('#E0A030')} n={6} />
          <Cy p={[x0, STREET + 0.3, 0.14]} a={0.14} h={0.2} m={steel('#C8503C')} />
          {g > 0 && [0, 1, 2, 3, 4].map((k) => <mesh key={k} position={[x1 + (rnd(i * 9 + k) - 0.5) * 0.9 * g, y1 + (rnd(i * 9 + k + 3) - 0.6) * 0.45 * g, 0.08]} scale={[g * (0.3 + 0.2 * rnd(k)), g * 0.22, 0.08]} material={flat('#D8CCB4', 0.7, 0, { emissive: '#B89868', emi: 0.35 })}><sphereGeometry args={[1, 14, 10]} /></mesh>)}
        </group>; })}
        <Plate p={[-3.6, 6.3, 0.2]} w={2.6} h={0.55} k="grout_up" bg="#FFD24A" lines={[['PUMPING GROUT', 82, 85]]} emi={0.7} />
      </group>}
      {n === 20 && sink > 0.02 && [0, 1, 2, 3, 4].map((i) => <Bx key={i} p={[-1.85 + (i % 2) * 0.07, STREET - 0.06 - i * 0.14, 0.02]} s={[0.035, 0.2, 0.02]} r={[0, 0, (i % 2 ? -0.6 : 0.6)]} m={flat('#241830', 0.9)} e={0.002} ns />)}
    </group>
  );
};

// ---------- the shaft where the dirt goes up ----------
const Muck: React.FC<{ t: number }> = ({ t }) => {
  const soil = flat('#A0684A', 0.95), mx = (SHAFT_X[0] + SHAFT_X[1]) / 2;
  return (
    <group>
      <Bx p={[mx, (AXIS + BORE + STREET) / 2, -2.4]} s={[2.0, STREET - AXIS - BORE, 0.3]} m={pm('concrete', '#8A86A8', [1, 2])} e={0} />
      {SHAFT_X.map((x) => <Bx key={x} p={[x, (AXIS + BORE + STREET) / 2, -0.6]} s={[0.14, STREET - AXIS - BORE, 1.4]} m={steel('#7A7E96')} />)}
      {[5.2, 6.4, 7.6, 8.8].map((y) => <Bx key={y} p={[mx, y, -2.2]} s={[2.0, 0.09, 0.12]} m={steel('#D8A030')} />)}
      {[-0.32, 0.32].map((dx) => <Bx key={dx} p={[mx + dx, 6.9, -0.9]} s={[0.07, 7.6, 0.07]} m={steel('#B8BCCA')} />)}
      {Array.from({ length: 10 }, (_, i) => { const u = (t * 0.17 + i / 10) % 1, y = 3.5 + u * 7.3; return <group key={i} position={[mx, y, -0.9]}><Bx p={[0, 0, 0]} s={[0.66, 0.26, 0.42]} m={steel('#D8A030')} /><mesh position={[0, 0.17, 0]} scale={[0.3, 0.16, 0.18]} material={soil} castShadow><icosahedronGeometry args={[1, 1]} /></mesh></group>; })}
      <Bx p={[mx + 0.5, 10.75, -0.9]} s={[1.9, 0.14, 0.6]} r={[0, 0, -0.12]} m={steel('#4E5266')} />
      {Array.from({ length: 12 }, (_, i) => { const u = (t * 1.1 + i / 12) % 1; return <mesh key={i} position={[mx + 1.4 + u * 0.55, 10.62 - u * u * 0.62, -0.9 + (rnd(i) - 0.5) * 0.3]} scale={0.06 + rnd(i + 4) * 0.05} material={soil}><icosahedronGeometry args={[1, 0]} /></mesh>; })}
      {/* the truck */}
      {shotNo(t) === 8 && <group position={[-5.9, STREET, -0.95]}>
        <Bx p={[-0.15, 0.62, 0]} s={[1.75, 0.5, 0.95]} m={steel('#D84A32')} e={0.05} /><Bx p={[1.15, 0.78, 0]} s={[0.75, 0.92, 0.95]} m={steel('#E8B028')} e={0.12} />
        <Bx p={[1.28, 0.98, 0.48]} s={[0.36, 0.34, 0.02]} m={flat('#3A4470', 0.15, 0.5)} /><mesh position={[1.54, 0.55, 0.3]} material={glow('#FFF0C0', 3)}><sphereGeometry args={[0.07, 10, 8]} /></mesh>
        {[-0.7, 0.05, 1.15].map((x) => <group key={x} position={[x, 0.25, 0.5]} rotation={[PI / 2, 0, 0]}><Cy p={[0, 0, 0]} a={0.25} h={0.18} m={flat('#17151E', 0.85)} /><Cy p={[0, 0.095, 0]} a={0.11} h={0.02} m={steel('#C8CCD8')} /></group>)}
        {Array.from({ length: 11 }, (_, i) => <mesh key={i} position={[-0.85 + (i % 6) * 0.28, 0.92 + rnd(i) * 0.12, (rnd(i + 3) - 0.5) * 0.5]} scale={0.17 + rnd(i + 7) * 0.09} material={soil} castShadow><icosahedronGeometry args={[1, 1]} /></mesh>)}
        <Pool p={[0.2, 0, 0]} w={3.0} d={1.2} />
      </group>}
    </group>
  );
};

// ---------- tunnel lining ----------
const ARC = PI / 4;
const segGeo = (() => { let g: THREE.BufferGeometry | null = null; return () => { if (g) return g;
  const s = new THREE.Shape(), a0 = -ARC / 2 + 0.008, a1 = ARC / 2 - 0.008;
  s.absarc(0, 0, RO, a0 - PI / 2, a1 - PI / 2, false); s.absarc(0, 0, RI, a1 - PI / 2, a0 - PI / 2, true); s.closePath();
  const q = new THREE.ExtrudeGeometry(s, { depth: 0.93, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.015, bevelSegments: 1, curveSegments: 10 });
  q.translate(0, 0, -0.465); q.rotateY(PI / 2); g = q; return g; }; })();
// phi: 0 = the floor, PI = the crown, always on the far side of the cut
export const Segment: React.FC<{ x: number; phi: number; col?: string; dr?: number }> = ({ x, phi, col = '#B4AEC0', dr = 0 }) => (
  <group position={[x, AXIS, 0]} rotation={[phi, 0, 0]}>
    <mesh geometry={segGeo()} material={pm('concrete', col, [1, 1])} position={[0, -dr, 0]} castShadow receiveShadow />
    {[-0.27, 0.27].map((dx) => [-0.24, 0.24].map((a) => <group key={dx + ':' + a} rotation={[a, 0, 0]}><Bx p={[dx, -(RI + 0.01) - dr, 0]} s={[0.16, 0.02, 0.1]} m={flat('#4A4458', 0.8)} e={0.003} ns /></group>))}
  </group>
);
const PHI = [0, 1, 2, 3].map((k) => ARC * (k + 0.5));
const Lining: React.FC<{ t: number }> = ({ t }) => {
  const n = shotNo(t), front = ringFront(t), building = n === 13 || n === 14, done = building ? 1 : front;
  const fill = groutFill(t), m = machineX(t), tail = 1.4 + m;
  const list: number[] = []; for (let x = -24; x < done; x++) list.push(x);
  const groutTo = Math.min(tail, n === 15 || building ? 1 : front);
  const gm = pm('concrete', '#C8B490', [20, 1]);
  return (
    <group>
      {list.map((x) => PHI.map((phi, k) => <Segment key={x + ':' + k} x={x + 0.5} phi={phi} col={(x + k) % 2 ? '#B4AEC0' : '#A49EB6'} />))}
      {/* joints between rings */}
      {list.map((x) => <group key={'j' + x}>{[AXIS - RO + 0.14, AXIS + RO - 0.14].map((y) => <Bx key={y} p={[x, y, 0.005]} s={[0.035, 0.29, 0.02]} m={flat('#3A3450', 0.8)} e={0.002} ns />)}</group>)}
      {/* grout in the gap between the rings and the soil */}
      {[AXIS - (RO + BORE) / 2, AXIS + (RO + BORE) / 2].map((y, i) => <group key={i}>
        <Bx p={[(-24 + groutTo) / 2, y, -0.12]} s={[groutTo + 24, BORE - RO, 0.22]} m={gm} e={0} />
        {(n === 15) && fill > 0.02 && <Bx p={[1 + 0.5 * fill * (tail - 1) * 2 / 2, y, -0.1]} s={[fill * 1.0, BORE - RO, 0.26]} m={flat('#FFD890', 0.6, 0, { emissive: '#E8A040', emi: 0.6 })} e={0.02} />}
      </group>)}
      {n === 15 && <group>
        {[AXIS + BORE - 0.09, AXIS - BORE + 0.09].map((y, i) => <group key={i}><Tube pts={[[3.6, i ? y + 0.6 : y - 0.6, 0.05], [2.4, i ? y + 0.3 : y - 0.3, 0.08], [1.75, y, 0.08]]} a={0.055} m={steel('#E0A030')} n={16} />
          {fill > 0 && fill < 1 && [0, 1, 2, 3, 4, 5].map((k) => { const u = (t * 2.4 + k / 6) % 1; return <mesh key={k} position={[1.75 - u * 0.45, y + (rnd(k) - 0.5) * 0.1, 0.14]} scale={0.07 * (1 - u * 0.4)} material={flat('#FFD890', 0.5, 0, { emissive: '#E8A040', emi: 0.8 })}><sphereGeometry args={[1, 10, 8]} /></mesh>; })}</group>)}
        <Plate p={[1.0, AXIS + BORE + 0.55, 0.2]} w={1.3} h={0.5} k="grout" bg="#FFD24A" lines={[['GROUT', 92, 76]]} emi={0.7} />
      </group>}
    </group>
  );
};

// ---------- the machine ----------
const Jack: React.FC<{ y: number; z: number; from: number; to: number; hot: boolean }> = ({ y, z, from, to, hot }) => {
  const mid = Math.max(from + 0.1, to - 1.25);
  return (
    <group position={[0, y, z]} rotation={[0, 0, 0]}>
      <Bx p={[from + 0.07, 0, 0]} s={[0.12, 0.3, 0.3]} m={steel(hot ? '#FFC040' : '#D8A030')} />
      <group rotation={[0, 0, PI / 2]}>
        <Cy p={[0, -(from + 0.12 + mid) / 2, 0]} a={0.075} h={mid - from - 0.1} m={steel('#E4E8F0')} />
        <Cy p={[0, -(mid + to) / 2, 0]} a={0.14} h={to - mid} m={steel(hot ? '#FF8A30' : '#D84A32')} />
      </group>
      {hot && <Halo p={[from + 0.1, 0, 0.3]} s={0.9} col="#FFB040" o={0.8} />}
    </group>
  );
};
const Arrow: React.FC<{ p: V3; dir: 1 | -1; col: string; s: number }> = ({ p, dir, col, s }) => <group position={p} scale={s}><Bx p={[-0.18 * dir, 0, 0]} s={[0.42, 0.11, 0.05]} m={glow(col, 3)} ns /><mesh position={[0.16 * dir, 0, 0]} rotation={[0, 0, -dir * PI / 2]} material={glow(col, 3)}><coneGeometry args={[0.16, 0.28, 3]} /></mesh></group>;

const Machine: React.FC<{ t: number }> = ({ t }) => {
  const n = shotNo(t), m = machineX(t), a = spinAng(t), front = ringFront(t), building = n === 13 || n === 14;
  const soil = flat('#A0684A', 0.95), mud = flat('#7A4A3A', 0.6), chrome = steel('#E4E8F0');
  const pushing = n === 16 ? t > T.shove - 0.1 : n === 17 ? t > T.push3 - 0.1 : n === 18;
  const jackTo = 3.6 + m, jackFrom = building ? 2.0 + 0.0 : front;
  const hi = n === 11 ? sprog(t, T.steel - 0.2, T.steel + 0.15) : 0;
  const bulk = 4.55 + m;
  const helix = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 161 }, (_, i) => { const u = i / 160, an = u * PI * 2 * 8; return new THREE.Vector3(Math.cos(an) * 0.19, u * 4.2 - 2.1, Math.sin(an) * 0.19); })), 320, 0.035, 8), []);
  const A: V3 = [4.55 + m, 0.95, -0.75], B: V3 = [1.55 + m, 3.55, -1.05];
  const dir = new THREE.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  return (
    <group>
      {/* soil still to be dug */}
      <Layer x0={6.34 + m} x1={46} y0={AXIS - BORE} y1={AXIS + BORE} z0={-2.7} col="#9A6A52" />
      <Stones list={useMemo(() => pebbles(77, 260, 6.4, 34, AXIS - BORE + 0.1, AXIS + BORE - 0.1), []).filter((s) => s.p[0] > 6.5 + m)} />
      <Layer x0={-36} x1={46} y0={AXIS - BORE} y1={AXIS + BORE} z0={-4} z1={-2.6} col="#4A3048" plate="concrete" />
      {/* the shield: the far half of its skin, and its cut edge top and bottom */}
      <mesh position={[(1.4 + 6.0) / 2 + m, AXIS, 0]} rotation={[0, 0, -PI / 2]} material={tm('tbm_skin', null, { color: '#7E86A8', rough: 0.4, metal: 0.55, side: THREE.DoubleSide, emissive: '#FFB040', emi: hi * 0.35 })} receiveShadow>
        <cylinderGeometry args={[BORE - 0.03, BORE - 0.03, 4.6, 48, 1, true, PI / 2, PI]} />
      </mesh>
      {[2.0, 3.1, 4.2].map((x) => <mesh key={x} position={[x + m, AXIS, 0]} rotation={[0, PI / 2, 0]} material={steel('#5E6688')}><torusGeometry args={[BORE - 0.09, 0.045, 8, 48, PI]} /></mesh>)}
      {[AXIS - BORE + 0.1, AXIS + BORE - 0.1].map((y) => <group key={y}><Bx p={[3.7 + m, y, 0.05]} s={[4.6, 0.17, 0.12]} m={steel('#E8A030')} />{Array.from({ length: 11 }, (_, i) => <mesh key={i} position={[1.6 + i * 0.42 + m, y, 0.12]} material={chrome}><sphereGeometry args={[0.035, 8, 6]} /></mesh>)}
        {hi > 0 && <Bx p={[3.7 + m, y, 0.13]} s={[4.6, 0.06, 0.02]} m={glow('#FFD060', 4 * hi)} ns />}</group>)}
      {/* loose soil pressing down on the shield, held off */}
      {n === 11 && Array.from({ length: 34 }, (_, i) => { const u = (t * (0.9 + rnd(i) * 0.5) + rnd(i + 3)) % 1; return <mesh key={i} position={[1.7 + rnd(i) * 4 + m, AXIS + BORE + 0.55 - u * 0.5, 0.1]} scale={0.05 + rnd(i + 7) * 0.07} material={soil}><icosahedronGeometry args={[1, 0]} /></mesh>; })}
      {/* pressure bulkhead */}
      <mesh position={[bulk, AXIS, 0]} rotation={[0, 0, -PI / 2]} material={steel('#9298B4')} castShadow receiveShadow><cylinderGeometry args={[BORE - 0.14, BORE - 0.14, 0.16, 48, 1, false, PI / 2, PI]} /></mesh>
      <Bx p={[bulk, AXIS, -0.06]} s={[0.2, 2 * BORE - 0.3, 0.14]} m={steel('#B8BCD0')} />
      {Array.from({ length: 10 }, (_, i) => <mesh key={i} position={[bulk - 0.11, AXIS - 2.0 + i * 0.44, 0.02]} material={chrome}><sphereGeometry args={[0.045, 8, 6]} /></mesh>)}
      {/* the chamber, packed with dug mud */}
      <Bx p={[5.27 + m, AXIS, -0.45]} s={[1.24, 2 * BORE - 0.45, 0.2]} m={mud} e={0.02} />
      {Array.from({ length: 80 }, (_, i) => { const an = a * 0.8 + rnd(i) * PI * 2, r = 0.2 + rnd(i + 5) * 0.55; return <mesh key={i} position={[5.27 + m + Math.cos(an) * r * 0.55, AXIS + (rnd(i + 9) - 0.5) * 4.0 + Math.sin(an) * 0.18, -0.3]} scale={0.07 + rnd(i + 2) * 0.12} material={i % 3 ? mud : soil} userData={{ auditSkip: true }}><icosahedronGeometry args={[1, 1]} /></mesh>; })}
      {n === 12 && <group>
        {[-1.3, 0, 1.3].map((dy) => <group key={dy}>
          <Arrow p={[5.55 + m + 0.08 * Math.sin(t * 9), AXIS + dy, 0.3]} dir={1} col="#FFC040" s={1.15 * sprog(t, T.pushes - 0.1, T.pushes + 0.15)} />
          <Arrow p={[6.95 + m - 0.08 * Math.sin(t * 9), AXIS + dy, 0.3]} dir={-1} col="#40D8FF" s={1.15 * sprog(t, T.against - 0.1, T.against + 0.15)} />
        </group>)}
        <Plate p={[5.1, AXIS + 2.95, 0.3]} w={2.2} h={0.55} k="press" bg="#FFD24A" lines={[['MUD PUSHES BACK', 58, 85]]} emi={0.7 * sprog(t, T.pushes, T.pushes + 0.2)} />
      </group>}
      {/* the cutting wheel: cut through, so its thickness and teeth show */}
      <mesh position={[6.08 + m, AXIS, 0]} rotation={[0, 0, -PI / 2]} material={steel('#B8702E')} castShadow receiveShadow><cylinderGeometry args={[BORE - 0.06, BORE - 0.06, 0.34, 48, 1, false, PI / 2, PI]} /></mesh>
      <Bx p={[6.08 + m, AXIS, -0.05]} s={[0.36, 2 * BORE - 0.12, 0.12]} m={steel('#D8862E')} />
      {Array.from({ length: 16 }, (_, i) => { const an = a + (i * PI) / 8, r = i % 2 ? 2.15 : 1.35, y = Math.cos(an) * r, z = Math.sin(an) * r; return z < 0.55 && <group key={i} position={[6.34 + m, AXIS + y, Math.min(z, 0.06)]} rotation={[0, 0, -PI / 2]}><mesh material={chrome} position={[0, 0.09, 0]} castShadow><coneGeometry args={[0.13, 0.24, 6]} /></mesh><Cy p={[0, -0.02, 0]} a={0.16} h={0.06} m={steel('#5E6688')} /></group>; })}
      <Cy p={[5.3 + m, AXIS, -0.25]} a={0.2} h={1.5} r={[0, 0, PI / 2]} m={steel('#8A90A8')} />
      {/* chips flying off the face */}
      {Array.from({ length: 30 }, (_, i) => { const u = (t * 1.5 + rnd(i)) % 1; return <mesh key={i} position={[6.32 + m - 0.05 * u, AXIS + (rnd(i + 3) - 0.5) * 4.4 - u * u * 0.9, 0.08 + rnd(i + 6) * 0.1]} scale={0.035 + rnd(i + 9) * 0.05} material={soil} userData={{ auditSkip: true }}><icosahedronGeometry args={[1, 0]} /></mesh>; })}
      {/* screw conveyor, lifting the mud out of the chamber */}
      <group position={[(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2]} quaternion={q}>
        <mesh geometry={helix} material={chrome} rotation={[0, a * 3, 0]} />
        <mesh material={tm('tbm_tube', null, { color: '#88A0D0', rough: 0.15, metal: 0.4, transparent: true, side: THREE.DoubleSide })} userData={{ auditSkip: true }}><cylinderGeometry args={[0.27, 0.27, 4.2, 24, 1, true, PI * 0.85, PI * 1.3]} /></mesh>
        {[-2.1, -0.7, 0.7, 2.1].map((y) => <mesh key={y} position={[0, y, 0]} rotation={[PI / 2, 0, 0]} material={steel('#D8A030')}><torusGeometry args={[0.28, 0.045, 8, 28]} /></mesh>)}
        {Array.from({ length: 12 }, (_, i) => { const u = (t * 0.55 + i / 12) % 1; return <mesh key={i} position={[(rnd(i) - 0.5) * 0.12, u * 4 - 2, 0.1]} scale={0.11} material={soil}><icosahedronGeometry args={[1, 1]} /></mesh>; })}
      </group>
      {/* belt conveyor back along the tunnel */}
      <group>
        <Bx p={[(-7.9 + 1.6 + m) / 2, 3.5, -1.1]} s={[1.6 + m + 7.9, 0.08, 0.5]} m={flat('#2A2634', 0.85)} />
        <Bx p={[(-7.9 + 1.6 + m) / 2, 3.4, -0.84]} s={[1.6 + m + 7.9, 0.08, 0.05]} m={steel('#D8A030')} />
        {Array.from({ length: 20 }, (_, i) => -7.6 + i * 0.6).filter((x) => x < 1.6 + m).map((x) => <group key={x} position={[x, 3.4, -1.1]} rotation={[PI / 2, 0, 0]}><Cy p={[0, 0, 0]} a={0.075} h={0.56} m={chrome} n={12} /></group>)}
        {[-6.4, -4.0, -1.6, 0.6].map((x) => <Bx key={x} p={[x, 3.85, -1.45]} s={[0.06, 0.75, 0.06]} m={steel('#8A90A8')} />)}
        {Array.from({ length: 46 }, (_, i) => { const L = 9.4 + m, u = (((i * L) / 46 - t * 1.5) % L + L) % L; return <mesh key={i} position={[-7.8 + u, 3.64 + rnd(i) * 0.04, -1.1 + (rnd(i + 3) - 0.5) * 0.22]} scale={[0.11 + rnd(i + 5) * 0.06, 0.09, 0.11]} material={soil} castShadow><icosahedronGeometry args={[1, 1]} /></mesh>; })}
      </group>
      {/* thrust jacks, pushing off the last ring */}
      <Bx p={[jackTo + 0.06, AXIS, -0.5]} s={[0.14, 2 * RO - 0.1, 0.16]} m={steel('#5E6688')} />
      {([[AXIS - 2.1, -0.02], [AXIS + 2.1, -0.02], [AXIS - 1.45, -1.55], [AXIS + 1.45, -1.55]] as [number, number][]).map(([y, z], i) => <Jack key={i} y={y} z={z} from={jackFrom} to={jackTo} hot={pushing} />)}
      {pushing && (n === 16 || n === 17) && [AXIS - 2.1, AXIS + 2.1].map((y) => <Arrow key={y} p={[4.0 + m, y + (y > AXIS ? -0.42 : 0.42), 0.25]} dir={1} col="#FFC040" s={1.2} />)}
      {/* deck, rails and the back-up gear */}
      <Bx p={[(-24 + 4.4 + m) / 2, DECK - 0.07, -0.65]} s={[4.4 + m + 24, 0.14, 1.7]} m={pm('wood_floor', '#8A7A80', [14, 1])} e={0} />
      <Bx p={[(-24 + 4.4 + m) / 2, DECK - 0.16, 0.19]} s={[4.4 + m + 24, 0.16, 0.06]} m={steel('#E0A030')} />
      {[-1.0, -0.3].map((z) => <Bx key={z} p={[-10, DECK + 0.02, z]} s={[20, 0.04, 0.07]} m={chrome} e={0.003} />)}
      {Array.from({ length: 24 }, (_, i) => <Bx key={i} p={[-22 + i * 1.15, DECK - 0.29, -0.1]} s={[0.09, 0.34, 0.09]} m={steel('#5E6688')} />)}
      <group position={[2.9 + m, DECK, -1.4]}><Bx p={[0, 0.5, 0]} s={[0.9, 1.0, 0.45]} m={steel('#3E8A72')} e={0.06} /><Bx p={[0, 0.82, 0.24]} s={[0.52, 0.3, 0.02]} m={glow('#8CF0C8', 1.2)} />{[0, 1, 2].map((i) => <mesh key={i} position={[-0.2 + i * 0.2, 0.4, 0.25]} material={glow(['#FF5A3A', '#FFD040', '#4CFF90'][i], 2.4)}><sphereGeometry args={[0.04, 10, 8]} /></mesh>)}</group>
      {[-3.4, -5.2].map((x) => <group key={x} position={[x, DECK, -1.2]}><Bx p={[0, 0.34, 0]} s={[1.1, 0.5, 0.6]} m={steel('#C8503C')} e={0.08} /><Cy p={[0.35, 0.75, 0]} a={0.13} h={0.3} m={steel('#8A90A8')} /></group>)}
      <Pool p={[-1, DECK, -0.5]} w={14} d={1.4} />
      {/* lamps along the crown of the finished tunnel */}
      {[-18, -14, -10, -6, -2].map((x) => <group key={x}><mesh position={[x, AXIS + 1.62, -1.03]} material={glow('#FFE0A0', 3)}><boxGeometry args={[0.5, 0.09, 0.09]} /></mesh><Halo p={[x, AXIS + 1.55, -0.9]} s={1.2} col="#FFB858" o={0.4} /></group>)}
      {[1, 2].map((k) => <mesh key={k} position={[2.4 + k * 1.3 + m, AXIS + 1.9, -1.35]} material={glow('#FFF0C0', 3)}><sphereGeometry args={[0.08, 10, 8]} /></mesh>)}
      {/* segment erector and the next ring */}
      {building && <group>
        {[0, 1, 2, 3].map((k) => { const s = segSeat(t, k); if (s <= 0) return null; const phi = lerp(0.3, PHI[k], s); return <Segment key={k} x={1.5} phi={phi} col="#E8C890" dr={-0.0 - (1 - s) * 0.34} />; })}
        {[0, 1, 2, 3].map((k) => s01(t, k))}
      </group>}
      {(building || n === 15 || n === 16) && (() => { let k = 0; for (let i = 0; i < 4; i++) if (segSeat(t, i) > 0) k = i; const s = segSeat(t, k), phi = n > 14 ? 1.2 : lerp(0.3, PHI[k], s); return (
        <group position={[1.5 + m, AXIS, -0.1]}>
          <Cy p={[0.25, 0, -0.2]} a={0.33} h={0.45} r={[0, 0, PI / 2]} m={steel('#D8A030')} />
          <group rotation={[phi, 0, 0]}>
            <Bx p={[0.02, -0.8, 0]} s={[0.2, 1.5, 0.18]} m={steel('#D84A32')} />
            <Bx p={[0, -1.66, 0]} s={[0.55, 0.14, 0.5]} m={steel('#5E6688')} />
            <Cy p={[0.02, -1.2, 0.14]} a={0.05} h={0.8} m={chrome} />
          </group>
        </group>); })()}
      {/* the next segments, waiting on their cart */}
      {n >= 11 && n <= 15 && <group position={[-1.5, DECK, -1.0]}>
        <Bx p={[0, 0.14, 0]} s={[1.2, 0.12, 0.8]} m={steel('#4E5266')} />
        {[-0.4, 0.4].map((x) => <group key={x} position={[x, 0.08, 0.36]} rotation={[PI / 2, 0, 0]}><Cy p={[0, 0, 0]} a={0.09} h={0.08} m={flat('#17151E', 0.8)} /></group>)}
        {[0, 1, 2].map((i) => <Bx key={i} p={[0, 0.3 + i * 0.2, 0]} s={[1.0, 0.17, 0.66]} m={pm('concrete', '#D8BC8C', [1, 1])} e={0.04} />)}
      </group>}
    </group>
  );
};
// a sparkle where each segment clicks home
const s01 = (t: number, k: number) => { const at = [T.picks, T.slabs + 0.25, T.clicks + 0.02, T.ring + 0.05][k], u = t - at; if (u < 0 || u > 0.35) return null; const phi = PHI[k]; return <Halo key={'sp' + k} p={[1.5, AXIS - Math.cos(phi) * 2.1, -Math.sin(phi) * 2.1 + 0.3]} s={1.3 * (1 - u / 0.35)} col="#FFF0B0" o={1 - u / 0.35} />; };

export const Main: React.FC<{ t: number }> = ({ t }) => {
  const n = shotNo(t);
  return (
    <group>
      <City t={t} night={n === 25} />
      <Muck t={t} />
      <Lining t={t} />
      <Machine t={t} />
      {n === 5 && <Plate p={[2.5, AXIS + BORE + 0.85, 0.2]} w={4.6} h={0.85} k="tbm" bg="#FFD24A" lines={[['TUNNEL BORING MACHINE', 100, 128]]} emi={0.65 * sprog(t, T.tbm - 0.3, T.tbm)} />}
    </group>
  );
};
export const mainLights = (t: number): Fx[] => {
  const n = shotNo(t), m = machineX(t);
  if (n === 1 || n === 8 || n === 19 || n === 20) return [{ pos: [n === 1 ? 4.6 : n === 8 ? -5.6 : -2.2, STREET + 2.4, 1.2], col: '#FFC078', i: 4, rim: 0.7 }, { pos: [5.0, 3.0, 2.6], col: '#FF9A40', i: 14, rim: 0 }];
  if (n === 25) { const x = 8.0 + 0.55 * (t - cutOf(25)); return [{ pos: [x + 1.6, 3.2, 1.6], col: '#FFC878', i: 12, rim: 0.8 }, { pos: [2, 3.4, 2.2], col: '#FFB060', i: 14, rim: 0.4 }]; }
  return [{ pos: [n === 17 ? 0.9 + m + 1.4 : 1.6, 3.4, 1.7], col: '#FFC880', i: 9, rim: 0.8 }, { pos: [5.0 + m, 2.6, 2.4], col: '#FF9A40', i: 8, rim: 0.3 }, { pos: [-4, 3.2, 1.6], col: '#98A8FF', i: 8, rim: 0 }];
};
