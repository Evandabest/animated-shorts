// The engine sets. CYL: one cylinder cut in half, blown up so a person can stand inside (bore 2.3 units), with head, valves, cams, spark plug,
// piston, rod and crankshaft. FOUR: an inline four with its flywheel. References (Wikipedia): "4StrokeEngine_Ortho_3D_Small" (cutaway cylinder
// with two cams and two valves), "Cshaft" (inline four crank, firing order, flywheel at one end), "Bujía Bosch" spark plug. All a function of t.
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { V3, T, shotNo, cutOf, theta, crownY, pinY, CR, ROOF, LEDGE_Y, phase4, valveLift, fourTheta, DELAY, FOUR, clamp, lerp, rnd, prog, sprog, BANGS } from './cues';
import { Bx, Cy, Sp, Tube, Pool, Sign, txt, tm, flat, glow, pm } from './kit';
import { gunTex, brassTex } from './tex3';
import { glowTex } from './props';
import type { Fx } from './world';

const PI = Math.PI;
export const steel = (c = '#8C929E') => tm('en_st' + c, gunTex('en' + c, c), { rough: 0.42, metal: 0.55, bump: 1.5 });
const dark = () => flat('#23222E', 0.5, 0.4);
const brass = () => tm('en_brass', brassTex(), { rough: 0.25, metal: 0.8 });
export const Halo: React.FC<{ p: V3; s: number; col: string; o?: number }> = ({ p, s, col, o = 0.6 }) => {
  const m = useMemo(() => new THREE.SpriteMaterial({ map: glowTex(), color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), [col]);
  m.opacity = o;
  return <sprite position={p} scale={[s, s, 1]} material={m} userData={{ auditSkip: true }} />;
};
// a flat outline pushed back from the cut plane
const Ex: React.FC<{ k: string; pts: [number, number][]; holes?: [number, number][][]; z0: number; z1: number; m: THREE.Material; p?: V3; r?: V3 }> = ({ k, pts, holes = [], z0, z1, m, p = [0, 0, 0], r = [0, 0, 0] }) => {
  const g = useMemo(() => {
    const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    s.holes = holes.map((h) => new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
    const q = new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1 });
    q.translate(0, 0, z0); return q;
  }, [k]);
  return <mesh geometry={g} material={m} position={p} rotation={r} castShadow receiveShadow />;
};
const spring = (n: number, r: number, a: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: n * 20 + 1 }, (_, i) => { const u = i / (n * 20), an = u * PI * 2 * n; return new THREE.Vector3(Math.cos(an) * r, u, Math.sin(an) * r); })), n * 40, a, 8);
let SPG: THREE.BufferGeometry | null = null;
const signTex = (key: string, w: number, h: number, bg: string, ink: string, lines: [string, number, number][]) => txt('en_' + key, w, h, bg, lines.map(([s, z, y]) => [s, z, y, ink]), (g) => { g.strokeStyle = ink; g.lineWidth = 12; g.strokeRect(10, 10, w - 20, h - 20); });
export const Plate: React.FC<{ p: V3; w: number; h: number; k: string; bg?: string; ink?: string; lines: [string, number, number][]; px?: [number, number]; emi?: number }> = ({ p, w, h, k, bg = '#F4EAD0', ink = '#2A2438', lines, px, emi = 0.45 }) =>
  <group position={p}><Bx p={[0, 0, -0.035]} s={[w + 0.08, h + 0.08, 0.06]} m={dark()} /><Sign p={[0, 0, 0]} w={w} h={h} tex={signTex(k, px?.[0] ?? Math.round(w * 300), px?.[1] ?? Math.round(h * 300), bg, ink, lines)} k={k} emi={emi} /></group>;

