// The bottom: silicon fins and gates; then how they are made: placing by hand (the joke), the EUV light source and wafer, cities
// appearing, and flat switches stood on edge. Electrons, letters and people are not to scale; the fin-and-gate shape is.
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { V3, T, shotNo, rnd, clamp, sprog, prog, lerp, gateOpen, gateDrop, cutOf } from './cues';
import { Bx, Cy, Sp, Pool, Sign, paint, flat, glow, txt, tm, ct } from './kit';
import { Motes } from './lookworld';
import { Boxes, DieGround } from './chip';
import { glowTex } from './props';
const q1 = (x: number) => Math.round(x * 10) / 10;
const Halo: React.FC<{ p: V3; s: number; c: string; o: number }> = ({ p, s, c, o }) => <sprite position={p} scale={[s, s, 1]} renderOrder={6} userData={{ auditSkip: true }}><spriteMaterial map={glowTex()} color={c} transparent opacity={o} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} fog={false} /></sprite>;

// ---------- fins and gates
const on = (t: number) => shotNo(t) === 14 ? sprog(t, T.lights - 0.05, T.lights + 0.5) : 1;
export const finLights = (t: number) => { const k = on(t), n = shotNo(t), open = n >= 18 || gateOpen(t);
  return [{ pos: n === 15 ? [1.2, 4.2, 2.2] as V3 : [-1.6, 5.6, 2.6] as V3, col: '#9CD8FF', cardCol: '#E8F2FF', i: n === 15 ? 22 : 8 + 52 * k, rim: 1 }, { pos: n >= 17 ? [1.7, 3.0, -2.1] as V3 : [0.6, 3.9, -1.9] as V3, col: n < 17 ? '#FFB060' : open ? '#5CFF9C' : '#FF4A5A', i: n === 17 && gateDrop(t) > 1 ? 4 : (n < 16 ? 12 * k : 16), rim: 2 }, { pos: [3.4, 3.2, 3.4] as V3, col: '#C08CFF', i: 2 + 24 * k, rim: 1 }]; };
const FH = 2.6, FT = 0.34, GZ = [-3, -8, -13, -18, -24, -31];
const FM = new THREE.MeshStandardMaterial({ color: '#2AA0C8', roughness: 0.22, emissive: '#1CB8E8', emissiveIntensity: 0.3 });
const HM = new THREE.MeshStandardMaterial({ color: '#58D8F0', roughness: 0.15, emissive: '#1CC8E8', emissiveIntensity: 0.3, transparent: true, opacity: 0.45, depthWrite: false });
const face = (mood: string) => ct('el' + mood, 128, 128, (g) => { const c = g.createRadialGradient(54, 50, 4, 64, 64, 60); c.addColorStop(0, '#FFFFF0'); c.addColorStop(0.5, '#FFE45C'); c.addColorStop(1, '#FFB020'); g.fillStyle = c; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.fill(); g.strokeStyle = '#160C0E'; g.lineWidth = 7; g.stroke(); g.lineCap = 'round'; g.lineWidth = 8;
  for (const s of [-1, 1]) { g.fillStyle = '#160C0E'; g.beginPath(); g.ellipse(64 + s * 20, 60, 7, 11, 0, 0, 7); g.fill(); g.beginPath(); if (mood === 'mad') { g.moveTo(64 + s * 8, 46); g.lineTo(64 + s * 32, 34); } else { g.moveTo(64 + s * 12, 36); g.lineTo(64 + s * 30, 36); } g.stroke(); }
  g.beginPath(); if (mood === 'mad') g.arc(64, 100, 14, Math.PI * 1.15, Math.PI * 1.85); else g.arc(64, 78, 16, 0.2, Math.PI - 0.2); g.stroke(); });
const ELM = new Map<string, THREE.SpriteMaterial>();
const elm = (m: string) => { let x = ELM.get(m); if (!x) { x = new THREE.SpriteMaterial({ map: face(m), transparent: true, depthWrite: false, toneMapped: false, fog: false, color: new THREE.Color(1.05, 1.05, 1.05) }); ELM.set(m, x); } return x; };
// distance the queue has travelled: it runs up to the gate, waits while the gate says no, and runs while it says yes
const FLOW = 9;
const opened = (t: number, a: number, b: number) => Math.max(0, Math.min(t, b) - a);
const run = (t: number) => FLOW * (opened(t, T.yes, T.no2) + opened(t, T.yes2, 1e9));
const Electrons: React.FC<{ t: number }> = ({ t }) => { const n = shotNo(t); if (n < 16) return null; const gap = 0.52, stop = GZ[0] + 0.85, open = gateOpen(t) || n === 18;
  const arrive = n === 16 ? 5.5 * (1 - prog(t, cutOf(16) - 0.35, T.cross + 0.25) ** 0.7) : 0;
  return <group userData={{ auditSkip: true }}>{Array.from({ length: 64 }, (_, i) => { let z = stop + i * gap - run(t) + arrive; if (z > 0.1 || z < -20) return null; const row = i % 2, y = 1.75 - row * 0.62 + 0.03 * Math.sin(t * 22 + i) * (open ? 0 : 1); return <React.Fragment key={i}><sprite position={[0, y, z]} scale={[0.5, 0.5, 1]} material={elm(open ? 'joy' : 'mad')} renderOrder={7 + (64 - i) * 0.01} /></React.Fragment>; })}</group>; };
