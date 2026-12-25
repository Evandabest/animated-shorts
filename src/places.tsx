// The other sets. SHAFT: a launch shaft with a lift cage. FACE: the cutting wheel head on. CAVE: a bare hole under a street, falling in.
// STATION: cut and cover (open the street, build a box, lid it). WORM: a shipworm boring through a ship's timber, 1818. All a function of t.
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { V3, T, shotNo, caveAt, liftY, spinAng, SHAFT, FACE, CAVE, STATION, WORM, clamp, lerp, rnd, sprog, prog } from './cues';
import { Bx, Cy, Sp, Tube, Pool, Sign, txt, tm, flat, glow, pm, paint } from './kit';
import { steel, Halo, Plate, CutWheel } from './parts';
import { Sky, Block, Lamp, Tree, Layer, Stones, pebbles } from './tbm';
import type { Fx } from './world';

const PI = Math.PI;
const hazard = () => tm('hazard', txt('hazard', 256, 64, '#F5C21E', [], (g) => { g.fillStyle = '#22202C'; for (let x = -64; x < 320; x += 64) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 32, 64); g.lineTo(x + 96, 0); g.lineTo(x + 64, 0); g.fill(); } }), { noBump: true, rough: 0.6 });

export const Shaft: React.FC<{ t: number }> = ({ t }) => {
  const y = liftY(t), a = spinAng(t) * 0.35;
  return (
    <group position={[SHAFT[0], 0, 0]}>
      <Sky y={12} />
      <mesh position={[0, 6, 0]} material={pm('concrete', '#A8A2BC', [6, 6], { side: THREE.BackSide })} receiveShadow><cylinderGeometry args={[3.1, 3.1, 12, 48, 1, true, PI / 2, PI]} /></mesh>
      {Array.from({ length: 11 }, (_, i) => <mesh key={i} position={[0, 1.1 + i * 1.1, 0]} rotation={[PI / 2, 0, PI]} material={steel(i % 3 === 0 ? '#D8A030' : '#6A7090')}><torusGeometry args={[3.05, 0.055, 8, 56, PI]} /></mesh>)}
      {[-1, 1].map((s) => <group key={s}>
        <Layer x0={s < 0 ? -18 : 3.1} x1={s < 0 ? -3.1 : 18} y0={-8} y1={5} col="#A8705A" />
        <Layer x0={s < 0 ? -18 : 3.1} x1={s < 0 ? -3.1 : 18} y0={5} y1={9} col="#C89466" />
        <Layer x0={s < 0 ? -18 : 3.1} x1={s < 0 ? -3.1 : 18} y0={9} y1={11.7} col="#8A6A70" plate="concrete" />
        <Layer x0={s < 0 ? -18 : 3.1} x1={s < 0 ? -3.1 : 18} y0={11.7} y1={12} col="#8E8AA0" plate="concrete" />
        <Bx p={[s * 3.12, 6, 0.03]} s={[0.18, 12, 0.1]} m={steel('#7A7E96')} />
      </group>)}
      <Stones list={useMemo(() => [...pebbles(9, 170, -14, -3.4, -5, 11.4), ...pebbles(10, 170, 3.4, 14, -5, 11.4)], [])} />
      <Layer x0={-3.1} x1={3.1} y0={-8} y1={-0.12} col="#6A5478" plate="concrete" />
      <Bx p={[0, -0.06, -1.5]} s={[6.2, 0.12, 3.0]} m={pm('concrete', '#8A86A0', [3, 2])} e={0} />
      {[-7, -5, 5, 7].map((x, i) => <Block key={x} p={[x, 12, -6 - (i % 2) * 2]} w={2} h={3.5 + rnd(i) * 3} d={2} col={['#8A5A78', '#A8685A'][i % 2]} seed={i + 5} />)}
      {Array.from({ length: 15 }, (_, i) => <Bx key={i} p={[-3.4 - (i % 8) * 0.55 * (i < 8 ? 1 : -1) - (i < 8 ? 0 : -6.8), 12.45, -0.4]} s={[0.07, 0.9, 0.07]} m={hazard()} />)}
      {[-5.3, 5.3].map((x) => <Bx key={x} p={[x, 12.85, -0.4]} s={[4.4, 0.09, 0.09]} m={hazard()} />)}
      {/* ladder, lamps and the duct */}
      {[-2.55, -2.15].map((x) => <Bx key={x} p={[x, 6, -1.55]} s={[0.05, 12, 0.05]} m={steel('#D8DCE6')} />)}
      {Array.from({ length: 34 }, (_, i) => <Bx key={i} p={[-2.35, 0.3 + i * 0.35, -1.55]} s={[0.4, 0.035, 0.035]} m={steel('#D8DCE6')} />)}
      <Cy p={[2.45, 6, -1.5]} a={0.28} h={12} m={steel('#C8A84A')} />
      {[1.4, 4.6, 7.8, 11.0].map((h, i) => <group key={h} position={[i % 2 ? 1.75 : -1.6, h, -2.45]}><Bx p={[0, 0, 0]} s={[0.34, 0.2, 0.14]} m={steel('#4E5266')} /><mesh position={[0, 0, 0.09]} material={glow('#FFE0A0', 3.2)}><sphereGeometry args={[0.09, 12, 8]} /></mesh><Halo p={[0, 0, 0.2]} s={1.5} col="#FFB858" o={0.45} /></group>)}
      {/* lift cage */}
      <group position={[0, y, 0]}>
        <Bx p={[0, -0.06, 0]} s={[1.5, 0.12, 1.0]} m={steel('#6A7090')} /><Bx p={[0, -0.06, 0.52]} s={[1.5, 0.12, 0.03]} m={hazard()} />
        {[-0.72, 0.72].map((x) => <group key={x}>{[-0.45, 0.45].map((z) => <Bx key={z} p={[x, 1.1, z]} s={[0.07, 2.2, 0.07]} m={steel('#E8A030')} />)}<Bx p={[x, 0.85, 0]} s={[0.05, 0.05, 0.9]} m={steel('#E8A030')} /></group>)}
        <Bx p={[0, 2.22, 0]} s={[1.56, 0.08, 1.0]} m={steel('#E8A030')} />
        <Bx p={[0, 0.85, -0.45]} s={[1.44, 0.05, 0.05]} m={steel('#E8A030')} />
      </group>
      {[-0.72, 0.72].map((x) => <Cy key={x} p={[x, (y + 2.2 + 13.6) / 2, -0.45]} a={0.022} h={13.6 - y - 2.2} m={steel('#D8DCE6')} n={6} />)}
      <Bx p={[0, 13.7, -0.45]} s={[7.4, 0.3, 0.3]} m={steel('#D8A030')} />{[-3.6, 3.6].map((x) => <Bx key={x} p={[x, 12.85, -0.45]} s={[0.22, 1.7, 0.22]} m={steel('#D8A030')} />)}
      {/* the machine's wheel, waiting at the bottom */}
      <CutWheel p={[0.1, 2.15, -2.1]} r={2.05} a={a} />
      {[-1.5, 1.7].map((x) => <Bx key={x} p={[x, 0.25, -1.9]} s={[0.5, 0.5, 0.7]} m={hazard()} />)}
      <Pool p={[0.1, 0, -1.6]} w={4.5} d={1.4} />
    </group>
  );
};
export const shaftLights = (t: number): Fx[] => [{ pos: [SHAFT[0] + 1.6, liftY(t) + 1.9, 1.7], col: '#FFC880', i: 9, rim: 0.9 }, { pos: [SHAFT[0] - 1.4, 3.4, 0.6], col: '#FF9A50', i: 10, rim: 0.4 }];

