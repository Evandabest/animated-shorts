// On the way down: the phone with its glass lifted off (1 unit = 1 cm), the chip's surface with a hair on it (1 unit = ~28 micrometres),
// and the copper wiring above the transistors (not to scale: one floor = 3.2 units).
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { V3, T, shotNo, ws, rnd, clamp, sprog, lerp, CHIP, HAIR, HAIR_R, hairLift, FLOOR_H, platY, cutOf } from './cues';
import { Bx, Cy, Sp, Tube, Pool, Sign, paint, flat, glow, txt, tm, ct } from './kit';
import { Motes } from './lookworld';
import { catTex } from './home';

type Inst = { p: V3; s: V3; c: string; r?: number };
// many small lit boxes in one draw call
export const Boxes: React.FC<{ list: Inst[]; m: THREE.Material; ns?: boolean; geo?: THREE.BufferGeometry }> = ({ list, m, ns, geo }) => {
  const im = useMemo(() => { const q = new THREE.InstancedMesh(geo ?? new THREE.BoxGeometry(1, 1, 1), m, list.length), o = new THREE.Object3D(), c = new THREE.Color(); list.forEach((b, i) => { o.position.set(...b.p); o.scale.set(...b.s); o.rotation.set(0, b.r ?? 0, 0); o.updateMatrix(); q.setMatrixAt(i, o.matrix); q.setColorAt(i, c.set(b.c)); }); q.castShadow = !ns; q.receiveShadow = true; q.frustumCulled = false; return q; }, [list, m]);
  return <primitive object={im} />;
};