// ---------- the particles inside the cylinder ----------
const PG = new THREE.SphereGeometry(1, 10, 8);
const Dot: React.FC<{ p: V3; r: number; m: THREE.Material }> = ({ p, r, m }) => <mesh geometry={PG} material={m} position={p} scale={r} userData={{ auditSkip: true }} />;
const IN_PATH = new THREE.CatmullRomCurve3([[-2.9, 5.95, -0.25], [-1.7, 5.85, -0.25], [-0.95, 5.55, -0.25], [-0.68, 5.0, -0.25]].map((q) => new THREE.Vector3(...(q as V3))));
const EX_PATH = new THREE.CatmullRomCurve3([[0.68, 5.0, -0.25], [0.95, 5.55, -0.25], [1.7, 5.85, -0.25], [3.1, 5.95, -0.25]].map((q) => new THREE.Vector3(...(q as V3))));
const spot = (i: number, top: number, bot: number): V3 => [(rnd(i) - 0.5) * 2.05, bot + 0.06 + rnd(i + 300) * Math.max(0.02, top - bot - 0.12), -0.6 + rnd(i + 600) * 0.75];
const Gas: React.FC<{ t: number; th: number }> = ({ t, th }) => {
  const n = shotNo(t), p = phase4(th), y = crownY(th);
  const air = flat('#7FD4FF', 0.3, 0, { emissive: '#40B8FF', emi: 0.9 }), fuel = flat('#FFC93A', 0.25, 0, { emissive: '#FFA820', emi: 1.1 });
  const hot = glow('#FF8A2A', 2.2), smoke = flat('#8E8898', 0.9), soot = flat('#5C566A', 0.9);
  const N = 110, out: React.ReactNode[] = [];
  if (n <= 4 || n === 9) return null;
  if (n === 7 || n === 8 && t < T.bang) { for (let i = 0; i < N; i++) out.push(<Dot key={i} p={spot(i, ROOF, y)} r={i % 4 ? 0.022 : 0.03} m={i % 4 ? flat('#4A8AC0', 0.4) : flat('#B8862A', 0.4)} />); return <group>{out}</group>; }
  if (p <= PI + 0.001 && n !== 9 && n !== 13 && n !== 14 || (n === 5)) {                 // suck: they pour in down the left port
    const u = n === 5 ? th / PI : p / PI;
    for (let i = 0; i < N; i++) {
      const start = (i / N) * 0.72, v = (u - start) / 0.28; if (v <= 0) continue;
      const q: V3 = v < 0.6 ? (() => { const a = IN_PATH.getPoint(v / 0.6); return [a.x, a.y + (rnd(i) - 0.5) * 0.18, a.z + (rnd(i + 7) - 0.5) * 0.3] as V3; })() : (() => { const a = spot(i, ROOF, y), w = clamp((v - 0.6) / 0.4); return [lerp(-0.68, a[0], w), lerp(4.95, a[1], w), lerp(-0.25, a[2], w)] as V3; })();
      out.push(<Dot key={i} p={q} r={i % 4 ? 0.045 : 0.065} m={i % 4 ? air : fuel} />);
    }
  } else if (p < 2 * PI + 0.001 && p > PI) {                                             // squeeze: the same crowd, packed tight and heating up
    const u = (p - PI) / PI;
    for (let i = 0; i < N; i++) out.push(<Dot key={i} p={spot(i, ROOF, y)} r={(i % 4 ? 0.045 : 0.065) * (1 - 0.2 * u)} m={rnd(i + 900) < u - 0.62 ? hot : i % 4 ? air : fuel} />);
  } else if (p > 2 * PI && p <= 3 * PI + 0.001) {                                        // after the bang: flame turns to smoke
    const u = (p - 2 * PI) / PI;
    for (let i = 0; i < N; i++) out.push(<Dot key={i} p={spot(i, ROOF, y)} r={0.04 + 0.05 * rnd(i + 2)} m={rnd(i + 11) > u * 1.15 ? hot : i % 3 ? smoke : soot} />);
  } else if (p > 3 * PI) {                                                               // blow: shoved out through the right port
    const u = (p - 3 * PI) / PI;
    for (let i = 0; i < N; i++) {
      const start = (i / N) * 0.75, v = (u - start) / 0.25;
      let q: V3 = spot(i, ROOF, y);
      if (v > 0) { const w = clamp(v / 0.35), a = spot(i, ROOF, y); if (v < 0.35) q = [lerp(a[0], 0.68, w), lerp(a[1], 4.95, w), lerp(a[2], -0.25, w)]; else { const c = EX_PATH.getPoint(clamp((v - 0.35) / 1.4)); q = [c.x, c.y + (rnd(i) - 0.5) * 0.22, c.z + (rnd(i + 7) - 0.5) * 0.3]; } }
      out.push(<Dot key={i} p={q} r={0.05 + 0.045 * clamp(v)} m={i % 3 ? smoke : soot} />);
    }
  }
  return <group>{out}</group>;
};
// how bright the fire is: 1 on the bang, fading down the stroke
export const fireAt = (t: number) => {
  const n = shotNo(t), th = theta(t), p = phase4(th);
  if (n === 8) return t < T.bang ? 0 : Math.max(0.12, 1 - (t - T.bang) / 1.4);
  if (n >= 11 && p > 2 * PI && p < 3 * PI) return clamp(1 - (p - 2 * PI) / (0.85 * PI)) * (n >= 13 ? 0.6 : 0.9);
  return 0;
};
const Flame: React.FC<{ t: number; y: number }> = ({ t, y }) => {
  const f = fireAt(t); if (f <= 0.01) return null;
  const grow = shotNo(t) === 8 ? clamp((t - T.bang) * 9) : 1, mid = (ROOF + y) / 2, h = ROOF - y;
  return (
    <group>
      {Array.from({ length: 16 }, (_, i) => { const w = Math.sin(t * 17 + i * 2.1); return <mesh key={i} geometry={PG} material={glow(i % 3 === 0 ? '#FFE9A0' : i % 3 === 1 ? '#FF9A20' : '#FF4A18', 0.8 + 3.2 * f)} position={[(rnd(i + 40) - 0.5) * 1.7 * grow, ROOF - 0.14 - rnd(i + 90) * Math.max(0.05, h - 0.3) * grow, -0.5 - rnd(i + 3) * 0.3]} scale={[(0.12 + 0.2 * rnd(i)) * f * grow, (0.1 + 0.16 * rnd(i + 5)) * f * grow * (1 + 0.25 * w), 0.14]} userData={{ auditSkip: true }} />; })}
      <Halo p={[0, mid, 0.3]} s={(2.4 + h) * grow} col="#FF8A20" o={0.85 * f} />
      <Halo p={[0, ROOF - 0.1, 0.4]} s={1.6 * grow} col="#FFF0B0" o={f} />
    </group>
  );
};

// ---------- spark plug ----------
export const Plug: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => {
  const ceram = flat('#F4F0E6', 0.22, 0.05), nut = steel('#C6CAD4');
  return (
    <group position={p} scale={s}>
      <Cy p={[0, 0.02, 0]} a={0.022} h={0.1} m={brass()} n={8} />
      <Bx p={[0.07, -0.06, 0]} s={[0.025, 0.13, 0.04]} m={nut} e={0.005} /><Bx p={[0.035, -0.115, 0]} s={[0.09, 0.022, 0.04]} m={nut} e={0.005} />
      <Cy p={[0, 0.23, 0]} a={0.12} h={0.32} m={nut} />{Array.from({ length: 8 }, (_, i) => <mesh key={i} position={[0, 0.1 + i * 0.038, 0]} rotation={[PI / 2, 0, 0]} material={dark()}><torusGeometry args={[0.121, 0.008, 6, 24]} /></mesh>)}
      <Cy p={[0, 0.44, 0]} a={0.19} h={0.05} m={nut} /><Cy p={[0, 0.54, 0]} a={0.17} h={0.15} m={nut} n={6} />
      <Cy p={[0, 0.86, 0]} a={0.095} h={0.5} m={ceram} />{[0.93, 1.0, 1.07].map((y) => <mesh key={y} position={[0, y, 0]} rotation={[PI / 2, 0, 0]} material={ceram}><torusGeometry args={[0.096, 0.02, 8, 24]} /></mesh>)}
      <Sign p={[0, 0.74, 0.0965]} w={0.13} h={0.07} tex={txt('en_hv', 256, 128, '#F4F0E6', [['SPARK', 62, 66, '#C8302A']])} k="en_hv" />
      <Cy p={[0, 1.19, 0]} a={0.055} h={0.14} m={nut} n={12} />
      <Tube pts={[[0, 1.24, 0], [0, 1.6, -0.1], [-0.3, 1.85, -0.5], [-1.2, 1.9, -1.1]]} a={0.06} m={flat('#B8302C', 0.45)} />
    </group>
  );
};
const Zap: React.FC<{ t: number }> = ({ t }) => {
  if (shotNo(t) !== 7 || t < T.spark - 0.08) return null;
  const k = Math.floor(t * 24);
  return (
    <group position={[0, ROOF - 0.13, 0.06]}>
      {[0, 1, 2, 3, 4].map((b) => { const a = (b / 5) * PI * 2 + rnd(k + b) * 1.2, L = 0.3 + rnd(k * 3 + b) * 0.35; return <Tube key={b + ':' + k} pts={[[0, 0, 0], [Math.cos(a) * L * 0.35 + (rnd(k + b * 7) - 0.5) * 0.12, Math.sin(a) * L * 0.2 - 0.05, 0.02], [Math.cos(a) * L * 0.65, Math.sin(a) * L * 0.4 - 0.1 + (rnd(k + b * 11) - 0.5) * 0.12, 0.03], [Math.cos(a) * L, Math.sin(a) * L * 0.5 - 0.12, 0.02]]} a={0.02} m={glow('#E8F8FF', 9)} n={12} ns />; })}
      <Halo p={[0, -0.02, -0.1]} s={1.0 + 0.3 * rnd(k)} col="#3090FF" o={0.7} />
      <Halo p={[0, -0.02, 0.15]} s={0.4} col="#FFFFFF" o={1} />
    </group>
  );
};