export const Face: React.FC<{ t: number }> = ({ t }) => {
  const a = spinAng(t) * 0.8, soil = flat('#A0684A', 0.95);
  return (
    <group position={[FACE[0], 0, 0]}>
      <Bx p={[0, -0.15, 0]} s={[40, 0.3, 30]} m={pm('concrete', '#76708C', [10, 8])} e={0} />
      {/* rock wall, with the round face cut into it */}
      <Bx p={[0, 7, -2.8]} s={[40, 16, 0.6]} m={pm('sand', '#7A4E50', [10, 5])} e={0} />
      {Array.from({ length: 170 }, (_, i) => { const x = (rnd(i) - 0.5) * 20, y = rnd(i + 40) * 12; if (Math.hypot(x, y - 3.1) < 3.7) return null; return <mesh key={i} position={[x, y, -2.45]} scale={[0.2 + rnd(i + 3) * 0.7, 0.14 + rnd(i + 5) * 0.4, 0.2 + rnd(i + 7) * 0.3]} rotation={[0, 0, (rnd(i + 9) - 0.5) * 0.8]} material={flat(['#8A5A58', '#6A4660', '#A87460'][i % 3], 0.95)} castShadow receiveShadow><icosahedronGeometry args={[1, 0]} /></mesh>; })}
      <mesh position={[0, 3.1, -1.9]} material={steel('#8E93A8')} castShadow><torusGeometry args={[3.45, 0.17, 14, 72]} /></mesh>
      {Array.from({ length: 24 }, (_, i) => <mesh key={i} position={[Math.cos((i * PI) / 12) * 3.45, 3.1 + Math.sin((i * PI) / 12) * 3.45, -1.7]} material={steel('#E4E8F0')}><sphereGeometry args={[0.07, 8, 6]} /></mesh>)}
      <CutWheel p={[0, 3.1, -1.25]} r={3.15} a={a} />
      {/* chips thrown off the teeth, falling and left on the floor */}
      {Array.from({ length: 46 }, (_, i) => { const u = (t * 0.9 + rnd(i)) % 1, x0 = (rnd(i + 3) - 0.5) * 4.6, y0 = 0.6 + rnd(i + 5) * 3; return <mesh key={i} position={[x0 * (1 + u * 0.25), Math.max(0.06, y0 - u * u * 4), -0.8 + u * 1.1]} scale={0.04 + rnd(i + 9) * 0.07} material={soil} userData={{ auditSkip: true }}><icosahedronGeometry args={[1, 0]} /></mesh>; })}
      {Array.from({ length: 220 }, (_, i) => { const x = (rnd(i + 70) - 0.5) * 9, z = -1.2 + rnd(i + 71) ** 2 * 3.2; return <mesh key={'c' + i} position={[x, 0.04 + (i % 3) * 0.015, z]} scale={[0.05 + rnd(i) * 0.13, 0.05 + rnd(i + 1) * 0.07, 0.07]} material={i % 2 ? soil : flat('#8A5A58', 0.95)} castShadow><icosahedronGeometry args={[1, 0]} /></mesh>; })}
      {[-3.9, 3.9].map((x) => <group key={x} position={[x, 0, -0.9]}>{[0, 1, 2, 3].map((i) => <Bx key={i} p={[0, 0.8 + i * 1.5, 0]} s={[0.18, 1.5, 0.18]} m={hazard()} />)}<mesh position={[x < 0 ? 0.2 : -0.2, 5.2, 0.15]} material={glow('#FFE0A0', 3.4)}><sphereGeometry args={[0.16, 14, 10]} /></mesh><Halo p={[x < 0 ? 0.2 : -0.2, 5.2, 0.3]} s={2.2} col="#FFB050" o={0.45} /></group>)}
      <group position={[2.7, 0, 1.4]}>{[0, 1].map((i) => <group key={i} position={[i * 0.55 - 0.2, 0, -i * 0.4]}><Cy p={[0, 0.34, 0]} a={0.24} h={0.68} m={steel(i ? '#3E8A72' : '#C8503C')} /><Cy p={[0, 0.5, 0]} a={0.25} h={0.05} m={steel('#D8DCE6')} /></group>)}<Pool p={[0.1, 0, -0.2]} w={1.4} d={0.9} /></group>
      <Pool p={[0, 0, -1.0]} w={7} d={1.6} />
    </group>
  );
};
export const faceLights = (_t: number): Fx[] => [{ pos: [FACE[0] - 3.4, 4.6, 3.0], col: '#FFC078', i: 34, rim: 1 }, { pos: [FACE[0] + 3.6, 3.0, 2.2], col: '#8AA0FF', i: 20, rim: 0.4 }];