// ---------- the phone, opened
export const phoneLights = (t: number) => { const n = shotNo(t); return [{ pos: [-2.2, 5.2, 1.5] as V3, col: '#FFE0B0', cardCol: '#FFF1D6', i: n === 5 ? 52 : 34, rim: 1 }, { pos: [CHIP[0] + 0.9, 2.2, CHIP[2] - 1.8] as V3, col: '#8C9CFF', i: 10, rim: 2 }, { pos: [3, 4.5, 4] as V3, col: '#E8D8FF', i: 22, rim: 0 }]; };
const pcb = () => ct('pcb', 1024, 2048, (g, r) => { g.fillStyle = '#16506A'; g.fillRect(0, 0, 1024, 2048); g.lineWidth = 5; for (let i = 0; i < 320; i++) { g.strokeStyle = r() < 0.5 ? '#2A86A0' : '#0E3A50'; let x = r() * 1024, y = r() * 2048; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { const d = 40 + r() * 190; if (k % 2) { x += r() < 0.5 ? d : -d; } else y += r() < 0.5 ? d : -d; g.lineTo(x, y); } g.stroke(); g.fillStyle = '#E8B84A'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); } });
export const PhoneSet: React.FC<{ t: number }> = ({ t }) => {
  const n = shotNo(t), frame = flat('#B8A898', 0.3, 0.75), steel = paint('concrete', '#C8CCDC', [1, 1], 1.5, { rough: 0.35, metal: 0.5 }), dark = flat('#20202C', 0.5), gold = flat('#E8B84A', 0.3, 0.7);
  const parts = useMemo(() => { const L: Inst[] = []; for (let i = 0; i < 420; i++) { const x = 0.75 + rnd(i) * 2.75, z = -7 + rnd(i + 0.3) * 10.6; if (Math.abs(x - CHIP[0]) < 0.8 && Math.abs(z - CHIP[2]) < 0.85) continue; if (x < 1.6 && Math.abs(z + 2.9) < 0.75) continue; const w = 0.05 + rnd(i + 5) * 0.08; L.push({ p: [x, 0.1 + 0.03, z], s: [w * (i % 2 ? 2 : 1), 0.06, w * (i % 2 ? 1 : 2)], c: ['#C89A6A', '#2A2A36', '#D8D0C0', '#8A6A4A'][i % 4] }); } return L; }, []);
  const pads = useMemo(() => Array.from({ length: 56 }, (_, i) => { const k = i % 14, e = Math.floor(i / 14), a = -0.6 + k * 0.092; return { p: [CHIP[0] + (e < 2 ? a : e === 2 ? -0.64 : 0.64), 0.115, CHIP[2] + (e === 0 ? -0.64 : e === 1 ? 0.64 : a)] as V3, s: [0.045, 0.02, 0.045] as V3, c: '#E8B84A' }; }), []);
  const thumbX = lerp(2.2, 0, sprog(t, T.square + 0.15, T.nail - 0.05));
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.62, 0]} material={paint('wood_floor', '#A87C50', [5, 5], 1.4)} receiveShadow><planeGeometry args={[60, 60]} /></mesh>
      <Pool p={[0, -0.6, 0]} w={13} d={22} />
      <Bx p={[0, -0.45, 0]} s={[8, 0.12, 16.6]} m={dark} e={0.05} />{[-3.95, 3.95].map((x) => <Bx key={x} p={[x, -0.05, 0]} s={[0.28, 0.9, 16.6]} m={frame} e={0.12} />)}{[-8.25, 8.25].map((z) => <Bx key={z} p={[0, -0.05, z]} s={[8.1, 0.9, 0.28]} m={frame} e={0.12} />)}
      {/* battery */}
      <Bx p={[-1.7, 0, -0.4]} s={[3.8, 0.62, 10]} m={flat('#26262F', 0.45)} e={0.1} /><Sign p={[-1.7, 0.318, -0.7]} r={[-Math.PI / 2, 0, 0]} w={3.2} h={5.4} tex={txt('batt', 640, 1080, '#E8E4DA', [['BATTERY', 120, 150, '#1A1420'], ['NOT WHAT', 84, 400, '#C8322A'], ["YOU'RE LOOKING", 84, 500, '#C8322A'], ['FOR', 84, 600, '#C8322A'], ['Li-ion  3.8 V', 62, 830, '#4A4658'], ['keep going', 62, 960, '#4A4658']], (g) => { g.strokeStyle = '#1A1420'; g.lineWidth = 10; g.strokeRect(20, 20, 600, 1040); })} k="batt" />
      {[-3.2, -0.3].map((x) => <Bx key={x} p={[x, 0.02, 4.95]} s={[0.35, 0.5, 0.7]} m={flat('#F2B632', 0.5)} e={0.03} />)}
      {/* board, shields, camera block, speaker, motor, ribbon cables, screws */}
      <Bx p={[2.15, 0, -1.7]} s={[3.1, 0.2, 11]} m={tm('pcb', pcb(), { rough: 0.5, bump: 1.5 })} e={0.04} /><Boxes list={parts} m={tm('smd', null, { rough: 0.4 })} /><Boxes list={pads} m={tm('pads', null, { rough: 0.3, metal: 0.5 })} />
      {([[2.6, -6.0, 1.7, 1.3], [1.4, -0.9, 1.2, 1.6], [2.9, -0.6, 1.1, 2.1], [2.0, 2.3, 2.0, 1.5]] as const).map(([x, z, w, d], i) => <group key={i}><Bx p={[x, 0.21, z]} s={[w, 0.24, d]} m={steel} e={0.04} />{[-1, 1].map((k) => <Sp key={k} p={[x + k * w * 0.36, 0.335, z - d * 0.36]} a={0.05} m={dark} />)}</group>)}
      {([[-2.6, -6.9], [-0.9, -6.9], [-1.75, -5.95]] as const).map(([x, z], i) => i < 3 && <group key={i} position={[x, 0, z - 0.1]}><Cy p={[0, 0.1, 0]} a={0.72} h={0.75} m={frame} n={40} /><Cy p={[0, 0.49, 0]} a={0.6} h={0.06} m={dark} n={40} /><Cy p={[0, 0.53, 0]} a={0.42} h={0.04} m={flat('#1C2A6A', 0.08, 0.3)} n={40} /><Cy p={[0, 0.56, 0]} a={0.18} h={0.02} m={flat('#0A0A20', 0.05)} n={30} /></group>)}
      <Bx p={[-1.9, 0.05, 6.4]} s={[2.9, 0.6, 1.5]} m={steel} e={0.08} /><Bx p={[1.9, 0.05, 6.2]} s={[3.1, 0.6, 2]} m={dark} e={0.1} />{Array.from({ length: 24 }, (_, i) => <Cy key={i} p={[0.7 + (i % 8) * 0.34, 0.36, 5.7 + Math.floor(i / 8) * 0.4]} a={0.07} h={0.02} m={frame} n={10} />)}
      {([[0.4, 3.4, 4.4, 0.4], [0.5, -5.0, -2.0, 0.35]] as const).map(([x, z0, z1, w], i) => <Bx key={i} p={[x, 0.2, (z0 + z1) / 2]} s={[w, 0.05, Math.abs(z1 - z0)]} m={flat('#D8803A', 0.5)} e={0.02} />)}
      {[[3.5, 3.6], [0.85, 3.6], [3.5, -7.0], [-3.5, 7.7], [3.5, 7.7]].map(([x, z], i) => <group key={i}><Cy p={[x, 0.16, z]} a={0.15} h={0.12} m={gold} n={18} /><Bx p={[x, 0.225, z]} s={[0.18, 0.01, 0.03]} m={dark} e={0} /><Bx p={[x, 0.225, z]} s={[0.03, 0.01, 0.18]} m={dark} e={0} /></group>)}
      {/* the processor */}
      <Pool p={[CHIP[0], 0.1, CHIP[2]]} w={1.7} d={1.7} /><Bx p={[CHIP[0], 0.16, CHIP[2]]} s={[1.1, 0.12, 1.1]} m={flat('#0C0C14', 0.22, 0.2)} e={0.025} /><Sign p={[CHIP[0], 0.2225, CHIP[2]]} r={[-Math.PI / 2, 0, 0]} w={1.0} h={1.0} tex={txt('chip', 512, 512, '#0E0E18', [['19,000,000,000', 64, 210, '#E8E4F4'], ['SWITCHES INSIDE', 46, 280, '#A8A4C0'], ['(no, really)', 36, 380, '#7C78A0']])} k="chip" />
      {n === 6 && <><group position={[CHIP[0] + 2.0 + thumbX, 0.1, CHIP[2] + 0.12]} rotation={[0, 0.12, 0]}>
        <mesh position={[0.75, 0.42, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.72, 1, 1.12]} material={flat('#F2C4A4', 0.55)} castShadow receiveShadow><capsuleGeometry args={[0.52, 3, 10, 32]} /></mesh>
        <mesh position={[-0.8, 0.7, 0]} rotation={[0, 0, 0.22]} scale={[0.4, 0.07, 0.36]} material={flat('#FFE9DC', 0.15)} castShadow><sphereGeometry args={[1, 32, 16]} /></mesh><mesh position={[-0.5, 0.772, 0]} rotation={[0, 0, 0.12]} scale={[0.1, 0.03, 0.22]} material={flat('#FFFFFF', 0.2)}><sphereGeometry args={[1, 20, 10]} /></mesh></group></>}
      {/* display and glass, lifted straight up */}
      {n === 5 && <group>{<mesh position={[0, 4.2, 0]} rotation={[-Math.PI / 2, 0, 0]} material={tm('disp', catTex(0), { color: '#000000', emissive: '#ffffff', emi: 0.75, emiMap: true, noBump: true, side: THREE.DoubleSide })}><planeGeometry args={[7.7, 16.2]} /></mesh>}<Bx p={[0, 4.6, 0]} s={[7.9, 0.1, 16.5]} m={tm('glassp', null, { color: '#BFE4FF', transparent: true, opacity: 0.22, rough: 0.05 })} e={0.05} ns /></group>}
      <group userData={{ auditSkip: true }}><Motes t={t} c={[0.5, 1.6, -1]} r={[4, 1.6, 6]} n={90} col="#FFE8C8" o={0.5} s={0.02} /></group>
    </group>
  );
};

