// Two small sets. LAYERS (shots 18-20): the same cells, stacked in seven floors in a dark void; a flash runs down them again and again, which is all a neural network does.
// FORK (shot 21): a path that splits at an IF / ELSE signpost, with a crowd of workers stuck in front of it. 1 unit = 1 m.
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { V3, T, LAY, FORK, clamp, smooth, rnd, ws, DURATION } from './cues';
import { Bx, Cy, Pool, flat, glow, txt, tm, pm } from './kit';
import { glowTex } from './props';
import { Beam, Motes } from './lookworld';
import { HeroBot } from './grid';

const NL = 24, LP = 0.5, FLOORS = 7, DY = 2.1, Y0 = 0.4;
const CYAN: V3 = [0.2, 1.45, 1.9], AMBER: V3 = [2.1, 1.05, 0.2], SLATE: V3 = [0.05, 0.07, 0.24];
// the waves: one per word of "multiply, add, repeat", then a fast train for "billions of times"
const waves = (): number[] => { const w = [T.allai + 0.15, T.allai + 0.75, T.mult, T.add, T.repeat]; for (let t = T.billions; t < DURATION; t += 0.3) w.push(t); return w; };
let WV: number[] | null = null;
const wv = () => (WV ??= waves());
const floorGlow = (i: number, c: number, r: number, t: number): number => {
  let m = 0; const d = Math.hypot(c - (NL - 1) / 2, r - (NL - 1) / 2) * 0.012;
  for (const w of wv()) { const u = t - w - i * 0.11 - d; if (u > -0.1 && u < 0.5) m = Math.max(m, Math.exp(-(((u - 0.1) / 0.16) ** 2))); }
  return m;
};
export const layerLights = (t: number) => {
  let m = 0; for (const w of wv()) { const u = t - w - 0.3; if (u > -0.2 && u < 0.6) m = Math.max(m, Math.exp(-(((u - 0.1) / 0.25) ** 2))); }
  return [
    { pos: [LAY[0] + 1.5, 15, 3] as V3, col: '#FFD9A0', cardCol: '#FFF1D6', i: 240, rim: 1.0 },
    { pos: [LAY[0], 19, 4] as V3, col: '#6AE8FF', i: 260 + 420 * m, rim: 1 },
    { pos: [LAY[0] - 12, 9, 12] as V3, col: '#8A98FF', i: 120, rim: 0 },
  ];
};
const patch = (m: THREE.MeshStandardMaterial) => {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aEm;\nvarying vec3 vEm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEm = aEm;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vEm;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vEm;');
  };
  m.customProgramCacheKey = () => 'emaEm'; return m;
};
const FL: { mesh: THREE.InstancedMesh; em: THREE.InstancedBufferAttribute }[] = [];
const floor = (i: number) => {
  if (FL[i]) return FL[i];
  const geo = new THREE.BoxGeometry(LP * 0.9, 0.12, LP * 0.9), em = new THREE.InstancedBufferAttribute(new Float32Array(NL * NL * 3), 3); em.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aEm', em);
  const mesh = new THREE.InstancedMesh(geo, patch(new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.32, metalness: 0.25 })), NL * NL), o = new THREE.Object3D(), c = new THREE.Color();
  for (let r = 0; r < NL; r++) for (let q = 0; q < NL; q++) { o.position.set((q - (NL - 1) / 2) * LP, 0, (r - (NL - 1) / 2) * LP); o.updateMatrix(); mesh.setMatrixAt(r * NL + q, o.matrix); mesh.setColorAt(r * NL + q, c.set('#5662B8').offsetHSL(0, 0, (rnd(r * NL + q + i * 7) - 0.5) * 0.05)); }
  mesh.frustumCulled = false; mesh.receiveShadow = true; return (FL[i] = { mesh, em });
};
const glyphTex = (g: string, col: string) => txt('gl_' + g, 256, 256, '#12123A', [[g, 200, 132, col]], (c) => { c.strokeStyle = col; c.lineWidth = 12; c.strokeRect(8, 8, 240, 240); });
const glyphAt = (t: number, t0: number) => { const u = t - t0; return u < 0 ? 0.25 : 0.25 + 1.7 * Math.exp(-u * 1.8); };