export const Cave: React.FC<{ t: number }> = ({ t }) => {
  const c = caveAt(t), soil = flat('#A0684A', 0.95);
  const chunks: React.ReactNode[] = [];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) {
    const k = i * 3 + j, x = -2.2 + i * 0.8, y = 3.75 + j * 0.85;
    const start = rnd(k) * 0.3 + j * 0.12, u = clamp((c - start) / (1 - 0.55)), fall = u * u;
    const endY = 0.72 + j * 0.55 + rnd(k + 5) * 0.25 + (1 - Math.abs(i - 2.5) / 2.5) * 0.35;
    chunks.push(<group key={k} position={[x + (rnd(k + 9) - 0.5) * 0.45 * fall, lerp(y, endY, fall), -0.7 - (rnd(k + 2) * 0.6) * fall]} rotation={[0, 0, (rnd(k + 3) - 0.5) * 1.3 * fall]}>
      <Bx p={[0, 0, 0]} s={[0.8, 0.85, 1.1]} m={pm('sand', j === 2 ? '#C89466' : '#A8705A', [1, 1])} e={0.02} />
      <Stones list={pebbles(200 + k, 6, -0.34, 0.34, -0.36, 0.36, 0.56)} />
    </group>);
  }
  return (
    <group position={[CAVE[0], 0, 0]}>
      <Sky y={6} />
      <Layer x0={-20} x1={20} y0={-8} y1={0.4} col="#6A5478" plate="concrete" />
      <Layer x0={-20} x1={-2.6} y0={0.4} y1={3.3} col="#A8705A" /><Layer x0={-20} x1={-2.6} y0={3.3} y1={5.7} col="#C89466" />
      <Layer x0={2.6} x1={20} y0={0.4} y1={3.3} col="#A8705A" /><Layer x0={2.6} x1={20} y0={3.3} y1={5.7} col="#C89466" />
      <Layer x0={-2.6} x1={2.6} y0={0.4} y1={5.5} z0={-4.6} z1={-2.9} col="#4A3048" plate="concrete" />
      <Stones list={useMemo(() => [...pebbles(20, 160, -12, -2.9, 0.6, 5.5), ...pebbles(21, 160, 2.9, 12, 0.6, 5.5), ...pebbles(22, 120, -12, 12, -5, 0.2)], [])} />
      {chunks}
      {/* dust as it comes down */}
      {c > 0.15 && Array.from({ length: 30 }, (_, i) => <Halo key={i} p={[(rnd(i) - 0.5) * 5, 0.6 + rnd(i + 3) * 2.2 * c, -0.05]} s={0.4 + rnd(i + 5) * 1.0 * c} col="#C89878" o={0.28 * Math.sin(PI * clamp(c * 0.85))} />)}
      {/* timber props that were never enough */}
      {[-2.3, 0.9].map((x, i) => <group key={x} position={[x, 0.4, -1.7]} rotation={[0, 0, (i ? -1 : 1) * 1.0 * sprog(c, 0.25, 0.7)]}><Bx p={[0, 1.4, 0]} s={[0.17, 2.8, 0.17]} m={pm('wood_floor', '#B87A48', [1, 2])} /></group>)}
      <group position={[1.5, 0.4, -0.5]}>{Array.from({ length: 24 }, (_, i) => <mesh key={i} position={[(rnd(i) - 0.5) * 0.9, 0.06 + rnd(i + 2) * 0.2, (rnd(i + 4) - 0.5) * 0.5]} scale={0.09 + rnd(i + 6) * 0.1} material={soil} castShadow><icosahedronGeometry args={[1, 0]} /></mesh>)}</group>
      <Cy p={[-2.0, 2.5, -0.4]} a={0.02} h={0.8} m={steel('#4E5266')} /><mesh position={[-2.0, 2.05, -0.4]} material={glow('#FFD890', 3)}><sphereGeometry args={[0.12, 12, 8]} /></mesh><Halo p={[-2.0, 2.05, -0.2]} s={1.6} col="#FFB050" o={0.45} />
      {/* the street and the city, going in */}
      <Layer x0={-20} x1={-2.6} y0={5.7} y1={6} col="#8E8AA0" plate="concrete" /><Layer x0={2.6} x1={20} y0={5.7} y1={6} col="#8E8AA0" plate="concrete" />
      {[-1, 1].map((s) => <group key={s} position={[s * 2.6, 6, -1.5]} rotation={[0, 0, s * 0.62 * c]}><Bx p={[-s * 1.3, -0.15, 0]} s={[2.6, 0.3, 3]} m={pm('asphalt', '#625C78', [1, 1])} e={0.02} /></group>)}
      <Bx p={[0, 5.7, -44]} s={[60, 0.5, 80]} m={pm('asphalt', '#55506A', [16, 20])} e={0} ns />
      <group position={[-1.2, 6 - 1.7 * sprog(c, 0.25, 1), -2.6]} rotation={[0, 0, -0.3 * sprog(c, 0.2, 1)]}><Block p={[0, 0, 0]} w={2.4} h={3.8} d={1.8} col="#C87A52" seed={11} /></group>
      <group position={[1.4, 6 - 1.2 * sprog(c, 0.35, 1), -3.6]} rotation={[0, 0, 0.22 * sprog(c, 0.3, 1)]}><Block p={[0, 0, 0]} w={2.2} h={4.8} d={1.8} col="#7A6AA0" seed={23} /></group>
      <Block p={[-5.4, 6, -3.6]} w={2.8} h={3.6} d={2} col="#5E8A88" seed={31} /><Block p={[5.6, 6, -3.8]} w={2.8} h={5.2} d={2} col="#B86A58" seed={3} />
      {Array.from({ length: 12 }, (_, i) => <Block key={i} p={[-27 + i * 5, 6, -14 - rnd(i) * 10]} w={3} h={4 + rnd(i + 5) * 6} d={2} col={['#8A5A78', '#6A5A90', '#A8685A'][i % 3]} seed={80 + i} />)}
      <Lamp p={[-3.6, 6, -0.9]} /><group position={[2.9, 6, -1.6]} rotation={[0, 0, 0.7 * sprog(c, 0.4, 1)]}><Lamp p={[0, 0, 0]} /></group>
      <Tree p={[8, 6, -2]} seed={4} /><Tree p={[-8.4, 6, -2]} seed={9} />
    </group>
  );
};
export const caveLights = (_t: number): Fx[] => [{ pos: [CAVE[0] - 1.9, 2.2, 0.9], col: '#FFC078', i: 9, rim: 0.9 }, { pos: [CAVE[0] + 4.6, 8.2, 1.4], col: '#FFD092', i: 8, rim: 0.5 }];