// ---------- the chip's surface
export const dieLights = (_t: number) => [{ pos: [-3.5, 7.5, 5] as V3, col: '#FFDCA8', cardCol: '#FFF1D6', i: 95, rim: 1 }, { pos: [HAIR[0], hairLift(_t) * 0.6 + 0.35, HAIR[2] + 0.3] as V3, col: '#6CE8FF', i: 13 * clamp(hairLift(_t) / 1.5), rim: 1 }, { pos: [6, 5, -7] as V3, col: '#FF8AC8', i: 70, rim: 2 }];
export const dieFloor = () => ct('dieF', 1024, 1024, (g, r) => {
  g.fillStyle = '#4A3E94'; g.fillRect(0, 0, 1024, 1024); const C = ['#6A4CC0', '#2E7EA8', '#8A4AA8', '#3A5AC8', '#B8783A', '#2A9A90'];
  for (let i = 0; i < 70; i++) { const x = Math.floor(r() * 16) * 64, y = Math.floor(r() * 16) * 64, w = (1 + Math.floor(r() * 4)) * 64 - 8, h = (1 + Math.floor(r() * 3)) * 64 - 8, c = C[i % 6]; g.fillStyle = c; g.fillRect(x + 4, y + 4, w, h); g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 2; const v = r() < 0.5; for (let k = 8; k < (v ? w : h); k += 9) { g.beginPath(); if (v) { g.moveTo(x + 4 + k, y + 8); g.lineTo(x + 4 + k, y + h); } else { g.moveTo(x + 8, y + 4 + k); g.lineTo(x + w, y + 4 + k); } g.stroke(); } }
  g.strokeStyle = '#F0C068'; g.lineWidth = 5; for (let i = 0; i < 12; i++) { const y = Math.floor(r() * 32) * 32; g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); } });
