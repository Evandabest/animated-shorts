// Two short places: a cloud with a cable hanging out of it (the thing the internet is not), and the ocean floor (where it actually is).
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { V3, shotNo, ws, T, seaY, cableAt, rnd, clamp, cutOf } from './cues';
import { Bx, Cy, Sp, Tube, Pool, Sign, pm, paint, flat, glow, txt, tm, ct } from './kit';
import { makeTerrain } from './nature';
import { Motes } from './lookworld';
import { glowTex } from './props';
export const CloudGag: React.FC<{ t: number }> = ({ t }) => {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 1, emissive: '#8894D8', emissiveIntensity: 0.16 }), []);
  const puffs = useMemo(() => Array.from({ length: 34 }, (_, i) => { const a = i * 2.399, r = Math.sqrt(i / 34); return [Math.cos(a) * r * 2.5, 8.5 + (1 - r) * 0.75 + (rnd(i) - 0.3) * 0.5 * (1 - r * 0.6), Math.sin(a) * r * 1.2, 0.55 + (1 - r) * 0.75 + rnd(i + 7) * 0.2] as const; }), []);
  const sea = useMemo(() => { const x = new THREE.MeshStandardMaterial({ color: '#1E6EA0', roughness: 0.22, metalness: 0.1, bumpScale: 6, bumpMap: ct('ripple', 512, 512, (g, r) => { g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 2600; i++) { g.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.22)'; g.lineWidth = 2 + r() * 3; const X = r() * 512, Y = r() * 512; g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + 14, Y - 5, X + 28, Y); g.stroke(); } }, { srgb: false, repeat: [60, 60] }) }); return x; }, []);
  const sw = 0.12 * Math.sin(t * 1.6);
  return (
    <group>
      <mesh material={sea} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[900, 900]} /></mesh>
      {puffs.map(([x, y, z, r], i) => <mesh key={i} material={m} position={[x, y, z]} scale={[r * 1.15, r, r]} castShadow receiveShadow><icosahedronGeometry args={[1, 5]} /></mesh>)}
      <Tube pts={[[0.3, 8.6, 1.0], [0.35, 7.3, 1.2], [0.1 + sw * 0.5, 6.1, 1.3], [0.35 + sw, 5.0, 1.3]]} a={0.05} m={flat('#F2B632', 0.5)} />
      <group position={[0.35 + sw, 4.8, 1.3]} rotation={[0, 0.3, sw * 0.6]} scale={1.7}><Bx p={[0, 0.06, 0]} s={[0.15, 0.2, 0.13]} m={flat('#F2B632', 0.5)} e={0.03} /><Bx p={[0, -0.12, 0]} s={[0.19, 0.22, 0.16]} m={flat('#E8F2FF', 0.15)} e={0.015} />{Array.from({ length: 8 }, (_, i) => <Bx key={i} p={[-0.07 + i * 0.02, -0.19, 0.082]} s={[0.011, 0.07, 0.004]} m={flat('#E8B84A', 0.25, 0.9)} e={0.001} ns />)}<Bx p={[0, -0.06, -0.11]} s={[0.06, 0.2, 0.02]} r={[0.25, 0, 0]} m={flat('#E8F2FF', 0.15)} /></group>
      {[[-9, 11, -22, 2.2], [10, 14, -30, 2.8], [-16, 7, -44, 3], [17, 6, -50, 3.2]].map(([x, y, z, s], k) => <group key={k} position={[x, y, z]}>{Array.from({ length: 12 }, (_, i) => <mesh key={i} material={m} position={[(rnd(i + k * 20) - 0.5) * 4 * s * 0.6, rnd(i + k * 9) * s * 0.35, (rnd(i + k) - 0.5) * s]} scale={s * (0.4 + rnd(i * 3 + k) * 0.35)}><icosahedronGeometry args={[1, 4]} /></mesh>)}</group>)}
    </group>
  );
};
export const FISH = (t: number): V3 => [0.78 + 0.12 * Math.sin(t * 0.6), 1.2 + 0.06 * Math.sin(t * 1.1), -2.6 - 0.06 * t % 1];
const LURE = (t: number): V3 => { const f = FISH(t); return [f[0] - 0.62, f[1] + 0.3, f[2] + 0.42]; };
type Pulse = { s: number; v: number; col: string };
// data runs both ways until the last word, then the line goes dark (it is the day the internet is gone)
const pulses = (t: number): Pulse[] => { const off = t > cutOf(22) - 0.28; if (off) return []; return Array.from({ length: 9 }, (_, i) => { const out = i % 2 === 0, v = out ? -7 : 7; return { s: 6 - ((((t * 7 + i * 5.1) % 30) + 30) % 30) * (out ? 1 : 1) + (out ? 0 : 0), v, col: out ? '#5AB8FF' : '#FFC860' }; }).map((p, i) => i % 2 ? { ...p, s: -24 + ((((t * 7 + i * 5.1) % 30) + 30) % 30) } : p); };
export const seaLights = (t: number) => { const sh = shotNo(t), near = pulses(t).filter((p) => p.s < 2.5).sort((a, b) => b.s - a.s)[0]; const c = near ? cableAt(near.s) : [0, 0.1, 0] as V3; return [{ pos: LURE(t), col: '#9CFFD0', i: 3.2, rim: 1 }, { pos: [c[0], c[1] + 0.28, c[2]] as V3, col: near?.col ?? '#5AB8FF', i: near ? 1.5 : 0, rim: 0 }, { pos: [0.6, 2.6, sh === 20 ? 2.4 : 1.4] as V3, col: '#7CB0FF', i: 5, rim: 0 }]; };
const Anglerfish: React.FC<{ t: number }> = ({ t }) => { const f = FISH(t), sk = paint('concrete', '#B88AC0', [1.5, 1.5], 1.4, { rough: 0.5 }), fin = flat('#8A5A80', 0.6, 0, { side: THREE.DoubleSide }), l = LURE(t), bone = flat('#F8F0D8', 0.4); return (
  <group><group position={f} rotation={[0, -0.75, 0.05 * Math.sin(t)]}>
    <Sp p={[0, 0, 0]} a={0.42} s={[0.85, 0.9, 1.1]} m={sk} /><Sp p={[0, -0.1, 0.34]} a={0.3} s={[1.05, 0.55, 0.5]} m={flat('#2A1428', 0.6)} /><Sp p={[0, -0.25, 0.3]} a={0.32} s={[1.05, 0.42, 0.75]} m={sk} />
    {Array.from({ length: 11 }, (_, i) => { const a = (i - 5) * 0.2; return <group key={i}><mesh position={[Math.sin(a) * 0.3, -0.1, 0.25 + Math.cos(a) * 0.26]} rotation={[0.15, 0, 0]} material={bone}><coneGeometry args={[0.016, 0.12 + (i % 3) * 0.03, 6]} /></mesh>{i % 2 === 0 && <mesh position={[Math.sin(a) * 0.28, 0.07, 0.25 + Math.cos(a) * 0.23]} rotation={[Math.PI, 0, 0]} material={bone}><coneGeometry args={[0.014, 0.11, 6]} /></mesh>}</group>; })}
    {[-1, 1].map((s) => <group key={s}><Sp p={[s * 0.2, 0.2, 0.3]} a={0.1} m={flat('#F8F4E0', 0.2)} /><Sp p={[s * 0.19 - 0.03, 0.19, 0.385]} a={0.045} m={flat('#120A18', 0.1)} /><Sp p={[s * 0.2, 0.26, 0.3]} a={0.105} s={[1.05, 0.5, 1]} m={sk} /><mesh position={[s * 0.38, -0.05, -0.1]} rotation={[0, s * (0.9 + 0.25 * Math.sin(t * 6)), 0]} material={fin}><circleGeometry args={[0.2, 12, 0, Math.PI]} /></mesh></group>)}
    <mesh position={[0, 0.02, -0.6]} rotation={[0, Math.PI / 2 + 0.3 * Math.sin(t * 5), 0]} material={fin}><circleGeometry args={[0.27, 14]} /></mesh><mesh position={[0, 0.4, -0.12]} rotation={[0, Math.PI / 2, 0]} material={fin}><circleGeometry args={[0.2, 12, 0, Math.PI]} /></mesh></group>
    <Tube pts={[[f[0] - 0.12, f[1] + 0.34, f[2] + 0.12], [f[0] - 0.3, f[1] + 0.66, f[2] + 0.3], [f[0] - 0.55, f[1] + 0.6, f[2] + 0.4], l]} a={0.014} m={flat('#8A5A80')} ns /><Sp p={l} a={0.055} m={glow('#9CFFD0', 12)} ns /></group>); };
const word = (s: string, c: string) => txt('w' + s, 1024, 300, null, [[s, s.length > 10 ? 110 : s.length > 5 ? 160 : 210, 150, '#FFFFFF']], (g) => { const z = s.length > 10 ? 110 : s.length > 5 ? 160 : 210; g.font = `900 ${z}px Inter`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeStyle = '#0A1238'; g.lineWidth = 26; g.lineJoin = 'round'; g.strokeText(s, 512, 150, 920); });
// a message: glowing letters riding above the cable from z0 to z1
const Msg: React.FC<{ s: string; t: number; a: number; b: number; z0: number; z1: number; col: string; w: number; y?: number }> = ({ s, t, a, b, z0, z1, col, w, y = 0.34 }) => {
  if (t < a || t > b) return null; const u = (t - a) / (b - a), e = 1 - Math.pow(1 - u, 2.2), c = cableAt(z0 + (z1 - z0) * e), o = Math.min(1, (t - a) / 0.08, (b - t) / 0.12);
  const m = useMemo(() => new THREE.MeshBasicMaterial({ map: word(s, col), color: new THREE.Color(col).multiplyScalar(0.62), transparent: true, depthWrite: false, toneMapped: false, fog: false }), [s, col]); m.opacity = o;
  return <mesh position={[c[0], c[1] + y + 0.3 * Math.max(0, (-0.7 - c[2]) / 2.5), c[2]]} rotation={[0, 0.16, 0]} material={m} renderOrder={8}><planeGeometry args={[w, w * 0.293]} /></mesh>; };
export const Sea: React.FC<{ t: number }> = ({ t }) => {
  const g = useMemo(() => { const geo = makeTerrain(60, 220, (x, z) => seaY(x, z - 14), (x, z, y) => new THREE.Color().setHSL(0.1, 0.35, 0.5 + y * 0.12)); const uv = geo.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 16, uv.getY(i) * 16); return geo; }, []);
  const scatter = useMemo(() => { const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), paint('concrete', '#FFFFFF', [1, 1], 1.4), 2600), o = new THREE.Object3D(), c = new THREE.Color(); for (let i = 0; i < 2600; i++) { const far = rnd(i * 1.7), x = (rnd(i) - 0.5) * (4 + far * 16), z = 4 - rnd(i + 0.5) * 24; const near = Math.abs(x - cableAt(z)[0]) < 0.12; const s = near ? 0.006 : 0.008 + Math.pow(rnd(i * 3.1), 6) * (Math.abs(x) > 1.4 ? 0.34 : 0.06); o.position.set(x, seaY(x, z) + s * 0.3, z); o.rotation.set(rnd(i) * 6, rnd(i + 2) * 6, 0); o.scale.set(s, s * (0.55 + rnd(i + 4) * 0.4), s * 0.9); o.updateMatrix(); im.setMatrixAt(i, o.matrix); c.setHSL(0.06 + rnd(i + 8) * 0.06, 0.2, 0.35 + rnd(i + 3) * 0.3); im.setColorAt(i, c); } im.castShadow = im.receiveShadow = true; im.frustumCulled = false; return im; }, []);
  const ctl = useMemo(() => Array.from({ length: 80 }, (_, i) => cableAt(7 - i * 0.42)), []);
  const hose = useMemo<V3[]>(() => { const P: [number, number][] = [[3.4, 2.4], [2.2, 1.9], [1.3, 1.5], [0.75, 0.95], [0.48, 0.55], [0.42, 0.2]]; return P.map(([x, z]) => [x, seaY(x, z) + 0.045, z]); }, []);
  const sh = shotNo(t), ps = pulses(t), qT = ws(143);
  return (
    <group>
      <mesh geometry={g} material={tm('seabed', null, { vc: true, rough: 0.95 })} position={[0, 0, -14]} receiveShadow /><mesh geometry={g} material={pm('sand', '#C8C0E0', [1, 1], { transparent: true, opacity: 0.75, rough: 0.95 })} position={[0, 0.004, -14]} receiveShadow /><primitive object={scatter} />
      <Tube pts={ctl} a={0.045} n={400} m={flat('#15151F', 0.35)} />{Array.from({ length: 26 }, (_, i) => { const z = 6 - i * 1.1, c = cableAt(z), c2 = cableAt(z - 0.1); return <Cy key={i} p={c} a={0.0475} h={0.07} r={[Math.PI / 2, 0, Math.atan2(c2[0] - c[0], 0.1)]} m={flat('#F2B632', 0.5)} />; })}
      {ps.map((p, i) => { const c = cableAt(p.s); return <group key={i}>{Array.from({ length: 18 }, (_, k) => { const q = cableAt(p.s - Math.sign(p.v) * k * 0.036); return <mesh key={k} position={q} material={glow(p.col, 4.5 * (1 - k / 18))}><sphereGeometry args={[0.0485, 12, 8]} /></mesh>; })}<mesh position={[c[0], c[1] + 0.05, c[2]]} renderOrder={4}><planeGeometry args={[0.7, 0.7]} /><meshBasicMaterial map={glowTex()} color={p.col} transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh></group>; })}
      {/* the garden hose, for scale, with its brass nozzle */}
      <Tube pts={hose} a={0.043} m={flat('#3EA04A', 0.35)} n={60} />{[0, 1].map((k) => <Cy key={k} p={[hose[5][0] - 0.004, hose[5][1], hose[5][2] - 0.04 - k * 0.1]} a={0.052 - k * 0.012} h={0.1} r={[Math.PI / 2, 0, 0]} m={flat('#E0A840', 0.25, 0.85)} />)}<Sign p={[0.5, seaY(0.5, -0.5) + 0.17, -0.48]} r={[0, 0.25, 0]} w={0.4} h={0.167} tex={txt('hosetag', 480, 200, '#F8F0DC', [['GARDEN HOSE', 62, 70, '#2F7A44'], ['(for scale)', 44, 145, '#2A2438']])} k="hosetag" /><Cy p={[0.5, seaY(0.5, -0.5) + 0.05, -0.49]} a={0.008} h={0.2} m={flat('#C8A878')} />
      <group position={[-0.62, seaY(-0.62, -2.0), -2.0]} rotation={[0, 0.3, 0.04]}><Cy p={[0, 0.3, -0.02]} a={0.02} h={0.6} m={flat('#8A7A70')} /><Bx p={[0, 0.62, 0]} s={[0.86, 0.42, 0.03]} m={flat('#F2B632', 0.5)} /><Sign p={[0, 0.62, 0.017]} w={0.82} h={0.385} tex={txt('trip', 900, 420, '#F2B632', [['PLEASE DO NOT', 92, 90, '#1A1420'], ['TRIP OVER', 92, 205, '#1A1420'], ['THE INTERNET', 92, 320, '#1A1420']])} k="trip" /></group>
      <Anglerfish t={t} />
      {/* tube sponges, sea pens, an urchin or two */}
      {[[-1.8, -0.4], [2.0, -1.2], [-2.4, -4], [1.7, -5.5], [-1.3, -6.8], [2.8, -3.4], [-3.4, -1.8]].map(([x, z], i) => <group key={i} position={[x, seaY(x, z), z]}>{Array.from({ length: 6 }, (_, k) => { const h = 0.22 + rnd(i * 6 + k) * 0.42, a = k * 1.1; return <mesh key={k} position={[Math.cos(a) * 0.12, h / 2, Math.sin(a) * 0.12]} rotation={[Math.sin(a) * 0.18, 0, -Math.cos(a) * 0.18]} material={paint('concrete', ['#E86A7A', '#F0A050', '#B878D8'][i % 3], [0.5, 0.5], 1.5, { side: THREE.DoubleSide })} castShadow receiveShadow><cylinderGeometry args={[0.06, 0.035, h, 14, 1, true]} /></mesh>; })}</group>)}
      <group userData={{ auditSkip: true }}><Motes t={t} c={[0, 1.3, -0.5]} r={[2.2, 1.5, 3.4]} n={130} col="#A8D0FF" o={0.5} s={0.012} /></group>
      {sh === 21 && <>{[0, 1, 2].map((k) => <Msg key={k} s={['GOOD FOR $2.49?', 'IS HE PAID UP?', 'WHICH WAY?'][k]} t={t} a={qT + k * 0.32} b={ws(146) + 0.1 + k * 0.1} z0={-0.75} z1={-2.9 + k * 0.75} col="#7CC8FF" w={0.9} y={0.74 + k * 0.13} />)}<Msg s="YES" t={t} a={T.yes - 0.03} b={T.paid - 0.05} z0={-3.2} z1={-0.7} col="#7CFFA8" w={1.1} y={0.84} /><Msg s="PAID" t={t} a={T.paid - 0.03} b={T.turn - 0.05} z0={-3.2} z1={-0.7} col="#FFD070" w={1.1} y={0.84} /><Msg s="TURN LEFT" t={t} a={T.turn - 0.03} b={cutOf(22) + 1} z0={-3.2} z1={-0.7} col="#FFA0C0" w={1.0} y={0.84} /></>}
    </group>
  );
};