export const Fins: React.FC<{ t: number; cam: V3 }> = ({ t }) => {
  const n = shotNo(t), k = on(t), open = gateOpen(t) || n === 18; if (!FM.map) { const lt = ct('lattice', 1024, 256, (g) => { g.fillStyle = '#9AA8C8'; g.fillRect(0, 0, 1024, 256); for (let y = 0; y < 16; y++) for (let x = 0; x < 64; x++) { g.fillStyle = (x + y) % 2 ? '#FFFFFF' : '#C8DCF0'; g.beginPath(); g.arc(x * 16 + 8, y * 16 + 8, 6.5, 0, 7); g.fill(); } }, { repeat: [7, 2] }); FM.map = FM.bumpMap = FM.emissiveMap = lt; FM.bumpScale = 2; FM.needsUpdate = true; }
  FM.emissiveIntensity = 0.02 + 0.28 * k; HM.emissiveIntensity = 0.04 + 0.32 * k;
  const gm = paint('cabinet', '#F0A848', [1, 1], 1.6, { rough: 0.32, metal: 0.3, bump: 0.5 }), hk = flat('#F4EEDC', 0.4), drop = n === 17 ? gateDrop(t) : n === 16 ? 9 : 0;
  const atoms = useMemo(() => { if (n !== 15) return []; const L: { p: V3; s: V3; c: string }[] = [], N = 26, d = FT / N; for (let i = 0; i < N; i++) for (let j = 0; j < 58; j++) L.push({ p: [-FT / 2 + d * (i + 0.5), FH - d * (j + 0.5), 0.004 + (j % 2) * 0.002], s: [d * 0.52, d * 0.52, d * 0.52], c: (i + j) % 2 ? '#6CF0FF' : '#3AB8F0' }); for (let i = 0; i < N; i++) for (let j = 1; j < 50; j++) L.push({ p: [-FT / 2 + d * (i + 0.5), FH, 0.004 - d * j], s: [d * 0.52, d * 0.52, d * 0.52], c: (i + j) % 2 ? '#8CF8FF' : '#4AC8F8' }); return L; }, [n]);
  const sph = useMemo(() => new THREE.SphereGeometry(1, 12, 9), []);
  const Gate = ({ z, dy = 0, hero = false }: { z: number; dy?: number; hero?: boolean }) => <group position={[0, dy, z]}>{[-3, -2, -1, 0, 1, 2].map((i) => <Bx key={i} p={[i * 2.4 + 1.2, 1.62, 0]} s={[2.4 - FT - 0.1, 3.2, 1.0]} m={gm} e={0.04} />)}<Bx p={[0, 3.0, 0]} s={[14.6, 0.5, 1.0]} m={gm} e={0.05} />{[-3, -2, -1, 0, 1, 2, 3].map((i) => <Bx key={i} p={[i * 2.4, 1.35, 0]} s={[FT + 0.1, 2.72, 0.92]} m={hk} e={0.01} />)}<Bx p={[0, 3.3, 0]} s={[14.6, 0.14, 0.7]} m={hero ? glow(open ? '#3CFF8A' : '#FF3A4A', dy > 0.4 ? 0.8 : 4.5) : glow('#FFB050', q1(1.6 * k))} e={0.03} ns /></group>;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={tm('oxide', ct('ox', 512, 512, (g, r) => { g.fillStyle = '#2A3AA0'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? '#3A4CC0' : '#202C80'; g.globalAlpha = 0.5; const s = 3 + r() * 8; g.beginPath(); g.arc(r() * 512, r() * 512, s, 0, 7); g.fill(); } g.globalAlpha = 1; }), { rep: [24, 24], rough: 0.3, bump: 1.2 })} receiveShadow><planeGeometry args={[80, 100]} /></mesh>
      {Array.from({ length: 13 }, (_, i) => i - 6).map((i) => i === 0 && n > 15 ? <mesh key={i} position={[0, FH / 2, -20]} material={HM} renderOrder={4}><boxGeometry args={[FT, FH, 40]} /></mesh> : <mesh key={i} position={[i * 2.4, FH / 2, -20]} material={FM} castShadow receiveShadow><boxGeometry args={[FT, FH, 40]} /></mesh>)}
      {n === 15 && <Boxes list={atoms} m={tm('atom', null, { rough: 0.25 })} geo={sph} ns />}
      {GZ.map((z, i) => (i === 0 ? n === 15 ? null : <Gate key={z} z={z} dy={drop} hero={n >= 16} /> : <Gate key={z} z={z} />))}
      <Electrons t={t} />
      {n === 17 && drop < 0.4 && <group position={[0.75, 3.95, -2.45]} rotation={[0, 0.25, 0]} scale={0.85}><Bx p={[0, 0, 0]} s={[2.1, 1.15, 0.12]} m={flat('#140E28', 0.4)} /><Sign p={[0, 0, 0.065]} w={2.0} h={1.05} tex={txt(open ? 'yesS' : 'noS', 600, 315, '#140E28', [[open ? 'YES' : 'NO', 250, 165, open ? '#5CFF9C' : '#FF5A66']])} k={open ? 'yesS' : 'noS'} emi={1.5} /></group>}
      {n === 18 && t > T.transistor - 0.04 && <group position={[0.35, 4.15, -2.5]} rotation={[0, 0.06, 0]}><Bx p={[0, 0, 0]} s={[3.5, 0.95, 0.12]} m={flat('#140E28', 0.4)} /><Sign p={[0, 0, 0.065]} w={3.4} h={0.86} tex={txt('trS', 1020, 258, '#140E28', [['TRANSISTOR', 150, 135, '#FFE08A']])} k="trS" emi={1.5} />{[-1.4, 1.4].map((x) => <Cy key={x} p={[x, -0.62, 0]} a={0.04} h={0.4} m={flat('#D8DCE4', 0.3, 0.5)} n={10} />)}</group>}
      <group userData={{ auditSkip: true }}><Motes t={t} c={[0.5, 2.6, 0]} r={[3.5, 2.4, 5]} n={110} col="#A8E8FF" o={0.25 + 0.45 * k} s={n === 15 ? 0.008 : 0.025} /></group>
    </group>
  );
};