// ---------- the cylinder ----------
const HEAD_OUT: [number, number][] = [[-2.3, ROOF], [-1.15, ROOF], [1.15, ROOF], [2.3, ROOF], [2.3, 6.45], [-2.3, 6.45]];
const PORT = (s: 1 | -1): [number, number][] => ([[2.22, 5.68], [2.22, 6.22], [1.5, 6.2], [0.82, 5.8], [0.4, 5.02], [0.98, 5.02], [1.14, 5.42], [1.55, 5.68]] as [number, number][]).map(([x, y]) => [s * x, y]);
const Valve: React.FC<{ s: 1 | -1; lift: number; cam: number }> = ({ s, lift, cam }) => {
  SPG ??= spring(6, 0.15, 0.028);
  const col = s < 0 ? '#4E8AD0' : '#B0564A';
  return (
    <group position={[s * 0.68, ROOF, 0]}>
      <group position={[0, -0.3 * lift + 0.04, 0]}>
        <Cy p={[0, 0, 0]} a={0.3} b={0.3} h={0.07} m={steel('#C8CCD8')} /><Cy p={[0, 0.09, 0]} a={0.07} b={0.27} h={0.12} m={steel('#C8CCD8')} />
        <Cy p={[0, 0.82, 0]} a={0.055} h={1.4} m={steel('#D4D8E2')} />
        <Cy p={[0, 1.47, 0]} a={0.2} h={0.1} m={steel(col)} />
      </group>
      <mesh geometry={SPG} material={steel('#E0A030')} position={[0, 1.04, 0]} scale={[1, 0.44 - 0.3 * lift, 1]} castShadow />
      <Cy p={[0, 1.0, 0]} a={0.19} h={0.06} m={dark()} />
      {/* the cam lobe that pushes it, turning at half crank speed */}
      <group position={[0, 1.84, 0]} rotation={[0, 0, cam]}>
        <Ex k="cam" pts={Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * PI * 2; const d = 0.2 + 0.19 * Math.max(0, Math.cos(a + PI / 2)) ** 3; return [Math.cos(a) * d, Math.sin(a) * d] as [number, number]; })} z0={-0.22} z1={0.1} m={steel(col)} />
        <Cy p={[0, 0, 0.12]} a={0.09} h={0.12} r={[PI / 2, 0, 0]} m={brass()} />
        <Bx p={[0, 0.11, 0.115]} s={[0.035, 0.1, 0.01]} m={flat('#F4F0E0')} e={0.002} />
      </group>
    </group>
  );
};
const ROD: [number, number][] = [[-0.3, -0.12], [-0.16, 0.34], [-0.14, 2.68], [-0.24, 3.0], [-0.14, 3.22], [0.14, 3.22], [0.24, 3.0], [0.14, 2.68], [0.16, 0.34], [0.3, -0.12], [0.18, -0.3], [-0.18, -0.3]];
const WEB: [number, number][] = [[-0.3, 1.24], [0.3, 1.24], [0.4, 0.9], [0.45, 0.15], [1.0, -0.35], [1.02, -0.75], [0.6, -1.18], [0, -1.3], [-0.6, -1.18], [-1.02, -0.75], [-1.0, -0.35], [-0.45, 0.15], [-0.4, 0.9]];
const Crank: React.FC<{ th: number }> = ({ th }) => {
  const py = pinY(th), cx = CR * Math.sin(th), cy = CR * Math.cos(th), lean = Math.atan2(cx, py - cy);
  return (
    <group>
      {/* crankshaft: rear journal, two webs with counterweights, the crank pin */}
      <Cy p={[0, 0, -0.9]} a={0.34} h={1.0} r={[PI / 2, 0, 0]} m={steel('#B8BCCA')} />
      <group rotation={[0, 0, -th]}>
        <Ex k="webR" pts={WEB} z0={-0.62} z1={-0.34} m={steel('#C8503C')} />
        <Cy p={[0, CR, -0.02]} a={0.22} h={0.9} r={[PI / 2, 0, 0]} m={steel('#D8DCE6')} />
        <Ex k="webF" pts={WEB} z0={0.22} z1={0.42} m={steel('#C8503C')} />
        <Cy p={[0, 0, 0.5]} a={0.3} h={0.2} r={[PI / 2, 0, 0]} m={steel('#B8BCCA')} /><Cy p={[0, 0, 0.62]} a={0.14} h={0.08} r={[PI / 2, 0, 0]} m={brass()} n={6} />
        <Cy p={[0, CR, 0.46]} a={0.13} h={0.08} r={[PI / 2, 0, 0]} m={brass()} />
      </group>
      {/* the connecting rod */}
      <group position={[cx, cy, 0]} rotation={[0, 0, lean]}>
        <Ex k="rod" pts={ROD} z0={-0.14} z1={0.14} m={steel('#E0A030')} />
        <mesh position={[0, 0, 0.17]} material={steel('#8A90A0')} castShadow><torusGeometry args={[0.28, 0.07, 10, 32]} /></mesh>
      </group>
    </group>
  );
};
const Piston: React.FC<{ th: number }> = ({ th }) => {
  const y = pinY(th), al = steel('#D0D4E0');
  return (
    <group position={[0, y, -0.02]}>
      <Cy p={[0, 0.4, -0.02]} a={1.1} h={0.3} m={al} n={48} />
      {[0.33, 0.43].map((h) => <mesh key={h} position={[0, h, -0.02]} rotation={[PI / 2, 0, 0]} material={dark()}><torusGeometry args={[1.11, 0.024, 8, 64]} /></mesh>)}
      {/* the skirt, cut away at the front so the pin shows */}
      <mesh position={[0, -0.05, -0.02]} material={tm('en_skirt', null, { color: '#9CA2B4', rough: 0.4, metal: 0.6, side: THREE.DoubleSide })} castShadow><cylinderGeometry args={[1.08, 1.08, 0.66, 40, 1, true, PI * 0.34, PI * 1.32]} /></mesh>
      <Bx p={[0, 0.14, -0.35]} s={[0.55, 0.45, 0.35]} m={al} />
      <Cy p={[0, 0, 0]} a={0.17} h={0.7} r={[PI / 2, 0, 0]} m={steel('#8A90A0')} /><Cy p={[0, 0, 0.37]} a={0.1} h={0.05} r={[PI / 2, 0, 0]} m={brass()} />
    </group>
  );
};
const CylBlock: React.FC = () => {
  const block = steel('#5E6A8A'), cut = flat('#D2503A', 0.45, 0.2), water = flat('#4AB0E8', 0.2, 0.1, { emissive: '#2A80C0', emi: 0.5 });
  const liner = tm('en_liner', gunTex('enliner', '#B8BCC8'), { rough: 0.25, metal: 0.75, side: THREE.BackSide });
  return (
    <group>
      {/* honed bore and outer casting, back half only */}
      <mesh position={[0, 3.1, 0]} material={liner} receiveShadow><cylinderGeometry args={[1.16, 1.16, 3.6, 48, 1, true, PI / 2, PI]} /></mesh>
      <mesh position={[0, 3.1, 0]} material={block} castShadow receiveShadow><cylinderGeometry args={[1.62, 1.62, 3.6, 48, 1, true, PI / 2, PI]} /></mesh>
      {[1.75, 2.25, 2.75, 3.25, 3.75, 4.25].map((y) => <mesh key={y} position={[0, y, 0]} rotation={[PI / 2, 0, PI]} material={block} castShadow><torusGeometry args={[1.66, 0.05, 8, 48, PI]} /></mesh>)}
      {/* the sawn faces, painted like a teaching model, with the water jacket in blue */}
      {([-1, 1] as const).map((s) => (
        <group key={s}>
          <Bx p={[s * 1.39, 3.1, -0.06]} s={[0.46, 3.6, 0.12]} m={cut} />
          <Bx p={[s * 1.39, 3.55, 0.005]} s={[0.2, 2.2, 0.03]} m={water} e={0.09} />
          {[1.5, 4.72].map((y) => <Cy key={y} p={[s * 1.39, y, 0.02]} a={0.085} h={0.05} r={[PI / 2, 0, 0]} m={brass()} n={8} />)}
        </group>
      ))}
      {/* the head: cut face with the two ports through it */}
      <Ex k="head" pts={HEAD_OUT} holes={[PORT(-1), PORT(1)]} z0={-0.5} z1={0} m={cut} />
      <Bx p={[0, 5.65, -0.62]} s={[4.6, 1.5, 0.2]} m={block} />
      <Bx p={[-1.45, 5.65, -0.48]} s={[2.0, 1.3, 0.06]} m={flat('#2A4A7A', 0.7)} e={0} /><Bx p={[1.45, 5.65, -0.48]} s={[2.0, 1.3, 0.06]} m={flat('#5A2A30', 0.7)} e={0} />
      {[-2.05, -0.02, 2.05].map((x) => <Cy key={x} p={[x, 6.3, 0.02]} a={0.09} h={0.05} r={[PI / 2, 0, 0]} m={steel('#C8CCD8')} n={6} />)}
      {/* cam carrier */}
      <Bx p={[0, 6.5, -0.55]} s={[4.6, 0.16, 0.9]} m={block} />
      {[-1.55, 0, 1.55].map((x) => <Bx key={x} p={[x, 6.9, -0.6]} s={[0.22, 0.75, 0.3]} m={block} />)}
      <Cy p={[0, 6.74, -0.3]} a={0.07} h={4.3} r={[0, 0, PI / 2]} m={steel('#C8CCD8')} />
      {/* the manifolds leading away */}
      <Tube pts={[[-2.3, 5.95, -0.3], [-3.0, 6.0, -0.35], [-3.6, 6.6, -0.6], [-3.7, 8.2, -0.9]]} a={0.34} m={steel('#4E8AD0')} />
      <Tube pts={[[2.3, 5.95, -0.3], [3.0, 5.9, -0.35], [3.6, 5.0, -0.6], [3.7, 2.0, -1.1], [3.7, -1.6, -1.3]]} a={0.34} m={steel('#A8604A')} />
      <Plug p={[0, ROOF + 0.11, 0.06]} />
    </group>
  );
};
const Crankcase: React.FC = () => {
  const block = steel('#4E5878'), cut = flat('#D2503A', 0.45, 0.2);
  return (
    <group>
      <Bx p={[0, -0.05, -1.55]} s={[3.9, 3.2, 0.25]} m={steel('#3A4060')} />
      {([-1, 1] as const).map((s) => <group key={s}>
        <Bx p={[s * 1.95, 0.0, -0.75]} s={[0.22, 2.9, 1.5]} m={block} /><Bx p={[s * 1.95, 0.0, 0.03]} s={[0.22, 2.9, 0.08]} m={cut} />
        <Bx p={[s * 1.66, 1.4, -0.3]} s={[0.8, 0.2, 0.6]} m={block} />
        {[-1.0, 0.0, 1.0].map((y) => <Cy key={y} p={[s * 1.95, y, 0.1]} a={0.08} h={0.06} r={[PI / 2, 0, 0]} m={brass()} n={6} />)}
      </group>)}
      {/* oil pan */}
      <Bx p={[0, -1.85, -0.6]} s={[3.9, 0.18, 1.5]} m={block} />
      <Bx p={[0, -1.6, -0.55]} s={[3.6, 0.32, 1.2]} m={flat('#C8901E', 0.1, 0.4, { emissive: '#6A4208', emi: 0.35 })} e={0.05} />
      <Bx p={[0, -1.66, 0.12]} s={[3.9, 0.45, 0.08]} m={cut} />
    </group>
  );
};
const Room: React.FC = () => {
  const wall = pm('painted_plaster_wall', '#5A70A8', [6, 4]), floor = pm('tiles', '#7A6A98', [8, 6], { rough: 0.35 });
  return (
    <group>
      <Bx p={[0, 4, -2.3]} s={[20, 14, 0.2]} m={wall} e={0} ns />
      <Bx p={[0, -2.1, 0.5]} s={[20, 0.2, 8]} m={floor} e={0} />
      {/* workshop wall: pipes, gauges, shelves of spare pistons and a row of spanners, well behind */}
      {[-5.4, -4.9, 4.9, 5.4].map((x, i) => <Cy key={x} p={[x, 4, -2.05]} a={0.11} h={13} m={steel(i % 2 ? '#C87A32' : '#4E7A8A')} />)}
      {[0.6, 8.3].map((y) => <Cy key={y} p={[0, y, -2.1]} a={0.08} h={16} r={[0, 0, PI / 2]} m={steel('#6A6E80')} />)}
      {[-4.1, 4.1].map((x, k) => <group key={x} position={[x, 0, -1.95]}>
        {[2.4, 4.0].map((y) => <group key={y}><Bx p={[0, y, 0]} s={[1.3, 0.09, 0.5]} m={pm('wood_floor', '#B07848', [1, 0.3])} />{[-0.4, 0.05, 0.45].map((dx, i) => <group key={dx} position={[dx, y + 0.24, 0]}><Cy p={[0, 0, 0]} a={0.17} h={0.38} m={steel((i + k) % 2 ? '#B8BCCA' : '#C8503C')} />{[0.06, 0.13].map((h) => <mesh key={h} position={[0, h, 0]} rotation={[PI / 2, 0, 0]} material={dark()}><torusGeometry args={[0.172, 0.012, 6, 24]} /></mesh>)}</group>)}</group>)}
        {Array.from({ length: 5 }, (_, i) => <group key={i} position={[-0.5 + i * 0.25, 6.0 - i * 0.07, 0]}><Bx p={[0, 0, 0]} s={[0.07, 0.8 - i * 0.09, 0.05]} m={steel('#C6CAD6')} /><mesh position={[0, 0.44 - i * 0.045, 0]} material={steel('#C6CAD6')}><torusGeometry args={[0.08, 0.035, 8, 20, PI * 1.6]} /></mesh></group>)}
        <group position={[0, 7.3, 0]}><Cy p={[0, 0, 0]} a={0.42} h={0.14} r={[PI / 2, 0, 0]} m={brass()} /><Sign p={[0, 0, 0.08]} w={0.66} h={0.66} tex={txt('en_gauge' + k, 256, 256, '#F4F0E0', [[k ? 'TEMP' : 'OIL', 44, 180]], (g) => { g.strokeStyle = '#2A2438'; g.lineWidth = 8; for (let i = 0; i <= 8; i++) { const a = PI * (0.85 + i * 0.163); g.beginPath(); g.moveTo(128 + Math.cos(a) * 95, 128 + Math.sin(a) * 95); g.lineTo(128 + Math.cos(a) * 115, 128 + Math.sin(a) * 115); g.stroke(); } g.strokeStyle = '#C8302A'; g.lineWidth = 12; g.beginPath(); g.moveTo(128, 128); g.lineTo(170, 62); g.stroke(); })} k={'en_gauge' + k} /></group>
      </group>)}
      {[[-4.4, -0.6], [4.5, -0.9]].map(([x, z], i) => <group key={i} position={[x, -2.0, z]}><Cy p={[0, 0.65, 0]} a={0.55} h={1.3} m={steel(i ? '#C8503C' : '#3E6AA0')} />{[0.3, 1.0].map((y) => <Cy key={y} p={[0, y, 0]} a={0.57} h={0.07} m={steel('#8A90A0')} />)}<Pool p={[0, 0, 0]} w={1.6} d={1.6} /></group>)}
      {/* lamps */}
      {[-3.2, 3.2].map((x) => <group key={x} position={[x, 8.0, -0.8]}><Cy p={[0, 1.2, 0]} a={0.02} h={2} m={dark()} /><Cy p={[0, 0.1, 0]} a={0.12} b={0.45} h={0.35} m={steel('#2E7A6A')} /><mesh position={[0, -0.1, 0]} material={glow('#FFD890', 2.8)}><sphereGeometry args={[0.13, 16, 10]} /></mesh><Halo p={[0, -0.1, 0.1]} s={1.7} col="#FFB050" o={0.4} /></group>)}
    </group>
  );
};
// the ledge the little driver stands on
const Ledge: React.FC = () => (
  <group position={[-1.78, LEDGE_Y, 1.1]}>
    <Bx p={[0, -0.06, 0]} s={[1.0, 0.12, 0.8]} m={steel('#C87A32')} />
    <Sign p={[0, -0.06, 0.412]} w={1.0} h={0.09} tex={txt('en_haz', 512, 40, '#F2B41E', [], (g) => { g.fillStyle = '#1C1A20'; for (let x = -40; x < 540; x += 60) { g.beginPath(); g.moveTo(x, 40); g.lineTo(x + 30, 40); g.lineTo(x + 60, 0); g.lineTo(x + 30, 0); g.fill(); } })} k="en_haz" />
    {[-0.4, 0.4].map((x) => <group key={x}><Bx p={[x, -0.6, -0.25]} s={[0.09, 1.05, 0.09]} m={dark()} /><Bx p={[x, -0.45, -0.02]} s={[0.07, 0.9, 0.07]} r={[0.6, 0, 0]} m={dark()} /></group>)}
    <Pool p={[0, 0, 0]} w={0.9} d={0.6} />
  </group>
);
const Drops: React.FC<{ t: number }> = ({ t }) => {
  // shot 9: a glass pipette hangs one drop beside the driver
  const u = sprog(t, T.fuel - 0.1, T.single), drip = flat('#FFC93A', 0.05, 0.3, { emissive: '#E89010', emi: 0.9 }), glass = tm('en_glass', null, { color: '#CFE4FF', rough: 0.05, metal: 0.1, transparent: true, opacity: 0.35 });
  return (
    <group position={[-1.12, 2.45, 1.3]}>
      <Cy p={[0, 0.55, 0]} a={0.075} h={0.6} m={glass} ns /><Cy p={[0, 0.18, 0]} a={0.075} b={0.02} h={0.16} m={glass} ns /><Sp p={[0, 0.95, 0]} a={0.13} s={[1, 1.3, 1]} m={flat('#C8302A', 0.5)} />
      <Cy p={[0, 0.42, 0]} a={0.055} h={0.32} m={drip} ns />
      <group position={[0, 0.02 - 0.1 * u, 0]} scale={0.3 + 0.7 * u}><Sp p={[0, 0, 0]} a={0.085} m={drip} /><mesh position={[0, 0.085, 0]} material={drip}><coneGeometry args={[0.062, 0.12, 20]} /></mesh></group>
      <Halo p={[0, -0.08, 0.1]} s={0.55} col="#FFC040" o={0.5 * u} />
      {t > T.single - 0.1 && <Plate p={[0.34, -0.66, 0.05]} w={0.82} h={0.34} k="en_drop2" bg="#FFD24A" lines={[['1 BANG =', 28, 34], ['UNDER 1 DROP', 28, 72]]} px={[246, 102]} />}
    </group>
  );
};