export const DieGround: React.FC = () => {
  const blocks = useMemo(() => { const L: Inst[] = []; for (let i = 0; i < 1500; i++) { const x = (rnd(i) - 0.5) * 70, z = 8 - rnd(i + 0.4) * 70; if (Math.abs(x - 0.6) < 4.2 && z > -5.5) continue; const h = 0.06 + rnd(i + 9) * 0.35; L.push({ p: [x, h / 2, z], s: [0.5 + rnd(i + 2) * 2.2, h, 0.5 + rnd(i + 3) * 2.2], c: ['#7A5AD0', '#3A8EB8', '#A85AB8', '#4A6AD8', '#D89048', '#34AAA0'][i % 6] }); } return L; }, []);
  return <><mesh rotation={[-Math.PI / 2, 0, 0]} material={tm('dieF', dieFloor(), { rep: [7, 7], rough: 0.3, metal: 0.25, bump: 1.5 })} receiveShadow><planeGeometry args={[90, 90]} /></mesh><Boxes list={blocks} m={tm('dieB', null, { rough: 0.35, metal: 0.2 })} /></>;
};
const hairTex = () => ct('hairT', 1024, 1024, (g, r) => { g.setTransform(0, 1, 1, 0, 0, 0); g.fillStyle = '#8A5230'; g.fillRect(0, 0, 1024, 1024); for (let y = 0; y < 22; y++) { const Y = 1024 - y * 47; const pts: number[] = Array.from({ length: 33 }, (_, i) => Y + Math.sin(i * 1.7 + y * 2) * 11 + (r() - 0.5) * 20); pts[32] = pts[0]; g.beginPath(); g.moveTo(0, 1024); pts.forEach((v, i) => g.lineTo(i * 32, v)); g.lineTo(1024, 1200); g.lineTo(0, 1200); g.fillStyle = ['#A8683C', '#96592F', '#B4744A'][y % 3]; g.globalAlpha = 0.0; g.fill(); g.globalAlpha = 1; g.strokeStyle = '#4E2A18'; g.lineWidth = 9; g.beginPath(); pts.forEach((v, i) => i ? g.lineTo(i * 32, v) : g.moveTo(0, v)); g.stroke(); g.strokeStyle = '#D89A68'; g.lineWidth = 5; g.beginPath(); pts.forEach((v, i) => i ? g.lineTo(i * 32, v + 9) : g.moveTo(0, v + 9)); g.stroke(); } });
const dotsTex = () => ct('dots', 1024, 1024, (g) => { g.fillStyle = '#04102A'; g.fillRect(0, 0, 1024, 1024); for (let x = 0; x < 50; x++) for (let y = 0; y < 50; y++) { const d = Math.hypot(x - 24.5, y - 24.5); if (d > 24.5) continue; g.fillStyle = ['#7CF0FF', '#A8FFE0', '#B8C8FF'][(x * 7 + y * 3) % 3]; g.fillRect(x * 20.48 + 4, y * 20.48 + 4, 12, 12); } });
export const Die: React.FC<{ t: number }> = ({ t }) => {
  const L = hairLift(t), hm = tm('hair', hairTex(), { rep: [3, 1], rough: 0.55, bump: 5 });
  const salt = paint('concrete', '#F4F4FF', [1, 1], 1.9, { rough: 0.25, bump: 1.2 });
  return (
    <group>
      <DieGround />
      {L < 1 && <Pool p={HAIR} w={4.6} d={4.2} />}
      <mesh position={[HAIR[0], 0.02, HAIR[2]]} rotation={[-Math.PI / 2, 0, 0]} material={tm('dots', dotsTex(), { color: '#000000', emissive: '#ffffff', emi: 2.6, emiMap: true, noBump: true })}><circleGeometry args={[HAIR_R * 0.96, 64]} /></mesh>
      <group position={[HAIR[0], L + 0.04, HAIR[2]]}>
        <Tube pts={[[0, 0, 0], [0.02, 1, 0], [0.15, 3.5, -0.2], [0.9, 8, -0.9], [3.2, 14, -2.5], [8, 21, -5]]} a={HAIR_R} n={120} m={hm} />
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.001, 0]} material={tm('hairEnd', ct('hairEnd', 256, 256, (g, r) => { g.fillStyle = '#C08A58'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 700; i++) { g.fillStyle = r() < 0.5 ? '#8A5230' : '#D8A878'; g.beginPath(); g.arc(r() * 256, r() * 256, 2 + r() * 4, 0, 7); g.fill(); } g.fillStyle = '#4E2A18'; g.beginPath(); g.arc(128, 128, 20, 0, 7); g.fill(); }), { rough: 0.8 })}><circleGeometry args={[HAIR_R, 48]} /></mesh>
      </group>
      <group position={shotNo(t) === 8 ? [-0.45, 2.1, -4.6] : [-1.5, 0, -2.6]} rotation={[0, shotNo(t) === 8 ? 0 : -0.1, 0]} scale={shotNo(t) === 8 ? 1.5 : 1}><Cy p={[0, -0.3, -0.08]} a={0.04} h={2.6} m={flat('#D8DCE4', 0.3, 0.6)} /><Bx p={[0, 1.2, 0]} s={[1.35, 0.8, 0.06]} m={flat('#2A2450', 0.5)} /><Sign p={[0, 1.2, 0.032]} w={1.28} h={0.73} tex={shotNo(t) === 8 ? txt('room', 700, 400, '#F2B632', [['ROOM FOR', 100, 110, '#1A1420'], ['1,000,000', 138, 250, '#1A1420'], ['switches', 60, 350, '#1A1420']]) : txt('hairS', 700, 400, '#F2B632', [['HAIR', 170, 130, '#1A1420'], ['(one)', 80, 250, '#1A1420'], ['please do not climb', 54, 345, '#1A1420']])} k={shotNo(t) === 8 ? 'room' : 'hairS'} /></group>
      {/* grains of salt, house sized, and skin flakes */}
      {([[-7, -13, 8, 0.4], [8, -20, 9, -0.3], [-14, -26, 10, 0.9]] as const).map(([x, z, s, r], i) => <group key={i} position={[x, s / 2 - 0.1, z]} rotation={[0, r, 0.03]}><Bx p={[0, 0, 0]} s={[s, s, s]} m={salt} e={0.5} /><Sign p={[0, 0.6, s / 2 + 0.02]} w={s * 0.62} h={s * 0.24} tex={txt('salt', 640, 250, null, [['SALT', 190, 125, '#8A7CC8']])} k="salt" alpha /></group>)}
      {Array.from({ length: 14 }, (_, i) => <mesh key={i} position={[(rnd(i) - 0.5) * 16, 0.12, -4 - rnd(i + 3) * 9]} rotation={[-1.4 + rnd(i) * 0.4, rnd(i + 5) * 3, 0]} material={flat('#E8D0C8', 0.8, 0, { side: THREE.DoubleSide })} castShadow><circleGeometry args={[0.3 + rnd(i + 1) * 0.5, 6]} /></mesh>)}
      <group userData={{ auditSkip: true }}><Motes t={t} c={[0, 3, -2]} r={[5, 3, 5]} n={140} col="#E8DCFF" o={0.6} s={0.03} /></group>
    </group>
  );
};