export const Station: React.FC<{ t: number }> = ({ t }) => {
  const n = shotNo(t), lid = n === 22 ? sprog(t, T.lid - 0.55, T.on) : 0, lidY = lerp(9.4, 5.15, lid), dug = sprog(t, T.open - 0.3, T.box + 0.2);
  const tile = pm('tiles', '#E8D8C0', [5, 2]);
  return (
    <group position={[STATION[0], 0, 0]}>
      <Sky y={7} />
      {[-1, 1].map((s) => { const x0 = s < 0 ? -20 : 4.3, x1 = s < 0 ? -4.3 : 20; return <group key={s}>
        <Layer x0={x0} x1={x1} y0={-18} y1={2.2} col="#A8705A" /><Layer x0={x0} x1={x1} y0={2.2} y1={5} col="#C89466" /><Layer x0={x0} x1={x1} y0={5} y1={6.7} col="#8A6A70" plate="concrete" />
        <Layer x0={x0} x1={x1} y0={6.7} y1={7} col="#8E8AA0" plate="concrete" />
        {Array.from({ length: 6 }, (_, i) => <Cy key={i} p={[s * 4.18, 3.4, -0.1 - i * 0.55]} a={0.15} h={7.4} m={steel(i % 2 ? '#7A7E96' : '#6A6E88')} n={10} />)}
        {Array.from({ length: 8 }, (_, i) => <Bx key={'r' + i} p={[s * (4.6 + i * 0.6), 7.45, -0.3]} s={[0.06, 0.8, 0.06]} m={hazard()} />)}<Bx p={[s * 6.7, 7.8, -0.3]} s={[4.3, 0.08, 0.08]} m={hazard()} />
      </group>; })}
      <Stones list={useMemo(() => [...pebbles(30, 200, -14, -4.6, -4, 6.4), ...pebbles(31, 200, 4.6, 14, -4, 6.4), ...pebbles(32, 90, -4, 4, -4, -0.8)], [])} />
      <Layer x0={-4.3} x1={4.3} y0={-18} y1={-0.6} col="#6A5478" plate="concrete" />
      <Layer x0={-4.3} x1={4.3} y0={-0.6} y1={7} z0={-5} z1={-3.6} col="#6A4658" />
      {/* the dirt still in the pit, going down as it is dug out */}
      {dug < 0.98 && <Layer x0={-4.0} x1={4.0} y0={0} y1={5.4 * (1 - dug)} z0={-3.4} z1={-0.2} col="#B07A58" />}
      {/* the station box */}
      <Bx p={[0, -0.3, -1.8]} s={[8.3, 0.6, 3.6]} m={pm('concrete', '#B0AAC0', [4, 1])} />
      {[-3.9, 3.9].map((x) => <Bx key={x} p={[x, 2.45, -1.8]} s={[0.35, 4.9, 3.6]} m={pm('concrete', '#B0AAC0', [1, 3])} />)}
      {dug > 0.6 && <group>
        <Bx p={[0, 2.45, -3.45]} s={[7.5, 4.9, 0.14]} m={tile} e={0} />
        <Bx p={[0, 2.55, -3.36]} s={[7.5, 0.32, 0.03]} m={flat('#2E8A86', 0.4)} />
        <Plate p={[1.5, 3.25, -3.3]} w={2.2} h={0.6} k="stn" bg="#1F5AA8" ink="#FFFFFF" lines={[['CENTRAL', 112, 92]]} emi={0.6} />
        <Bx p={[0, 0.25, -2.6]} s={[7.5, 0.5, 1.5]} m={pm('concrete', '#8A86A8', [4, 1])} />
        <Bx p={[0, 0.52, -1.88]} s={[7.5, 0.05, 0.1]} m={flat('#F5C21E', 0.6)} />
        {[-2.6, 0.2, 2.8].map((x) => <group key={x}><Cy p={[x, 2.75, -2.6]} a={0.17} h={4.5} m={steel('#C8503C')} /><Cy p={[x, 0.55, -2.6]} a={0.24} h={0.12} m={steel('#D8DCE6')} /></group>)}
        {[-2.2, 0, 2.2].map((x) => <group key={x}><mesh position={[x, 4.4, -2.0]} material={glow('#FFF0C0', 3)}><boxGeometry args={[0.9, 0.09, 0.14]} /></mesh><Halo p={[x, 4.3, -1.8]} s={1.6} col="#FFC870" o={0.4} /></group>)}
        {[-0.95, -0.45].map((z) => <Bx key={z} p={[0, 0.07, z]} s={[7.5, 0.09, 0.07]} m={steel('#D8DCE6')} />)}
        {Array.from({ length: 18 }, (_, i) => <Bx key={i} p={[-3.55 + i * 0.42, 0.015, -0.7]} s={[0.16, 0.05, 0.9]} m={pm('wood_floor', '#7A5040', [1, 1])} />)}
      </group>}
      {/* struts holding the walls apart */}
      {n === 21 && [2.4, 4.9].map((y) => <group key={y} position={[0, y, -2.9]} rotation={[0, 0, PI / 2]}><Cy p={[0, 0, 0]} a={0.14} h={8.0} m={steel('#D8A030')} /></group>)}
      {/* crane and the lid */}
      <Bx p={[6.4, 9.6, -1.8]} s={[0.4, 5.2, 0.4]} m={steel('#E8B028')} />
      <Bx p={[2.6, 12.0, -1.8]} s={[8.2, 0.34, 0.34]} m={steel('#E8B028')} /><Bx p={[7.2, 11.6, -1.8]} s={[0.8, 0.8, 0.7]} m={steel('#4E5266')} />
      {Array.from({ length: 12 }, (_, i) => <Bx key={i} p={[5.9 - i * 0.6, 11.78, -1.6]} s={[0.07, 0.62, 0.07]} r={[0, 0, i % 2 ? 0.75 : -0.75]} m={steel('#C89020')} />)}
      <Bx p={[6.4, 7.2, -1.8]} s={[1.9, 0.4, 1.2]} m={steel('#4E5266')} />
      <group position={[0, lidY, -1.8]}>
        <Bx p={[0, 0, 0]} s={[8.1, 0.5, 3.5]} m={pm('concrete', '#C8C0CC', [4, 1])} e={0.05} />
        {[-3, -1, 1, 3].map((x) => <Bx key={x} p={[x, 0, 1.76]} s={[0.07, 0.5, 0.01]} m={flat('#6A6478', 0.8)} e={0.001} ns />)}
        {n === 22 && lid >= 1 && <><Bx p={[0, 0.95, 0]} s={[8.5, 1.4, 3.5]} m={pm('sand', '#B07A58', [4, 1])} e={0} /><Bx p={[0, 1.72, 0]} s={[8.6, 0.24, 3.6]} m={pm('asphalt', '#55506A', [4, 1])} e={0} /></>}
      </group>
      {lid < 1 && [-3.2, 3.2].map((x) => <Tube key={x} pts={[[0, 11.85, -1.8], [x * 0.5, (11.85 + lidY + 0.25) / 2, -1.8], [x, lidY + 0.25, -1.8]]} a={0.03} m={steel('#D8DCE6')} n={2} />)}
      {[0, 1, 2].map((k) => t - T.on > 0 && t - T.on < 0.6 && [-3.8, 3.8].map((x) => <Halo key={k + ':' + x} p={[x + (rnd(k + x) - 0.5) * 0.8, 5.4 + k * 0.2, 0.2]} s={0.5 + (t - T.on) * 2} col="#D8B090" o={0.5 * (1 - (t - T.on) / 0.6)} />))}
      <Bx p={[0, 6.7, -45]} s={[60, 0.5, 80]} m={pm('asphalt', '#55506A', [16, 20])} e={0} ns />
      {Array.from({ length: 12 }, (_, i) => <Block key={i} p={[-27 + i * 5, 7, -9 - rnd(i) * 9]} w={3} h={3.5 + rnd(i + 5) * 5} d={2} col={['#8A5A78', '#6A5A90', '#A8685A', '#5E8A88'][i % 4]} seed={120 + i} />)}
      <Lamp p={[-6.2, 7, -1.4]} /><Lamp p={[9, 7, -2]} />
    </group>
  );
};
export const stationLights = (t: number): Fx[] => [{ pos: [STATION[0] - 2.2, 3.4, 1.6], col: '#FFC880', i: 16, rim: 0.8 }, { pos: [STATION[0] + 2.4, 3.6, -1.2], col: '#FFD8A0', i: 10, rim: 0 }];