// ---------- one finished switch, as a block you could pick up
const Switch: React.FC<{ p: V3; s?: number; r?: V3 }> = ({ p, s = 1, r = [0, 0, 0] }) => <group position={p} scale={s} rotation={r}><Bx p={[0, 0.06, 0]} s={[0.9, 0.12, 0.9]} m={flat('#3A4CC0', 0.4)} /><Bx p={[0, 0.4, 0]} s={[0.12, 0.6, 0.88]} m={flat('#3AC0D8', 0.3)} /><Bx p={[0, 0.46, 0]} s={[0.7, 0.72, 0.28]} m={flat('#E0A04A', 0.35, 0.3)} e={0.03} /></group>;
export const benchLights = (_t: number) => [{ pos: [-2.4, 4.6, 2.8] as V3, col: '#FFDCA8', cardCol: '#FFF1D6', i: 48, rim: 1 }, { pos: [3, 3.4, -3] as V3, col: '#FF8AC8', i: 26, rim: 2 }, { pos: [2.6, 3.2, 3.4] as V3, col: '#9CA8FF', i: 16, rim: 0 }];
export const Bench: React.FC<{ t: number }> = ({ t }) => {
  const heap = useMemo(() => Array.from({ length: 240 }, (_, i) => { const a = i * 2.399, r = Math.sqrt(i / 240) * 3.6, h = Math.max(0, 2.6 - r * 0.75) * rnd(i + 4); return { p: [4.2 + Math.cos(a) * r, 0.12 + h, -7 + Math.sin(a) * r * 0.8] as V3, s: [0.42, 0.34, 0.42] as V3, c: ['#3AC0D8', '#E0A04A', '#4A5CD0'][i % 3], r: rnd(i) * 3 }; }), []);
  const u = sprog(t, T.hand - 0.6, T.hand - 0.25);
  return <group><DieGround />
    <Boxes list={heap} m={tm('heap', null, { rough: 0.35 })} />
    {[-1.2, -0.78].map((x) => <React.Fragment key={x}><Pool p={[x, 0, 0.35]} w={0.8} d={0.7} /><Switch p={[x, 0, 0.35]} s={0.38} /></React.Fragment>)}
    <Switch p={[-0.36, lerp(0.3, 0, u), 0.0]} s={0.38} /><Pool p={[-0.36, 0, 0.35]} w={0.8} d={0.7} />
    {/* tweezers in the hand */}
    <group position={[-0.34, lerp(0.58, 0.28, u), 0.02]} rotation={[0, 0, -0.5]}>{[-1, 1].map((s) => <Bx key={s} p={[s * 0.045, 0.28, 0]} s={[0.03, 0.62, 0.05]} r={[0, 0, -s * 0.1]} m={flat('#D8DCE4', 0.25, 0.5)} e={0.008} />)}</group>
    <group position={[0.1, 0.75, -2.6]} scale={1.15}>{[-0.7, 0.7].map((x) => <Cy key={x} p={[x, 0.3, 0]} a={0.04} h={1.9} m={flat('#D8DCE4', 0.3, 0.5)} />)}<Bx p={[0, 1.75, 0]} s={[2.1, 1.3, 0.07]} m={flat('#2A2450', 0.5)} /><Sign p={[0, 1.75, 0.037]} w={2.02} h={1.22} tex={txt('left' + (u > 0.9), 828, 500, '#F6F2E4', [['PLACED BY HAND', 82, 80, '#2A3A78'], [u > 0.9 ? '3' : '2', 130, 200, '#2FA060'], ['TO GO', 70, 320, '#2A3A78'], [u > 0.9 ? '18,999,999,997' : '18,999,999,998', 104, 420, '#C8322A']])} k={'left' + (u > 0.9)} /></group>
    <group userData={{ auditSkip: true }}><Motes t={t} c={[0, 2, 0]} r={[3, 2, 4]} n={70} col="#E8DCFF" o={0.5} s={0.02} /></group></group>;
};