export const cylLights = (t: number): Fx[] => {
  const n = shotNo(t), f = fireAt(t), y = crownY(theta(t));
  const fire: Fx = { pos: [0, (ROOF + y) / 2, 0.75], col: '#FF8A28', cardCol: '#FFC080', i: 0.05 + 30 * f, rim: 1 };
  const zap: Fx = { pos: [0, ROOF - 0.15, 0.6], col: '#7AD0FF', i: 6, rim: 1 };
  if (n === 7) return [{ pos: [2.4, 6.2, 3.4], col: '#FFD092', i: 18, rim: 0.8 }, t > T.spark - 0.08 ? zap : { pos: [-2.5, 4.5, 2.5], col: '#7A96FF', i: 10, rim: 0 }];
  if (n === 3 || n === 4) return [{ pos: [1.7, 5.0, 3.2], col: '#FFD8A0', cardCol: '#FFF2E0', i: 30, rim: 0.8 }, { pos: [-2.6, 4.4, 2.4], col: '#7AA0FF', i: 18, rim: 1 }, { pos: [0, 4.6, 0.3], col: '#FFD890', i: 4, rim: 0 }];
  if (n === 9) return [{ pos: [-0.6, 3.6, 3.0], col: '#FFD8A0', cardCol: '#FFF2E0', i: 16, rim: 1 }, { pos: [-3.6, 2.8, 1.8], col: '#7AA0FF', i: 12, rim: 1 }, fire];
  return [{ pos: [2.6, 4.6, 3.8], col: '#FFD092', cardCol: '#FFF0D8', i: n === 8 ? 12 : 34, rim: 0.7 }, { pos: [-3.8, 3.4, 2.8], col: '#7A96FF', i: 24, rim: 1 }, fire];
};
export const Cyl: React.FC<{ t: number }> = ({ t }) => {
  const n = shotNo(t), th = theta(t), y = crownY(th);
  const names = ['SUCK', 'SQUEEZE', 'BANG!', 'BLOW'], cols = ['#4AB0E8', '#8A6AD8', '#F2641E', '#8E8898'];
  const k = t < T.squeeze - 0.05 ? 0 : t < T.bang2 - 0.05 ? 1 : t < T.blow - 0.05 ? 2 : 3;
  return (
    <group>
      <Room />
      <CylBlock />
      <Crankcase />
      <Crank th={th} />
      <Piston th={th} />
      <Valve s={-1} lift={valveLift(th, 'in')} cam={-(th - PI / 2) / 2} />
      <Valve s={1} lift={valveLift(th, 'ex')} cam={-(th - 3.5 * PI) / 2} />
      <Gas t={t} th={th} />
      <Flame t={t} y={y} />
      <Zap t={t} />
      {n >= 5 && n !== 14 && <Ledge />}
      {n === 4 && <group>
        {t > T.cylinder - 0.1 && <group><Plate p={[-1.75, 4.35, 0.5]} w={1.05} h={0.34} k="en_cyl" lines={[['CYLINDER', 56, 53]]} px={[315, 102]} /><Bx p={[-1.2, 4.1, 0.3]} s={[0.55, 0.035, 0.035]} r={[0, 0, -0.55]} m={flat('#F4EAD0')} /></group>}
        {t > T.piston - 0.1 && <group><Plate p={[1.75, pinY(th) - 0.3, 0.6]} w={0.9} h={0.34} k="en_pis" bg="#FFD24A" lines={[['PISTON', 56, 53]]} px={[270, 102]} /></group>}
      </group>}
      {n === 9 && <Drops t={t} />}
      {(n === 5 || n === 6) && <Plate p={[-1.4, 7.05, 0.45]} w={1.7} h={0.55} k={n === 5 ? 'en_s1' : 'en_s2'} bg={cols[n - 5]} ink="#FFFFFF" lines={[[n === 5 ? '1  SUCK' : '2  SQUEEZE', 72, 84]]} px={[510, 165]} />}
      {n === 6 && t > T.tenth - 0.1 && <Plate p={[1.95, 4.35, 0.5]} w={0.9} h={0.55} k="en_tenth" bg="#FFD24A" lines={[['ABOUT', 40, 46], ['1/10', 82, 115]]} px={[270, 165]} />}
      {n === 10 && <Plate p={[1.3, 7.05, 0.45]} w={1.7} h={0.55} k="en_s4" bg={cols[3]} ink="#FFFFFF" lines={[['4  BLOW', 72, 84]]} px={[510, 165]} />}
      {n === 11 && <Plate p={[0, 7.2, 0.3]} w={2.5} h={0.8} k={'en_f' + k} bg={cols[k]} ink="#FFFFFF" lines={[[names[k], 130, 122]]} px={[750, 240]} />}
      {n === 12 && <Plate p={[0, 7.0, 0.3]} w={2.5} h={0.95} k="en_one" bg="#FFD24A" lines={[['ONLY 1 OF 4', 90, 90], ['PUSHES', 110, 198]]} px={[750, 285]} />}
      {n === 14 && t > T.crankshaft - 0.1 && <Plate p={[0, -1.62, 0.55]} w={1.7} h={0.4} k="en_crank" bg="#FFD24A" lines={[['CRANKSHAFT', 66, 62]]} px={[510, 120]} />}
    </group>
  );
};