// the burrow through the timber, on its cut face
const PATH = new THREE.CatmullRomCurve3([[-0.3, 1.2], [0.0, 1.34], [0.28, 1.18], [0.5, 1.14], [0.66, 1.3], [0.86, 1.24], [1.06, 1.3]].map(([x, y]) => new THREE.Vector3(x, y, 0.235)));
const Worm: React.FC<{ t: number }> = ({ t }) => {
  const n = shotNo(t), head = n === 24 ? 0.42 + 0.34 * sprog(t, T.worm - 0.2, T.ships + 0.4) : 0.16 + 0.22 * prog(t, T.shield, T.worm + 0.5);
  const skin = flat('#F09A90', 0.35, 0.05, { emissive: '#C05048', emi: 0.2 }), shell = flat('#F4F0E6', 0.25, 0.1);
  const hp = PATH.getPoint(head), tg = PATH.getTangent(head), an = Math.atan2(tg.y, tg.x), grind = 0.14 * Math.sin(t * 14);
  return (
    <group>
      <Tube pts={Array.from({ length: 24 }, (_, i) => { const p = PATH.getPoint((head * i) / 23); return [p.x, p.y, 0.205] as V3; })} a={0.062} m={flat('#3A2218', 0.9)} n={60} />
      {Array.from({ length: 30 }, (_, i) => { const u = head - i * 0.011; if (u <= 0) return null; const p = PATH.getPoint(u), r = 0.052 * (1 - i / 48) * (1 + 0.1 * Math.sin(i * 1.1 - t * 9)); return <mesh key={i} position={[p.x, p.y, 0.245]} scale={r} material={skin} castShadow><sphereGeometry args={[1, 14, 10]} /></mesh>; })}
      <group position={[hp.x, hp.y, 0.25]} rotation={[0, 0, an]}>
        {[1, -1].map((s) => <mesh key={s} position={[0.035, s * 0.03, 0]} rotation={[0, 0, s * (0.25 + grind)]} scale={[0.062, 0.034, 0.05]} material={shell} castShadow><sphereGeometry args={[1, 16, 12]} /></mesh>)}
        {[0, 1, 2].map((i) => <mesh key={i} position={[0.09, -0.03 + i * 0.03, 0.01]} scale={0.009} material={steel('#C8B8A0')}><coneGeometry args={[1, 2.2, 5]} /></mesh>)}
      </group>
      {Array.from({ length: 10 }, (_, i) => { const u = (t * 1.8 + i / 10) % 1; return <mesh key={'d' + i} position={[hp.x + 0.1 + u * 0.1, hp.y - u * u * 0.3 + (rnd(i) - 0.5) * 0.08, 0.27]} scale={0.011} material={flat('#E0A868', 0.9)} userData={{ auditSkip: true }}><icosahedronGeometry args={[1, 0]} /></mesh>; })}
    </group>
  );
};
export const WormRoom: React.FC<{ t: number }> = ({ t }) => {
  const wood = pm('wood_floor', '#C88A50', [1, 1]), dk = pm('wood_floor', '#7A4A30', [2, 1]);
  return (
    <group position={[WORM[0], 0, 0]}>
      <Bx p={[0, -0.1, 0]} s={[14, 0.2, 9]} m={pm('wood_floor', '#8A5A40', [6, 4])} e={0} />
      <Bx p={[0, 2.5, -2.2]} s={[14, 6, 0.2]} m={pm('painted_plaster_wall', '#6A5A88', [5, 2])} e={0} />
      {[-3.6, -1.4, 3.4].map((x) => <Bx key={x} p={[x, 2.5, -2.05]} s={[0.2, 6, 0.14]} m={dk} />)}
      {/* bench */}
      <Bx p={[0.3, 0.94, 0]} s={[2.4, 0.12, 0.9]} m={dk} e={0.02} />{[[-0.8, -0.34], [1.4, -0.34], [-0.8, 0.34], [1.4, 0.34]].map(([x, z]) => <Bx key={x + ':' + z} p={[x, 0.44, z]} s={[0.12, 0.88, 0.12]} m={dk} />)}
      <Pool p={[0.3, 0, 0]} w={3.0} d={1.2} />
      {/* the ship's timber, sawn open */}
      <Bx p={[0.4, 1.25, 0]} s={[1.5, 0.5, 0.4]} m={wood} e={0.03} />
      {Array.from({ length: 9 }, (_, i) => <Tube key={i} pts={[[-0.34, 1.03 + i * 0.056, 0.203], [0.1, 1.04 + i * 0.056 + 0.012 * Math.sin(i * 3), 0.203], [0.7, 1.02 + i * 0.056, 0.203], [1.14, 1.035 + i * 0.056, 0.203]]} a={0.0035} m={flat('#8A5630', 0.9)} n={30} ns />)}
      {[[-0.12, 1.1, 0.03], [0.88, 1.4, 0.035], [0.18, 1.42, 0.022]].map(([x, y, r], i) => <mesh key={i} position={[x, y, 0.203]} rotation={[PI / 2, 0, 0]} material={flat('#3A2218', 0.9)}><cylinderGeometry args={[r, r, 0.006, 16]} /></mesh>)}
      <Worm t={t} />
      {/* candle lantern */}
      <group position={[1.34, 1.0, 0.12]}><Cy p={[0, 0.015, 0]} a={0.11} h={0.03} m={steel('#8A6A40')} /><Cy p={[0, 0.11, 0]} a={0.03} h={0.17} m={flat('#F4EAD0', 0.6)} /><mesh position={[0, 0.245, 0]} scale={[0.026, 0.055, 0.026]} material={glow('#FFC060', 5)}><sphereGeometry args={[1, 12, 10]} /></mesh><Halo p={[0, 0.25, 0.02]} s={0.62 + 0.03 * Math.sin(t * 13)} col="#FFA040" o={0.6} />{[-0.09, 0.09].map((x) => <Cy key={x} p={[x, 0.2, -0.05]} a={0.008} h={0.36} m={steel('#8A6A40')} n={6} />)}<Cy p={[0, 0.39, -0.02]} a={0.11} h={0.025} m={steel('#8A6A40')} /></group>
      <group position={[-0.58, 1.0, -0.2]}><Cy p={[0, 0.09, 0]} a={0.07} h={0.18} m={steel('#3E6A5A')} /><Tube pts={[[0, 0.15, 0], [0.05, 0.32, 0], [0.11, 0.44, 0.02]]} a={0.007} m={flat('#F4F0E6', 0.6)} n={8} /></group>
      {/* the drawing of the shield pinned to the wall */}
      <Sign p={[0.55, 2.45, -2.08]} w={1.7} h={1.15} tex={txt('brunel', 680, 460, '#EAD8B0', [['TUNNELLING SHIELD', 52, 52, '#3A2A4A'], ['PATENT  1818', 40, 418, '#3A2A4A']], (g) => { g.strokeStyle = '#3A2A4A'; g.lineWidth = 7; g.strokeRect(190, 100, 300, 270); for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(190, 100 + i * 67); g.lineTo(490, 100 + i * 67); g.stroke(); } for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(190 + i * 50, 100); g.lineTo(190 + i * 50, 370); g.stroke(); } g.beginPath(); g.moveTo(90, 235); g.lineTo(175, 235); g.moveTo(150, 215); g.lineTo(178, 235); g.lineTo(150, 255); g.stroke(); })} k="brunel" emi={0.28} />
      {/* a porthole on the night river, barrels and coiled rope */}
      <group position={[-2.3, 2.3, -2.07]}><mesh material={flat('#1E2A60', 0.3, 0, { emissive: '#28408A', emi: 0.6 })}><circleGeometry args={[0.6, 40]} /></mesh><mesh position={[0, 0, 0.03]} material={steel('#B88A40')}><torusGeometry args={[0.62, 0.08, 10, 40]} /></mesh>{[-0.2, 0.18].map((x) => <group key={x}><Bx p={[x, 0.05, 0.01]} s={[0.022, 0.75, 0.01]} m={flat('#0E1030', 0.9)} ns /><Bx p={[x, 0.16, 0.012]} s={[0.3, 0.018, 0.01]} m={flat('#0E1030', 0.9)} ns /></group>)}<Bx p={[0, -0.34, 0.015]} s={[0.8, 0.1, 0.01]} m={flat('#0E1030', 0.9)} ns /></group>
      {[2.1, 2.75].map((x, i) => <group key={x} position={[x, 0, -1.2 - i * 0.3]}><Cy p={[0, 0.5, 0]} a={0.3} h={1.0} m={dk} />{[0.15, 0.85].map((y) => <Cy key={y} p={[0, y, 0]} a={0.315} h={0.07} m={steel('#4E5266')} />)}<Pool p={[0, 0, 0]} w={0.9} d={0.9} /></group>)}
      {[0, 1, 2, 3].map((i) => <mesh key={i} position={[-2.2, 0.06 + i * 0.1, -0.9]} rotation={[PI / 2, 0, 0]} material={flat('#C8A068', 0.95)} castShadow><torusGeometry args={[0.42 - i * 0.02, 0.055, 8, 32]} /></mesh>)}
    </group>
  );
};
export const wormLights = (t: number): Fx[] => [{ pos: [WORM[0] + 1.3, 1.45, 0.65], col: '#FFB060', i: 3.2 + 0.2 * Math.sin(t * 13), rim: 1 }, { pos: [WORM[0] + 2.2, 2.6, 2.0], col: '#94A0FF', i: 8, rim: 0.3 }];