// ---------- the light machine
const F: V3 = [0, 4.1, -1.6], M1: V3 = [1.75, 5.6, 1.2], M2: V3 = [-1.6, 4.9, 2.4], WY = 0.8, WZ = 2.8;
const PER = 0.42, VX = 2.6;                                                // one drop every 0.42 s: slowed about 20,000 times
const dropX = (t: number, k: number) => (t - k * PER) * VX;
const flashAt = (t: number) => { const a = ((t % PER) + PER) % PER; return Math.exp(-a * 11); };
const aim = (t: number): V3 => { const i = Math.floor((t - T.flash) * 24), c = ((i * 5) % 9) - 4, r = Math.floor(i / 2) % 9 - 4; return shotNo(t) === 22 ? [c * 0.3, WY, WZ + r * 0.3] : [0.2, WY, WZ]; };
export const euvLights = (t: number) => { const f = flashAt(t); return [{ pos: [F[0], F[1] + 0.1, F[2] + 0.9] as V3, col: '#B88CFF', cardCol: '#E8DCFF', i: 22 + 46 * f, rim: 2 }, { pos: [-1.4, 5.6, 6.2] as V3, col: '#FFDCB0', cardCol: '#FFF1D6', i: 38, rim: 0 }, { pos: [0.3, 2.0, WZ + 0.6] as V3, col: '#9C7CFF', i: shotNo(t) === 22 ? 9 : 4, rim: 1 }]; };
const Ray: React.FC<{ a: V3; b: V3; w: number; c: string; e: number }> = ({ a, b, w, c, e }) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), m = A.add(B).multiplyScalar(0.5); return <group position={m} quaternion={q} userData={{ auditSkip: true }}><mesh material={glow(c, q1(e))}><cylinderGeometry args={[w * 0.35, w * 0.35, d.length(), 10]} /></mesh><mesh renderOrder={5}><cylinderGeometry args={[w * 1.5, w * 1.5, d.length(), 14, 1, true]} /><meshBasicMaterial color={c} transparent opacity={0.22} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} /></mesh></group>; };
const look = (p: V3, d: V3) => { const m = new THREE.Matrix4().lookAt(new THREE.Vector3(...d), new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0)); const e = new THREE.Euler().setFromRotationMatrix(m); void p; return [e.x, e.y, e.z] as V3; };
const unit = (a: V3, b: V3): V3 => { const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); return [(b[0] - a[0]) / d, (b[1] - a[1]) / d, (b[2] - a[2]) / d]; };
const Mirror: React.FC<{ p: V3; from: V3; to: V3; s: number }> = ({ p, from, to, s }) => { const a = unit(p, from), b = unit(p, to), n: V3 = [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; return <group position={p} rotation={look(p, n)}><Cy p={[0, 0, -0.16]} a={s} h={0.22} r={[Math.PI / 2, 0, 0]} m={flat('#8A90B0', 0.35, 0.5)} n={40} /><Cy p={[0, 0, -0.04]} a={s * 0.9} h={0.04} r={[Math.PI / 2, 0, 0]} m={flat('#D8CCFF', 0.06, 0.95)} n={40} /><Bx p={[0, s * 0.9, -0.4]} s={[0.2, 0.3, 0.6]} m={flat('#5A5E80', 0.5, 0.4)} /></group>; };
export const Euv: React.FC<{ t: number }> = ({ t }) => {
  const n = shotNo(t), f = flashAt(t), A = aim(t), lit = n === 22 ? Math.floor(clamp((t - T.flash) / (cutOf(23) - T.flash - 0.1)) * 69) : n === 20 ? Math.floor(prog(t, cutOf(20), cutOf(21)) * 14) : 69;
  const dies = useMemo(() => { const L: V3[] = []; for (let r = -4; r <= 4; r++) for (let c = -4; c <= 4; c++) if (Math.hypot(r, c) < 4.9) L.push([c * 0.3, WY + 0.012, WZ + r * 0.3]); return L; }, []);
  const wall = paint('cabinet', '#5A5CB0', [2, 2], 1.5, { rough: 0.45 }), st = paint('concrete', '#B8BCE0', [1, 1], 1.5, { rough: 0.35, metal: 0.35 }), pipe = flat('#E88A4A', 0.3, 0.6);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={tm('oxide', ct('fabF', 512, 512, (g) => { g.fillStyle = '#6A6CB8'; g.fillRect(0, 0, 512, 512); g.strokeStyle = '#3A3A80'; g.lineWidth = 8; g.strokeRect(0, 0, 512, 512); g.fillStyle = '#4A4C98'; for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) { g.beginPath(); g.arc(32 + x * 64, 32 + y * 64, 13, 0, 7); g.fill(); } }), { rep: [12, 12], rough: 0.28 })} receiveShadow><planeGeometry args={[30, 30]} /></mesh>
      {/* chamber wall: panels, ribs, bolts, pipes, portholes, warnings */}
      {Array.from({ length: 7 }, (_, i) => <group key={i} position={[(i - 3) * 2.2, 0, -4]}><Bx p={[0, 4.5, 0]} s={[2.1, 9, 0.3]} m={wall} e={0.06} /><Bx p={[1.1, 4.5, 0.2]} s={[0.22, 9, 0.34]} m={st} />{Array.from({ length: 9 }, (_, k) => <Cy key={k} p={[1.1, 0.5 + k, 0.4]} a={0.05} h={0.06} r={[Math.PI / 2, 0, 0]} m={flat('#3A3C70', 0.4)} n={8} />)}</group>)}
      {[6.9, 7.4].map((y, i) => <Cy key={y} p={[0, y, -3.5 + i * 0.15]} a={0.13} h={17} r={[0, 0, Math.PI / 2]} m={i ? pipe : st} />)}{[-3.4, 3.1].map((x) => <Cy key={x} p={[x, 3.4, -3.5]} a={0.16} h={7} m={pipe} />)}
      <group position={[-2.15, 2.5, -3.6]}><Bx p={[0, 0, 0]} s={[1.5, 1.05, 0.06]} m={flat('#1A1420', 0.5)} /><Sign p={[0, 0, 0.034]} w={1.42} h={0.97} tex={txt('blink', 600, 410, '#F2B632', [['DO NOT', 110, 100, '#1A1420'], ['BLINK', 150, 220, '#1A1420'], ['50,000 flashes a second', 46, 340, '#1A1420']])} k="blink" /></group>
      {/* collector bowl behind the flash */}
      <mesh position={[F[0], F[1], F[2] - 0.15]} rotation={[-Math.PI / 2, 0, 0]} material={flat('#E0A8D0', 0.42, 0.6, { side: THREE.DoubleSide })}><sphereGeometry args={[1.35, 48, 20, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.3]} /></mesh>{<mesh position={[F[0], F[1], F[2] + 0.33]}><torusGeometry args={[1.26, 0.09, 12, 48]} /><primitive object={st} attach="material" /></mesh>}
      {/* tin nozzle, catcher, drops */}
      <group position={[-1.75, F[1], F[2] + 0.35]}><Cy p={[-0.35, 0, 0]} a={0.24} h={0.7} r={[0, 0, Math.PI / 2]} m={st} /><Cy p={[0.1, 0, 0]} a={0.07} b={0.2} h={0.35} r={[0, 0, Math.PI / 2]} m={pipe} /><Sign p={[-0.36, 0, 0.25]} w={0.5} h={0.22} tex={txt('tinS', 260, 110, '#F4F2EC', [['TIN', 84, 58, '#1A1420']])} k="tinS" /></group><Cy p={[1.75, F[1], F[2] + 0.35]} a={0.22} b={0.1} h={0.4} r={[0, 0, Math.PI / 2]} m={st} />
      {Array.from({ length: 6 }, (_, j) => { const k = Math.floor(t / PER) + 1 - j, x = dropX(t, k); if (x < -1.5 || x > 0) return null; return <Sp key={k} p={[x, F[1], F[2] + 0.35]} a={0.1} m={glow('#FF9A3C', 2.2)} />; })}
      {/* laser, flash */}
      {f > 0.2 && <Ray a={[2.6, 3.2, 3.2]} b={[F[0], F[1], F[2] + 0.35]} w={0.05} c="#FF3A3A" e={5} />}<group position={[2.75, 3.12, 3.4]} rotation={look(F, unit([2.6, 3.2, 3.2], F))}>{n !== 21 && <Cy p={[0, 0, 0]} a={0.16} h={0.9} r={[Math.PI / 2, 0, 0]} m={flat('#C8372E', 0.35)} />}</group>
      <mesh position={[F[0], F[1], F[2] + 0.35]} scale={0.07 + 0.2 * f} material={glow('#C89CFF', q1(2 + 12 * f))} userData={{ auditSkip: true }}><icosahedronGeometry args={[1, 2]} /></mesh><Halo p={[F[0], F[1], F[2] + 0.5]} s={1.2 + 2.2 * f} c="#A87CFF" o={0.2 + 0.6 * f} />
      {Array.from({ length: 16 }, (_, i) => { const a = i * 2.4, d = (1 - f) * (0.5 + rnd(i) * 0.6); return f > 0.12 && <Sp key={i} p={[F[0] + Math.cos(a) * d, F[1] + Math.sin(a) * d, F[2] + 0.35 + rnd(i + 3) * 0.3]} a={0.02 * f + 0.004} m={glow('#FFB870', 5)} ns />; })}
      {/* mirrors and the beam */}
      {n !== 21 && <><Mirror p={M1} from={F} to={M2} s={0.7} /><Mirror p={M2} from={M1} to={[0.2, WY, WZ]} s={0.62} /><Ray a={[F[0], F[1], F[2] + 0.4]} b={M1} w={0.09} c="#9C6CFF" e={2 + 3 * f} /><Ray a={M1} b={M2} w={0.08} c="#9C6CFF" e={2 + 3 * f} /><Ray a={M2} b={A} w={0.07} c="#B48CFF" e={2 + 3 * f} /><Halo p={[A[0], A[1] + 0.1, A[2]]} s={1.0} c="#B48CFF" o={0.55} /></>}
      {/* wafer on its stage */}
      <Pool p={[0, 0, WZ]} w={5.4} d={5.4} /><Bx p={[0, 0.3, WZ]} s={[3.8, 0.6, 3.8]} m={st} e={0.08} /><Bx p={[0, 0.66, WZ]} s={[3.4, 0.14, 3.4]} m={flat('#3A3C70', 0.4)} e={0.04} /><Cy p={[0, 0.765, WZ]} a={1.6} h={0.07} m={flat('#8A7CC8', 0.1, 0.8)} n={72} />
      {dies.map((p, i) => <mesh key={i} position={p} rotation={[-Math.PI / 2, 0, 0]} material={i < lit ? tm('dieOn', ct('dieOn', 128, 128, (g, r) => { g.fillStyle = '#1C4A9A'; g.fillRect(0, 0, 128, 128); const C = ['#5CF0FF', '#FFC860', '#FF7CC8', '#7CFFB0']; for (let k = 0; k < 26; k++) { g.fillStyle = C[k % 4]; g.fillRect(Math.floor(r() * 8) * 16 + 2, Math.floor(r() * 8) * 16 + 2, 12 + Math.floor(r() * 2) * 16, 12); } }), { color: '#000000', emissive: '#ffffff', emi: 0.95, emiMap: true, noBump: true }) : flat('#4A3E8A', 0.3, 0.3)}><planeGeometry args={[0.27, 0.27]} /></mesh>)}
      <group userData={{ auditSkip: true }}><Motes t={t} c={[0, 3.4, 1.5]} r={[3, 2.4, 3.5]} n={90} col="#D8C8FF" o={0.5} s={0.02} /></group>
    </group>
  );
};