// ---------- inline four ----------
const FX = [-1.65, -0.6, 0.45, 1.5], fr = 0.42, fl = 1.2, floorY = -0.9;
const fpin = (a: number) => fr * Math.cos(a) + Math.sqrt(fl * fl - (fr * Math.sin(a)) ** 2);
export const Four: React.FC<{ t: number }> = ({ t }) => {
  const n = shotNo(t), th = fourTheta(t);
  const block = steel('#4E5A80'), cut = flat('#D2503A', 0.45, 0.2), liner = tm('en_liner4', gunTex('enliner4', '#B8BCC8'), { rough: 0.25, metal: 0.75, side: THREE.DoubleSide });
  const TOP = fpin(0) + 0.25 + 0.1, CY = 1.15;
  return (
    <group position={[FOUR[0], 0, 0]}>
      <Bx p={[0, floorY - 0.1 + 0.9 - 0.9, 0]} s={[0.01, 0.01, 0.01]} m={dark()} />
      <Bx p={[0, -0.1, 0]} s={[30, 0.2, 14]} m={pm('tiles', '#7A6A98', [12, 6], { rough: 0.35 })} e={0} />
      <Bx p={[0, 4, -3.4]} s={[30, 12, 0.2]} m={pm('painted_plaster_wall', '#62649C', [8, 4])} e={0} ns />
      {/* engine stand */}
      {[-2.2, 2.1].map((x) => <group key={x}><Bx p={[x, 0.2, -0.2]} s={[0.18, 0.4, 1.3]} m={steel('#E0A030')} /><Bx p={[x, 0.45, -0.55]} s={[0.18, 0.6, 0.18]} m={steel('#E0A030')} /><Pool p={[x, 0, -0.2]} w={0.7} d={1.8} /></group>)}
      <group position={[0, CY, 0]}>
        {/* crankcase back and end walls */}
        <Bx p={[-0.08, 0.0, -0.75]} s={[4.3, 1.15, 0.16]} m={block} />
        {[-2.2, 2.04].map((x) => <Bx key={x} p={[x, 0.9, -0.3]} s={[0.1, 3.0, 0.9]} m={block} />)}
        <Bx p={[-0.08, -0.68, -0.3]} s={[4.3, 0.14, 0.9]} m={block} /><Bx p={[-0.08, -0.68, 0.17]} s={[4.3, 0.14, 0.05]} m={cut} />
        {/* head across the top */}
        <Bx p={[-0.08, TOP + 0.3, -0.3]} s={[4.34, 0.56, 0.95]} m={block} /><Bx p={[-0.08, TOP + 0.3, 0.19]} s={[4.34, 0.56, 0.05]} m={cut} />
        <Cy p={[-0.08, TOP + 0.75, -0.1]} a={0.07} h={4.5} r={[0, 0, PI / 2]} m={steel('#C8CCD8')} />
        {/* main shaft, out to the flywheel */}
        <Cy p={[0.15, 0, 0]} a={0.11} h={4.9} r={[0, 0, PI / 2]} m={steel('#D8DCE6')} />
        {FX.map((x, i) => {
          const a = th - DELAY[i], p = ((a % (4 * PI)) + 4 * PI) % (4 * PI), py = fpin(a), cy = fr * Math.cos(a), cz = fr * Math.sin(a), y = py + 0.25;
          const stroke = Math.floor(p / PI), bang = stroke === 2 ? 1 - (p - 2 * PI) / PI : 0, gas = ['#2A6AB0', '#7A4AC0', '#FF6A10', '#6A6478'][stroke];
          return (
            <group key={x} position={[x, 0, 0]}>
              <mesh position={[0, 1.35, -0.15]} material={liner} receiveShadow><cylinderGeometry args={[0.45, 0.45, 1.55, 32, 1, true, PI / 2, PI]} /></mesh>
              {[-0.485, 0.485].map((dx) => <Bx key={dx} p={[dx, 1.35, -0.15]} s={[0.07, 1.55, 0.1]} m={cut} />)}
              {/* the charge: a block of colour that the piston squeezes */}
              <Bx p={[0, (y + 0.1 + TOP) / 2, -0.3]} s={[0.86, Math.max(0.02, TOP - y - 0.1), 0.06]} m={flat(gas, 0.6, 0, { emissive: gas, emi: stroke === 2 ? 0.5 + 2.5 * bang : 0.45 })} e={0.005} ns />
              {bang > 0.3 && <><Halo p={[0, (y + TOP) / 2 + 0.05, 0.1]} s={1.7 * bang} col="#FF9A30" o={0.9 * bang} /><Halo p={[0, TOP - 0.1, 0.2]} s={0.7} col="#FFF0B0" o={bang} /></>}
              <group position={[0, py, -0.1]}><Cy p={[0, 0.12, 0]} a={0.43} h={0.3} m={steel('#D0D4E0')} />{[0.14, 0.21].map((h) => <mesh key={h} position={[0, h, 0]} rotation={[PI / 2, 0, 0]} material={dark()}><torusGeometry args={[0.432, 0.012, 6, 40]} /></mesh>)}<Cy p={[0, 0, 0.4]} a={0.09} h={0.12} r={[PI / 2, 0, 0]} m={brass()} /></group>
              {/* throw of the crank: two webs and a pin, turning about the main shaft */}
              <group rotation={[a, 0, 0]}>{[-0.17, 0.17].map((dx) => <group key={dx} position={[dx, 0, 0]}><Bx p={[0, fr / 2, 0]} s={[0.09, fr + 0.2, 0.22]} m={steel('#C8503C')} /><Cy p={[0, -0.14, 0]} a={0.3} h={0.09} r={[0, 0, PI / 2]} m={steel('#C8503C')} /></group>)}<Cy p={[0, fr, 0]} a={0.09} h={0.42} r={[0, 0, PI / 2]} m={brass()} /></group>
              <Tube pts={[[0, cy, cz], [0, (cy + py) / 2, cz / 2 - 0.02], [0, py, -0.02]]} a={0.075} m={steel('#E0A030')} n={6} />
              <Plug p={[0, TOP + 0.02, -0.02]} s={0.42} />
              <Plate p={[0, -0.95, 0.35]} w={0.34} h={0.34} k={'en_n' + i + (bang > 0.3 ? 'b' : '')} bg={bang > 0.3 ? '#F2641E' : '#F4EAD0'} ink={bang > 0.3 ? '#FFFFFF' : '#2A2438'} lines={[[String(i + 1), 80, 54]]} px={[102, 102]} />
            </group>
          );
        })}
        {/* flywheel with its toothed starter ring */}
        <group position={[2.55, 0, 0]} rotation={[th, 0, 0]}>
          <Cy p={[0, 0, 0]} a={1.0} h={0.22} r={[0, 0, PI / 2]} m={steel('#6E7488')} n={64} />
          <Cy p={[0.13, 0, 0]} a={0.74} h={0.06} r={[0, 0, PI / 2]} m={steel('#C8CCD8')} n={48} /><Cy p={[0.18, 0, 0]} a={0.24} h={0.1} r={[0, 0, PI / 2]} m={brass()} />
          {Array.from({ length: 56 }, (_, i) => <group key={i} rotation={[(i / 56) * PI * 2, 0, 0]}><Bx p={[0, 1.04, 0]} s={[0.13, 0.09, 0.06]} m={steel('#B8BCCA')} e={0.008} /></group>)}
          {Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * PI * 2; return <Cy key={i} p={[0.17, Math.cos(a) * 0.48, Math.sin(a) * 0.48]} a={0.09} h={0.06} r={[0, 0, PI / 2]} m={dark()} />; })}
          <Bx p={[0.19, 0.62, 0]} s={[0.03, 0.2, 0.09]} m={flat('#F2B41E')} />
        </group>
      </group>
      {n === 17 && t > T.flywheel - 0.1 && <Plate p={[2.5, 2.7, 0.3]} w={1.35} h={0.42} k="en_fly" bg="#FFD24A" lines={[['FLYWHEEL', 70, 65]]} px={[405, 126]} />}
      {n === 16 && <Plate p={[-0.1, 4.15, -0.5]} w={2.4} h={0.55} k="en_ord" lines={[['TAKING TURNS', 90, 84]]} px={[720, 165]} />}
      {n === 20 && <group>
        <Plate p={[0.05, 4.95, -0.4]} w={2.8} h={1.25} k={t < T.sixk - 0.05 ? 'en_rpm' : 'en_6k'} bg={t < T.sixk - 0.05 ? '#F4EAD0' : '#FFD24A'} lines={t < T.sixk - 0.05 ? [['3,000', 180, 150], ['REVS A MINUTE', 80, 300]] : [['6,000', 200, 150], ['BANGS A MINUTE', 80, 300]]} px={[840, 375]} emi={0.7} />
      </group>}
      {[-3.4, 3.8].map((x) => <group key={x} position={[x, 0, -1.8]}><Cy p={[0, 0.55, 0]} a={0.45} h={1.1} m={steel(x < 0 ? '#3E6AA0' : '#C87A32')} />{[0.25, 0.85].map((y) => <Cy key={y} p={[0, y, 0]} a={0.47} h={0.06} m={steel('#8A90A0')} />)}<Pool p={[0, 0, 0]} w={1.3} d={1.3} /></group>)}
      {[-4.6, -3.9, 4.4, 5.0].map((x, i) => <Cy key={x} p={[x, 4, -3.15]} a={0.11} h={9} m={steel(i % 2 ? '#C87A32' : '#4E7A8A')} />)}
      {[-2.6, 2.6].map((x) => <group key={x} position={[x, 6.3, -0.8]}><Cy p={[0, 1.2, 0]} a={0.02} h={2} m={dark()} /><Cy p={[0, 0.1, 0]} a={0.12} b={0.42} h={0.32} m={steel('#2E7A6A')} /><mesh position={[0, -0.08, 0]} material={glow('#FFD890', 2.8)}><sphereGeometry args={[0.12, 16, 10]} /></mesh><Halo p={[0, -0.08, 0.1]} s={1.5} col="#FFB050" o={0.4} /></group>)}
    </group>
  );
};
export const fourLights = (t: number): Fx[] => {
  const th = fourTheta(t), i = DELAY.map((d, k) => { const p = (((th - d) % (4 * PI)) + 4 * PI) % (4 * PI); return p > 2 * PI && p < 3 * PI ? { k, f: 1 - (p - 2 * PI) / PI } : null; }).find(Boolean);
  return [{ pos: [FOUR[0] - 2.6, 4.6, 3.6], col: '#FFD092', cardCol: '#FFF0D8', i: 30, rim: 0.8 }, { pos: [FOUR[0] + 4.6, 3.0, 2.2], col: '#7A96FF', i: 26, rim: 1 }, { pos: [FOUR[0] + (i ? FX[i.k] : 0), 3.0, 0.9], col: '#FF8A28', i: 0.05 + 9 * (i?.f ?? 0), rim: 0.8 }];
};