// ---------- the wiring
export const metalLights = (t: number) => { const y = platY(t); return [{ pos: [-1.1, y + 4.2, 3.2] as V3, col: '#FFD9A0', cardCol: '#FFF1D6', i: 34, rim: 1 }, { pos: [0.9, y - 1.4, 1.2] as V3, col: '#FF6AA8', i: 14, rim: 2 }, { pos: [1.4, shotNo(t) === 11 ? 5 : y + 1.4, 4.4] as V3, col: '#B8A8FF', i: 26, rim: 0 }]; };
const FLOORS: [number, string, string][] = [[11, 'FLOOR 12', 'WIRES'], [10, 'FLOOR 11', 'WIRES'], [9, 'FLOOR 10', 'MORE WIRES'], [8, 'FLOOR 9', 'MORE WIRES'], [7, 'FLOOR 8', 'STILL WIRES'], [6, 'FLOOR 7', 'GUESS'], [5, 'FLOOR 6', 'WIRES'], [4, 'FLOOR 5', 'WIRES (THIN)'], [3, 'FLOOR 4', 'WIRES'], [2, 'FLOOR 3', 'OH LOOK. WIRES'], [1, 'FLOOR 2', 'WIRES'], [0, 'FLOOR 1', 'SWITCHES: BELOW']];
export const Metal: React.FC<{ t: number }> = ({ t }) => {
  const n = shotNo(t), y = platY(t);
  const bars = useMemo(() => { const L: Inst[] = [], cop = ['#F09050', '#E47C42', '#F8A868']; for (let f = 0; f < 12; f++) { const w = 0.34 + f * 0.05, Y = f * FLOOR_H + 2.5, h = w * 1.15, step = w * 2.5; for (let a = -9; a <= 9; a += step) { const c = cop[Math.floor(Math.abs(a * 7 + f)) % 3]; if (f % 2 === 0) { if (a > 6) continue; if (a < -1.9 - w / 2) L.push({ p: [0, Y, a], s: [18, h, w], c }); else for (const s of [-1, 1]) L.push({ p: [s * 5.5, Y, a], s: [7, h, w], c }); } else { if (Math.abs(a) > 1.95 + w / 2) L.push({ p: [a, Y, -1.5], s: [w, h, 15], c }); else L.push({ p: [a, Y, -5.6], s: [w, h, 7], c }); } } } return L; }, []);
  const vias = useMemo(() => { const L: Inst[] = []; for (let f = 0; f < 11; f++) for (let i = 0; i < 34; i++) { const s = rnd(i + f * 40) < 0.5 ? -1 : 1, back = rnd(i * 3 + f) < 0.4; const x = back ? (rnd(i + f) - 0.5) * 8 : s * (2.5 + rnd(i * 2 + f) * 5), z = back ? -2.6 - rnd(i + f * 7) * 4 : -2 + rnd(i * 5 + f) * 7; L.push({ p: [x, f * FLOOR_H + 2.5 + FLOOR_H / 2, z], s: [0.14 + f * 0.015, FLOOR_H, 0.14 + f * 0.015], c: '#FFC080' }); } return L; }, []);
  const yel = flat('#F2B632', 0.5), cyl = useMemo(() => new THREE.CylinderGeometry(1, 1, 1, 14), []);
  return (
    <group>
      <Boxes list={bars} m={tm('copper', null, { rough: 0.32, metal: 0.55, env: 1.4 })} /><Boxes list={vias} m={tm('via', null, { rough: 0.3, metal: 0.5 })} geo={cyl} />
      {/* faint glass insulator at each floor: edges catch the light */}
      {Array.from({ length: 12 }, (_, f) => [-1, 1].map((s) => <mesh key={f + '_' + s} position={[s * 5.5, f * FLOOR_H + 1.6, -1.5]} material={tm('ild', null, { color: '#8C7CFF', transparent: true, opacity: 0.16, rough: 0.2 })}><boxGeometry args={[7, 0.06, 15]} /></mesh>))}
      {FLOORS.map(([f, a, b]) => <group key={f} position={[0, f * FLOOR_H + (f === 0 ? 3.35 : 1.55), -1.62]}><Bx p={[0, 0, 0]} s={[2.2, 1.0, 0.06]} m={flat('#1E1A44', 0.5)} /><Sign p={[0, 0, 0.034]} w={2.1} h={0.92} tex={txt('fl' + f, 840, 368, '#1E1A44', [[a, 92, 110, '#F2B632'], [b, b.length > 12 ? 92 : 120, 255, '#FFFFFF']])} k={'fl' + f} emi={0.8} /></group>)}
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={flat('#171336', 0.25)} receiveShadow><planeGeometry args={[40, 40]} /></mesh>
      {/* the window cleaner's lift */}
      <group position={[0, y, 0]}><Bx p={[0, 0, 0]} s={[1.9, 0.12, 1.3]} m={paint('cabinet', '#F2B632', [1, 1])} /><Bx p={[0, 0.1, 0.63]} s={[1.9, 0.1, 0.05]} m={yel} />{[-0.9, 0.9].map((x) => <group key={x}>{[-0.6, 0.6].map((z) => <Cy key={z} p={[x, 0.55, z]} a={0.03} h={1.0} m={yel} n={10} />)}<Bx p={[x, 1.05, 0]} s={[0.06, 0.06, 1.28]} m={yel} /><Cy p={[x, 10, -0.6]} a={0.018} h={20} m={flat('#D8DCE4', 0.3, 0.5)} n={8} /></group>)}<Bx p={[0, 1.05, -0.6]} s={[1.86, 0.06, 0.06]} m={yel} /></group>
      <group userData={{ auditSkip: true }}><Motes t={t} c={[0, y + 1.5, 1.5]} r={[1.8, 3, 3]} n={70} col="#FFD8B8" o={0.6} s={0.025} /></group>
    </group>
  );
};
export const _c = [cutOf, ws, glow];