// ---------- whole cities at once
export const cityLights = (t: number) => { const n = shotNo(t), f = n === 23 ? Math.exp(-Math.abs(t - T.cities) * 5) : 0; return [{ pos: [-2.4, 6.5, 5.5] as V3, col: '#E8D0FF', cardCol: '#F6ECFF', i: 60 + 120 * f, rim: 1 }, { pos: [2.5, 3.4, -3.5] as V3, col: '#FF9CC8', i: 40, rim: 2 }, { pos: n === 26 ? [0, 22, -14] as V3 : [-5, 7, -12] as V3, col: '#8C9CFF', i: n === 26 ? 900 : 160, rim: 0 }]; };
const NC = 3600;
const cityM = (() => { let m: THREE.InstancedMesh | null = null; return () => { if (!m) { m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), tm('cityB', ct('cityW', 128, 256, (g, r) => { g.fillStyle = '#3A3A78'; g.fillRect(0, 0, 128, 256); for (let y = 0; y < 16; y++) for (let x = 0; x < 6; x++) if (r() < 0.62) { g.fillStyle = ['#FFD890', '#9CF0FF', '#FFB0D8'][Math.floor(r() * 3)]; g.fillRect(x * 21 + 5, y * 16 + 4, 12, 8); } }), { rough: 0.4, emissive: '#ffffff', emi: 0.55, emiMap: true, noBump: true }), NC); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; } return m; }; })();
const COLS = ['#B8A0FF', '#8CD8FF', '#FFB8E0', '#FFD8A0', '#A0B8FF'].map((c) => new THREE.Color(c));
export const City: React.FC<{ t: number }> = ({ t }) => {
  const n = shotNo(t), m = cityM(), o = new THREE.Object3D(), front = n === 23 ? T.cities - 0.1 : -10;
  for (let i = 0; i < NC; i++) { const gx = (i % 60) - 30, gz = Math.floor(i / 60), x = gx * 1.25 + (gx >= 0 ? 0.62 + 0.9 : 0.62 - 0.9) + Math.floor(gx / 5) * 0.7, z = (n === 26 ? 34 : 2.2) - gz * 1.25 - Math.floor(gz / 4) * 0.8;
    const d = Math.hypot(x, z - 0.6), h = (0.35 + rnd(i) * 1.1 + (rnd(i + 7) > 0.88 ? 1.8 : 0)) * (d < 5 ? 0.6 : 1), u = clamp((t - front - d * 0.014 - rnd(i + 2) * 0.12) / 0.16), e = Math.max(0.001, 1 - (1 - u) ** 3);
    const near = Math.abs(x) < (n === 26 ? 2.1 : 1.35) && z > -2.2; o.position.set(x, near ? -5 : (h * e) / 2, z); o.scale.set(0.95, h * e, 0.95); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, COLS[i % 5]); }
  m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  const w = n === 23 ? (t - front) * 70 : 0;
  return <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -20]} material={tm('cityG', ct('cityG', 512, 512, (g) => { g.fillStyle = '#3A2E80'; g.fillRect(0, 0, 512, 512); g.strokeStyle = '#7CE0FF'; g.lineWidth = 3; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * 64 + 32, 0); g.lineTo(i * 64 + 32, 512); g.stroke(); } g.strokeStyle = '#FFB868'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0, i * 128 + 64); g.lineTo(512, i * 128 + 64); g.stroke(); } }), { rep: [24, 24], rough: 0.35, noBump: true })} receiveShadow><planeGeometry args={[220, 220]} /></mesh>
    <primitive object={m} />
    {n === 23 && w > 0 && w < 60 && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0.6]} userData={{ auditSkip: true }}><ringGeometry args={[Math.max(0.01, w - 1.2), w, 90]} /><meshBasicMaterial color="#C8A0FF" transparent opacity={0.8} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>}
    {n === 26 && <group userData={{ auditSkip: true }}>{Array.from({ length: 120 }, (_, i) => { const v = i % 2, lane = (Math.floor(rnd(i) * 12) - 6) * 6.95, s = ((rnd(i + 4) * 70 + t * (14 + rnd(i) * 12)) % 70); return <mesh key={i} position={v ? [lane - 0.35, 0.12, 3 - s] : [-40 + s * 1.15, 0.12, -0.9 - Math.floor(rnd(i + 2) * 10) * 5.8]} material={glow(['#7CF0FF', '#FFC860', '#FF7CC8'][i % 3], 5)}><boxGeometry args={v ? [0.12, 0.08, 1.1] : [1.1, 0.08, 0.12]} /></mesh>; })}</group>}
    <group userData={{ auditSkip: true }}><Motes t={t} c={[0, 2.6, 2]} r={[4, 2.4, 5]} n={80} col="#E8DCFF" o={0.5} s={0.025} /></group></group>;
};