export const Layers: React.FC<{ t: number }> = ({ t }) => {
  const [lx] = LAY;
  const glyphs = useMemo(() => [glyphTex('×', '#FFB84A'), glyphTex('+', '#52E8FF'), glyphTex('↻', '#F0F0FF')], []);
  const steel = flat('#7A80AA', 0.4, 0.55);
  return (
    <group position={[lx, 0, 0]}>
      {Array.from({ length: FLOORS }, (_, i) => {
        const f = floor(i), a = f.em.array as Float32Array;
        for (let r = 0; r < NL; r++) for (let c = 0; c < NL; c++) { const g = floorGlow(i, c, r, t), k = (r * NL + c) * 3, col = i % 2 ? CYAN : AMBER; a[k] = SLATE[0] + col[0] * g * 0.55; a[k + 1] = SLATE[1] + col[1] * g * 0.55; a[k + 2] = SLATE[2] + col[2] * g * 0.55; }
        f.em.needsUpdate = true;
        return <group key={i} position={[0, Y0 + i * DY, 0]}><primitive object={f.mesh} /><Bx p={[0, -0.09, 0]} s={[NL * LP + 0.3, 0.06, NL * LP + 0.3]} m={steel} e={0.02} /></group>;
      })}
      {/* four glowing rods hold the floors apart, and a flash runs along them */}
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z], k) => <Cy key={k} p={[x * 6.4, Y0 + (FLOORS - 1) * DY * 0.5, z * 6.4]} a={0.09} h={(FLOORS - 1) * DY + 1.2} m={steel} n={10} />)}
      {/* the three words, as signs that light on their word */}
      {glyphs.map((g, k) => <mesh key={k} position={[8.6, 2.2 + k * 3.4, 0]} rotation={[0, -Math.PI / 2 + 0.5, 0]} material={tm('glyph' + k + Math.round(glyphAt(t, [T.mult, T.add, T.repeat][k]) * 20), g, { color: '#000000', emissive: '#ffffff', emi: glyphAt(t, [T.mult, T.add, T.repeat][k]), emiMap: true, noBump: true })}><planeGeometry args={[2.4, 2.4]} /></mesh>)}
      <Motes t={t} c={[0, 7, 0]} r={[10, 8, 10]} n={140} col="#CFE0FF" o={0.45} s={0.07} />
      <sprite position={[0, 6.5, 0]} scale={[26, 18, 1]} renderOrder={-3} userData={{ auditSkip: true }}><spriteMaterial map={glowTex()} color="#5A66FF" transparent opacity={0.18} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} fog={false} /></sprite>
    </group>
  );
};

// ---------- the fork ----------
export const forkLights = (_t: number) => [
  { pos: [FORK[0] + 1.2, 4.4, FORK[2] + 1.5] as V3, col: '#FFD9A0', cardCol: '#FFF1D6', i: 150, rim: 1.2 },
  { pos: [FORK[0] - 3.0, 1.6, FORK[2] - 4.5] as V3, col: '#6AE8FF', i: 70, rim: 1 },
  { pos: [FORK[0] + 7, 6, FORK[2] + 8] as V3, col: '#8A98FF', i: 90, rim: 0 },
];
const forkSign = () => txt('forksign', 768, 512, '#14163A', [['IF', 150, 120, '#FFB84A'], ['ELSE', 150, 330, '#52E8FF']], (g) => { g.strokeStyle = '#C8D4FF'; g.lineWidth = 12; g.strokeRect(8, 8, 752, 496); g.fillStyle = '#C8D4FF'; g.fillRect(40, 232, 688, 8); });
const qTex = () => txt('qmark', 128, 128, null, [['?', 120, 66, '#FFE08A']]);
export const Fork: React.FC<{ t: number }> = ({ t }) => {
  const [fx, , fz] = FORK;
  const path = pm('concrete', '#4A4A92', [3, 3], { rough: 0.5 }), steel = flat('#7A80AA', 0.4, 0.55);
  const sign = forkSign(), q = qTex();
  const qm = useMemo(() => new THREE.SpriteMaterial({ map: q, transparent: true, depthWrite: false, toneMapped: false, fog: false }), [q]);
  const crowd = useMemo(() => Array.from({ length: 44 }, (_, i) => { const col = i % 4, row = Math.floor(i / 4); return [fx - 0.9 + col * 0.62 + (rnd(i) - 0.5) * 0.18, fz + 1.6 + row * 0.5 + (rnd(i + 3) - 0.5) * 0.14, i] as [number, number, number]; }), [fx, fz]);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[fx, 0, fz]} receiveShadow material={flat('#2A2C58', 0.35, 0.2)}><planeGeometry args={[70, 70]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[fx, 0.01, fz + 3]} receiveShadow material={path}><planeGeometry args={[3.2, 9]} /></mesh>
      {/* two branches leaving the signpost, left and right */}
      {[-1, 1].map((sd) => <group key={sd}><mesh rotation={[-Math.PI / 2, 0, sd * 0.55]} position={[fx + sd * 2.6, 0.012, fz - 3.2]} receiveShadow material={path}><planeGeometry args={[2.2, 7.5]} /></mesh>
        <Bx p={[fx + sd * 4.9, 1.6, fz - 6.4]} s={[1.8, 3.2, 0.3]} m={flat(sd < 0 ? '#FFB84A' : '#52E8FF', 0.4, 0, { emissive: sd < 0 ? '#FFB84A' : '#52E8FF', emi: 1.1 })} e={0.04} /></group>)}
      <Bx p={[fx, 1.3, fz]} s={[0.16, 2.6, 0.16]} m={steel} e={0.02} />
      <mesh position={[fx, 2.55, fz + 0.12]} material={tm('forksignM', sign, { color: '#000000', emissive: '#ffffff', emi: 0.85, emiMap: true, noBump: true })}><planeGeometry args={[1.9, 1.27]} /></mesh>
      <Pool p={[fx, 0, fz]} w={1.2} d={1.2} />
      {/* the workers, stuck, every one with a question mark */}
      {crowd.map(([x, z, i]) => <group key={i}><HeroBot t={99} p={[x, 0, z]} s={3.1} face={(rnd(i + 9) - 0.5) * 0.9} />
        <sprite position={[x, 0.95 + 0.04 * (i % 3), z]} scale={[0.34, 0.34, 1]} material={qm} renderOrder={5} userData={{ auditSkip: true }} /></group>)}
      <Motes t={t} c={[fx, 2, fz]} r={[5, 2, 6]} n={50} col="#CFE0FF" o={0.4} s={0.05} />
    </group>
  );
};
void ws; void clamp; void smooth; void Beam; void glow;