// ---------- flat switches stood on edge
export const edgeLights = (_t: number) => [{ pos: [-3.2, 6.2, 4.5] as V3, col: '#FFDCA8', cardCol: '#FFF1D6', i: 80, rim: 1 }, { pos: [3.4, 3.6, -5] as V3, col: '#6CD8FF', i: 46, rim: 2 }, { pos: [3, 4.6, 5] as V3, col: '#C0A0FF', i: 34, rim: 0 }];
export const Edge: React.FC<{ t: number }> = ({ t }) => {
  const u = t < T.stood - 0.1 ? 0 : 1, W = 2.0, H = 0.26;
  const row = (z: number, r: number) => <group key={r}>{Array.from({ length: 23 }, (_, j) => { const i = j - 11, old = i % 3 === 0, k = i / 3, d = r * 0.05 + Math.abs(k) * 0.03, a = u ? Math.min(1, clamp((t - T.stood - d) / 0.2) ** 2) : 0, c = sprog(t, T.stood + 0.3 + d, T.stood + 0.72 + d);
    if (!old) { const s = sprog(t, T.stood + 0.45 + d + Math.abs(i) * 0.02, T.stood + 0.8 + d + Math.abs(i) * 0.02); if (s <= 0) return null; return <group key={j} position={[i * 0.78, lerp(6, 0, s), z]}><Slab a={1} W={W} H={H} col="#FF9CC0" /></group>; }
    return <group key={j} position={[lerp(k * 2.34, i * 0.78, c), 0, z]}><Slab a={a} W={W} H={H} col="#48D0E8" /></group>; })}</group>;
  return <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} material={tm('oxide', ct('ox2', 512, 512, (g, r) => { g.fillStyle = '#4A44B0'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 1800; i++) { g.fillStyle = r() < 0.5 ? '#5C58C8' : '#38348C'; g.globalAlpha = 0.5; g.beginPath(); g.arc(r() * 512, r() * 512, 3 + r() * 8, 0, 7); g.fill(); } g.globalAlpha = 1; g.strokeStyle = '#8C88F0'; g.lineWidth = 4; g.strokeRect(0, 0, 512, 512); }), { rep: [24, 24], rough: 0.3 })} receiveShadow><planeGeometry args={[60, 60]} /></mesh>
    {[-0.6, -4.2, -7.8, -11.4].map(row)}
    {(() => { const full = u && t > T.stood + 0.8; return <group position={[-0.68, 0, 2.7]} rotation={[0, 0.12, 0]} scale={0.8}><Cy p={[0, 0.3, 0]} a={0.03} h={0.6} m={flat('#D8DCE4', 0.3, 0.5)} /><Bx p={[0, 0.78, 0]} s={[0.98, 0.52, 0.05]} m={flat('#2A2450', 0.5)} /><Sign p={[0, 0.78, 0.028]} w={0.93} h={0.47} tex={txt('lot' + full, 560, 283, '#F2B632', full ? [['ROOM FOR', 88, 90, '#1A1420'], ['MORE', 130, 200, '#1A1420']] : [['LOT', 110, 90, '#1A1420'], ['FULL', 140, 205, '#C8322A']])} k={'lot' + full} /></group>; })()}
    <group userData={{ auditSkip: true }}><Motes t={t} c={[0, 2.4, 0]} r={[3.5, 2.2, 4.5]} n={80} col="#E8DCFF" o={0.5} s={0.022} /></group></group>;
};
// a flat switch lying down (a = 0) or standing on its long edge (a = 1); it turns about the edge on the floor
const Slab: React.FC<{ a: number; W: number; H: number; col: string }> = ({ a, W, H, col }) => { const th = a * Math.PI / 2; return <group position={[lerp(-W / 2, H / 2, a), 0, 0]} rotation={[0, 0, th]}><Bx p={[W / 2, H / 2, 0]} s={[W, H, 2.7]} m={paint('cabinet', col, [1, 1], 1.6, { rough: 0.28, bump: 0.5 })} e={0.03} /><Bx p={[W / 2, H / 2, 0]} s={[W + 0.1, H + 0.1, 0.6]} m={paint('cabinet', '#F0A848', [1, 1], 1.6, { rough: 0.3, metal: 0.3, bump: 0.5 })} e={0.04} /></group>; };
export const _f = [FH];
