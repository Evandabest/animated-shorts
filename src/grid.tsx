// The grid hall (most shots): a polished hall with a 128 x 128 floor of number tiles (16,384 cells, as many as a gaming GPU has cores), eight desks for the geniuses
// along the left edge, two banners with the grids to multiply (A and B), a chat screen on the back wall and a step counter. 1 unit = 1 m; one cell is 0.22 m.
// The cells and the workers are instanced meshes whose glow is written every frame from cues.ts (cpuCount, flashAt, riseAt): everything is a function of t.
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ws, V3, NG, PITCH, GW, cellX, cellZ, laneZ, GEN_X, LANES, LANE_ROWS, cpuCount, riseAt, flashAt, workersUp, T, clamp, smooth, rnd, shotNo, todOf, stepsLeft, HERO, CUTS, lerp, sprog } from './cues';
import { Bx, Cy, Boxes, Inst, Pool, pm, flat, glow, txt, tm, ct, Mug } from './kit';
import { glowTex } from './props';
import { liveTex } from './draw';
import { Beam, Motes } from './lookworld';

// ---------- colours: the genius's cells are amber, the workers' cells are cyan ----------
const SLATE: V3 = [0.05, 0.07, 0.24], AMBER: V3 = [2.1, 1.05, 0.2], CYAN: V3 = [0.2, 1.45, 1.9], HOT: V3 = [3.0, 2.6, 2.0];
const mixc = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const lit = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
// the cells the film points at while "no cell needs any other cell"
export const NEEDY: [number, number, number][] = [[60, 72, 0], [64, 72, 1], [68, 72, 2]];   // column, row, which word lights it
const needyAt = (i: number) => [T.cellA, T.any, T.cellB][i];
const bell = (x: number, w: number) => Math.exp(-((x / w) ** 2));
const hookPhase = (t: number) => t < CUTS()[3];
// how much of the grid is lit, for the light that sits over it
export const gridLevel = (t: number) => {
  if (hookPhase(t)) return 0.7;
  if (t >= T.flash) return 0.4 + 0.6 * sprog(t, T.flash, T.beat + 0.1);
  return 0.12 + 0.35 * clamp(cpuCount(t) / 400);
};
// emissive colour of one cell
export const cellGlow = (c: number, r: number, t: number): V3 => {
  const x = cellX(c), z = cellZ(r), d = Math.hypot(x, z);
  if (hookPhase(t)) { const w = 0.5 + 0.5 * Math.sin(d * 1.15 - t * 3.6); return lit(CYAN, 0.28 + 0.55 * w * w); }
  let g: V3 = SLATE;
  // the geniuses' work
  const idx = (r % LANE_ROWS) * NG + c, n = Math.floor(cpuCount(t));
  if (idx < n) g = lit(AMBER, 0.7); else if (idx === n && t > T.work && t < T.turn) g = HOT;
  // the chatbot types: every word makes the whole grid blink
  if (t > T.chatbot && t < ws(35) - 0.1) { const k = (t - (T.chatbot + 0.2)) / 0.45, f = k - Math.floor(k); if (k > 0) g = mixc(g, lit(CYAN, 0.8), 0.7 * bell(f * 0.45 - 0.08 - d * 0.012, 0.16)); }
  // three cells that stand alone
  if (t >= T.nocell - 0.2 && t < T.sixteen) for (let i = 0; i < NEEDY.length; i++) if (NEEDY[i][0] === c && NEEDY[i][1] === r) { const u = t - needyAt(i); g = mixc(g, lit(CYAN, 1.0), clamp(0.35 + 0.5 * bell(u - 0.1, 0.35)) * (u > -0.1 ? 1 : 0.3)); if (u > 0 && u < 0.25) g = mixc(g, HOT, 0.8 * (1 - u / 0.25)); }
  // the single beat
  const f = t - flashAt(c, r);
  if (f > 0) { const u = clamp(f / 0.5); g = mixc(HOT, lit(CYAN, 1.0 + 0.12 * Math.sin(t * 4 + d * 0.7)), smooth(u)); if (f < 0.1) g = lit(HOT, 1.5); }
  return g;
};

// ---------- instanced tiles with a per-cell emissive colour ----------
const patch = (m: THREE.MeshStandardMaterial, attr: string) => {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 ${attr};\nvarying vec3 vEm;`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvEm = ${attr};`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vEm;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vEm;');
  };
  m.customProgramCacheKey = () => 'em' + attr;
  return m;
};
type TF = { mesh: THREE.InstancedMesh; em: THREE.InstancedBufferAttribute };
const FIELDS = new Map<string, TF>();
const tileField = (key: string, n: number, pitch: number, h: number): TF => {
  let f = FIELDS.get(key); if (f) return f;
  const geo = new THREE.BoxGeometry(pitch * 0.9, h, pitch * 0.9);
  const em = new THREE.InstancedBufferAttribute(new Float32Array(n * n * 3), 3); em.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aEm', em);
  const mat = patch(new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.32, metalness: 0.25, envMapIntensity: 1.2 }), 'aEm');
  const mesh = new THREE.InstancedMesh(geo, mat, n * n), o = new THREE.Object3D(), c = new THREE.Color();
  for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) { o.position.set((q - (n - 1) / 2) * pitch, h / 2, (r - (n - 1) / 2) * pitch); o.updateMatrix(); mesh.setMatrixAt(r * n + q, o.matrix); mesh.setColorAt(r * n + q, c.set('#5662B8').offsetHSL(0, 0, (rnd(r * n + q) - 0.5) * 0.04)); }
  mesh.receiveShadow = true; mesh.frustumCulled = false;
  f = { mesh, em }; FIELDS.set(key, f); return f;
};
const Cells: React.FC<{ t: number }> = ({ t }) => {
  const f = tileField('hall', NG, PITCH, 0.07);
  const a = f.em.array as Float32Array;
  for (let r = 0; r < NG; r++) for (let c = 0; c < NG; c++) { const g = cellGlow(c, r, t), i = (r * NG + c) * 3; a[i] = g[0]; a[i + 1] = g[1]; a[i + 2] = g[2]; }
  f.em.needsUpdate = true;
  return <primitive object={f.mesh} />;
};
// the printed numbers on the cells: one 16 x 16 pattern, repeated
const numTex = () => ct('cellnums', 1024, 1024, (g, r) => {
  g.clearRect(0, 0, 1024, 1024); g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = r() < 0.5 ? String(Math.floor(r() * 90 + 10)) : (r() * 9).toFixed(1); g.fillStyle = 'rgba(205,218,255,0.78)'; g.font = `900 ${v.length > 2 ? 24 : 32}px Inter, "Open Sans", sans-serif`; g.fillText(v, x * 64 + 30, y * 64 + 34); }
}, { repeat: [NG / 16, NG / 16] });
const Numbers: React.FC = () => {
  const m = useMemo(() => new THREE.MeshBasicMaterial({ map: numTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, opacity: 0.9 }), []);
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0725, 0]} material={m} renderOrder={1} userData={{ auditSkip: true }}><planeGeometry args={[GW * 0.9 + PITCH * 0.1, GW * 0.9 + PITCH * 0.1]} /></mesh>;
};

// ---------- the workers: 16,384 small robots, one on every cell ----------
type BF = { body: THREE.InstancedMesh; head: THREE.InstancedMesh; visor: THREE.InstancedMesh; vem: THREE.InstancedBufferAttribute; key: string };
let BOTS: BF | null = null;
const bots = (): BF => {
  if (BOTS) return BOTS;
  const n = NG * NG;
  const body = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.052, 0.062, 0.12, 8, 1), flat('#2E8F9A', 0.45, 0.15), n);
  const head = new THREE.InstancedMesh(new THREE.SphereGeometry(0.056, 8, 6), flat('#ECE8F6', 0.4), n);
  const vg = new THREE.CylinderGeometry(0.0575, 0.0575, 0.02, 8, 1, true), vem = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); vem.setUsage(THREE.DynamicDrawUsage); vg.setAttribute('aVem', vem);
  const visor = new THREE.InstancedMesh(vg, patch(new THREE.MeshStandardMaterial({ color: '#10163A', roughness: 0.3, metalness: 0.3, side: THREE.DoubleSide }), 'aVem'), n);
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) body.setColorAt(i, c.set('#FFFFFF').offsetHSL((rnd(i) - 0.5) * 0.03, 0, (rnd(i + 9) - 0.5) * 0.08));
  for (const m of [body, head, visor]) { m.frustumCulled = false; m.receiveShadow = true; }
  return (BOTS = { body, head, visor, vem, key: '' });
};
const BO = new THREE.Object3D();
const Workers: React.FC<{ t: number }> = ({ t }) => {
  const b = bots();
  const rising = t > T.sixteen - 0.2 && t < T.sixteen + 1.6, flashing = t > T.flash - 0.1 && t < T.beat + 1.2;
  const key = rising || flashing ? 'live' + t : hookPhase(t) ? 'hook' : 'still';
  const on = workersUp(t) && (t < T.sixteen - 0.2 ? hookPhase(t) : true);
  b.body.visible = b.head.visible = b.visor.visible = on;
  if (!on) return <>{[b.body, b.head, b.visor].map((m, i) => <primitive key={i} object={m} />)}</>;
  const va = b.vem.array as Float32Array, hook = hookPhase(t);
  if (key !== b.key || key.startsWith('live') || hook) {
    b.key = key;
    for (let r = 0; r < NG; r++) for (let c = 0; c < NG; c++) {
      const i = r * NG + c, hero = c === 72 && r === 88;
      const s = hook ? 1 : smooth((t - riseAt(c, r)) / 0.4);
      const sc = hero || (Math.abs(c - 72) <= 2 && r > 88 && r <= 96) ? 0 : s * 1.4;   // the worker we film has a little clearing in front of it
      BO.position.set(cellX(c), 0.07 + 0.06 * sc, cellZ(r)); BO.scale.set(sc, sc, sc); BO.rotation.set(0, 0, 0); BO.updateMatrix(); b.body.setMatrixAt(i, BO.matrix);
      BO.position.y = 0.07 + 0.12 * sc + 0.056 * sc; BO.updateMatrix(); b.head.setMatrixAt(i, BO.matrix);
      BO.position.y = 0.07 + 0.12 * sc + 0.056 * sc; BO.updateMatrix(); b.visor.setMatrixAt(i, BO.matrix);
      const g = botEye(c, r, t, hook); va[i * 3] = g[0]; va[i * 3 + 1] = g[1]; va[i * 3 + 2] = g[2];
    }
    b.body.instanceMatrix.needsUpdate = b.head.instanceMatrix.needsUpdate = b.visor.instanceMatrix.needsUpdate = true; b.vem.needsUpdate = true;
  }
  return <>{[b.body, b.head, b.visor].map((m, i) => <primitive key={i} object={m} />)}</>;
};
// the glow of a worker's visor: cyan, white on the beat
const botEye = (c: number, r: number, t: number, hook: boolean): V3 => {
  if (hook) { const d = Math.hypot(cellX(c), cellZ(r)); return lit(CYAN, 0.9 + 0.9 * Math.max(0, Math.sin(d * 1.15 - t * 3.6))); }
  const f = t - flashAt(c, r);
  if (f > 0 && f < 0.5) return lit(HOT, 1.6 * (1 - f / 0.5) + 0.6);
  return lit(CYAN, f > 0 ? 1.1 : 0.7);
};
// the one worker we meet up close: more parts, a "x" on the chest
const chestTex = () => txt('botx', 128, 128, '#1B2A5A', [['×', 110, 64, '#7FF0FF']]);
export const HeroBot: React.FC<{ t: number; p?: V3; s?: number; face?: number }> = ({ t, p, s = 1, face = 0 }) => {
  const sc = s * 1.4 * smooth((t - riseAt(72, 88)) / 0.4);
  const body = flat('#2E8F9A', 0.4, 0.2), white = flat('#ECE8F6', 0.35), dark = flat('#10163A', 0.3, 0.3);
  const f = t - flashAt(72, 88), eye = f > 0 && f < 0.5 ? 3.5 : 1.4;
  const eyeM = useMemo(() => glow('#7FF0FF', 1), []); eyeM.emissiveIntensity = eye * 2;
  if (sc < 0.01) return null;
  const q: V3 = p ?? [HERO[0], 0.07, HERO[1]];
  return (
    <group position={q} scale={sc} rotation={[0, face, 0]}>
      <Cy p={[0, 0.07, 0]} a={0.062} b={0.052} h={0.12} m={body} n={16} />
      <mesh position={[0, 0.075, 0.0585]} material={tm('botxM', chestTex(), { noBump: true, rough: 0.4, emissive: '#ffffff', emi: 0.9, emiMap: true })}><planeGeometry args={[0.058, 0.058]} /></mesh>
      <mesh position={[0, 0.176, 0]} material={white} castShadow><sphereGeometry args={[0.056, 20, 14]} /></mesh>
      <mesh position={[0, 0.176, 0]} material={dark}><cylinderGeometry args={[0.0575, 0.0575, 0.026, 20, 1, true]} /></mesh>
      {[-0.02, 0.02].map((x) => <mesh key={x} position={[x, 0.178, 0.0555]} material={eyeM} scale={[1, 1.3, 0.4]}><sphereGeometry args={[0.0085, 10, 8]} /></mesh>)}
      <Cy p={[0, 0.245, 0]} a={0.004} h={0.05} m={dark} n={6} /><mesh position={[0, 0.275, 0]} material={eyeM}><sphereGeometry args={[0.0105, 10, 8]} /></mesh>
      {[-1, 1].map((sd) => <group key={sd}><mesh position={[sd * 0.071, 0.085, 0.01]} rotation={[0, 0, sd * 0.25]} material={body} castShadow><capsuleGeometry args={[0.014, 0.06, 4, 8]} /></mesh><mesh position={[sd * 0.084, 0.045, 0.012]} material={dark}><sphereGeometry args={[0.017, 10, 8]} /></mesh>
        <Bx p={[sd * 0.027, -0.005, 0.012]} s={[0.034, 0.016, 0.06]} m={dark} e={0.004} /></group>)}
      <Pool p={[0, -0.06, 0]} w={0.24} d={0.24} />
    </group>
  );
};

// ---------- the geniuses' desks, and the beams to the cell each one is on ----------
const Desk: React.FC<{ k: number; t: number }> = ({ k, t }) => {
  const z = laneZ(k), wood = pm('wood_floor', '#4A3C7A', [1, 1], { rough: 0.45 }), steel = flat('#7A80AA', 0.4, 0.5);
  const mon = useMemo(() => glow('#FFC060', 1.1), []);
  const working = t > T.work && t < T.turn;
  return (
    <group position={[GEN_X - 1.15, 0, z]}>
      <Bx p={[0, 0.48, 0]} s={[0.95, 0.96, 1.7]} m={wood} e={0.03} />
      <Bx p={[-0.05, 1.0, 0]} s={[0.9, 0.05, 1.8]} m={flat('#2A2C58', 0.35, 0.3)} e={0.01} />
      <Bx p={[-0.12, 1.28, 0.0]} s={[0.05, 0.5, 0.78]} m={flat('#14162E', 0.4, 0.4)} e={0.01} />
      <mesh position={[-0.093, 1.28, 0]} rotation={[0, -Math.PI / 2, 0]} material={mon}><planeGeometry args={[0.68, 0.4]} /></mesh>
      <Cy p={[0.14, 1.05, -0.62]} a={0.02} h={0.1} m={steel} n={8} /><Cy p={[0.14, 1.2, -0.62]} a={0.012} h={0.2} m={steel} n={6} />
      <Mug p={[0.2, 1.03, 0.55]} col={['#E85C3A', '#4FB8C8', '#F2C230', '#E8E0F0'][k % 4]} r={k} />
      <Pool p={[0, 0, 0]} w={1.9} d={2.7} />
      {working && <pointLight position={[0.4, 1.4, 0]} intensity={0} />}
    </group>
  );
};
let BEAM_M: THREE.MeshBasicMaterial | null = null;
const Cursors: React.FC<{ t: number }> = ({ t }) => {
  if (!(t > T.work && t < T.sixteen + 0.5)) return null;
  const n = Math.floor(cpuCount(t)), c = n % NG, rr = Math.floor(n / NG), fade = t < T.turn ? 1 : 0.0;
  if (!fade) return null;
  void BEAM_M;
  return (
    <group>
      {Array.from({ length: LANES }, (_, k) => {
        const tx = cellX(c), tz = cellZ(k * LANE_ROWS + rr), from: V3 = [GEN_X + 0.55, 1.12, laneZ(k)], to: V3 = [tx, 0.1, tz];
        return <group key={k}><Beam from={from} to={to} w={0.035} col="#FFB84A" o={0.4} /><sprite position={[tx, 0.22, tz]} scale={[0.9, 0.9, 1]} renderOrder={6} userData={{ auditSkip: true }}><spriteMaterial map={glowTex()} color="#FFC060" transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} fog={false} /></sprite></group>;
      })}
    </group>
  );
};

// ---------- signs ----------
const bannerTex = (key: string, label: string, seed: number, col: string) => ct('ban_' + key, 768, 768, (g, r) => {
  g.fillStyle = '#14163A'; g.fillRect(0, 0, 768, 768); g.strokeStyle = col; g.lineWidth = 14; g.strokeRect(14, 14, 740, 740);
  g.fillStyle = col; g.font = '900 120px Inter, "Open Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, 384, 100);
  g.font = '800 62px Inter, "Open Sans", sans-serif'; for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) { g.fillStyle = r() < 0.2 ? col : '#C8D4FF'; g.fillText(String(Math.floor(r() * 90 + 10 + seed)), 100 + x * 114, 240 + y * 88); }
});
const stepsTex = (t: number) => {
  const left = stepsLeft(t), mode = t < T.sixteen - 0.1 ? 'CPU' : 'GPU', flashed = t >= T.beat;
  return liveTex('steps' + mode + left, 1024, 384, (g) => {
    g.fillStyle = '#12123A'; g.fillRect(0, 0, 1024, 384); g.strokeStyle = mode === 'CPU' ? '#FFB84A' : '#52E8FF'; g.lineWidth = 12; g.strokeRect(10, 10, 1004, 364);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = mode === 'CPU' ? '#FFB84A' : '#52E8FF'; g.font = '900 64px Inter, "Open Sans", sans-serif';
    g.fillText(mode === 'CPU' ? '8 GENIUSES' : '16,384 WORKERS', 512, 80); g.fillStyle = '#C8D4FF'; g.font = '800 54px Inter, "Open Sans", sans-serif'; g.fillText('STEPS LEFT', 512, 160);
    g.fillStyle = flashed ? '#7FF0FF' : '#FFFFFF'; g.font = '900 150px Inter, "Open Sans", sans-serif'; g.fillText(left.toLocaleString('en-US'), 512, 280);
  });
};
const WORDS = ['The', 'cat', 'sat', 'on', 'the', 'mat'];
const chatTex = (t: number) => {
  const k = t < T.chatbot + 0.2 ? 0 : Math.min(WORDS.length, Math.floor((t - (T.chatbot + 0.2)) / 0.45) + 1);
  return liveTex('chat' + k, 1536, 832, (g) => {
    g.fillStyle = '#17163F'; g.fillRect(0, 0, 1536, 832); g.fillStyle = '#26245C'; g.fillRect(0, 0, 1536, 110);
    g.fillStyle = '#C8D4FF'; g.font = '900 52px Inter, "Open Sans", sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('CHATBOT', 60, 56);
    g.fillStyle = '#3A4A9A'; g.beginPath(); g.roundRect(60, 160, 900, 150, 40); g.fill(); g.fillStyle = '#FFFFFF'; g.font = '800 64px Inter, "Open Sans", sans-serif'; g.fillText('Write me a story', 110, 236);
    g.fillStyle = '#1F6A7A'; g.beginPath(); g.roundRect(200, 360, 1280, 190, 40); g.fill(); g.fillStyle = '#7FF0FF'; g.font = '900 96px Inter, "Open Sans", sans-serif'; g.fillText(WORDS.slice(0, k).join(' ') + (k < 6 ? ' ▌' : ''), 250, 455);
    g.fillStyle = '#FFB84A'; g.font = '900 60px Inter, "Open Sans", sans-serif'; g.textAlign = 'center'; g.fillText('EVERY WORD = BILLIONS OF MULTIPLICATIONS', 768, 690);
  });
};
const Panel: React.FC<{ p: V3; w: number; h: number; tex: THREE.Texture; k: string; r?: V3; emi?: number }> = ({ p, w, h, tex, k, r = [0, 0, 0], emi = 0.9 }) => (
  <mesh position={p} rotation={r} material={tm('pan_' + k, tex, { color: '#000000', emissive: '#ffffff', emi, emiMap: true, noBump: true, rough: 0.4 })}><planeGeometry args={[w, h]} /></mesh>
);
const tagTex = () => txt('needs', 512, 160, '#12123A', [['NEEDS:', 54, 48, '#C8D4FF'], ['NOTHING', 70, 112, '#7FF0FF']]);

export const hallLights = (t: number) => {
  const g = gridLevel(t), amberBias = t < T.flash && !hookPhase(t) ? 0.7 : 0.0;
  const col = amberBias > 0 ? '#E8A860' : '#6AE8FF';
  const morning = todOf(shotNo(t)) === 'morning';
  return [
    { pos: [GEN_X + 2.6, 7.8, 0] as V3, col: morning ? '#FFD0A0' : '#FFD9A0', cardCol: '#FFF1D6', i: morning ? 720 : 560, rim: 1.2 },
    { pos: [0, 3.4, 3] as V3, col, i: 180 + 1200 * g, rim: 1.0 },
    { pos: [17, 9, 17] as V3, col: '#8A98FF', i: 160, rim: 0 },
  ];
};

export const Hall: React.FC<{ t: number; cam: V3 }> = ({ t, cam }) => {
  const floor = pm('concrete', '#4A4A92', [16, 16], { rough: 0.38 }), wall = pm('concrete', '#6A68AE', [14, 3], { rough: 0.7 }), steel = flat('#7A80AA', 0.4, 0.55), dark = flat('#262850', 0.5, 0.3);
  const morning = todOf(shotNo(t)) === 'morning';
  const strip = useMemo<Inst[]>(() => { const L: Inst[] = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) L.push({ p: [-20 + i * 8, 13.6, -20 + j * 10], s: [0.5, 0.12, 6], c: '#FFE6B0' }); return L; }, []);
  const stripM = useMemo(() => glow('#FFD890', 4), []);
  const winM = useMemo(() => tm('hallwin', ct('hallwin', 256, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#3A4AA8'); gr.addColorStop(0.6, '#7A5AB8'); gr.addColorStop(1, '#E8906A'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }), { color: '#000000', emissive: '#ffffff', emi: morning ? 1.7 : 0.9, emiMap: true, noBump: true, rough: 0.5 }), [morning]);
  const stepsT = stepsTex(t), chatT = chatTex(t);
  const A = useMemo(() => bannerTex('A', 'A', 0, '#FFB84A'), []), B = useMemo(() => bannerTex('B', 'B', 20, '#52E8FF'), []);
  const glyph = useMemo(() => txt('xglyph', 256, 256, null, [['×', 230, 128, '#FFFFFF']]), []);
  const tag = tagTex();
  const needy = t >= T.nocell - 0.2 && t < T.sixteen;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={floor}><planeGeometry args={[70, 70]} /></mesh>
      {/* the back wall, the side walls, the front wall and the ceiling */}
      <mesh position={[0, 7, -26]} receiveShadow material={wall}><planeGeometry args={[60, 14]} /></mesh>
      <mesh position={[0, 7, 26]} rotation={[0, Math.PI, 0]} receiveShadow material={wall}><planeGeometry args={[60, 14]} /></mesh>
      <mesh position={[-26, 7, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow material={wall}><planeGeometry args={[60, 14]} /></mesh>
      <mesh position={[26, 7, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow material={wall}><planeGeometry args={[60, 14]} /></mesh>
      <mesh position={[0, 14, 0]} rotation={[Math.PI / 2, 0, 0]} material={flat('#3A3C74', 0.7)}><planeGeometry args={[60, 60]} /></mesh>
      {Array.from({ length: 7 }, (_, i) => <Bx key={'tr' + i} p={[-24 + i * 8, 13.5, 0]} s={[0.5, 0.9, 52]} m={steel} e={0.04} />)}
      {Array.from({ length: 6 }, (_, i) => <Bx key={'tx' + i} p={[0, 13.4, -22 + i * 8.6]} s={[52, 0.7, 0.45]} m={steel} e={0.04} />)}
      <Boxes list={strip} m={stripM} ns />
      {/* columns and tall windows along both side walls */}
      {Array.from({ length: 8 }, (_, i) => [-1, 1].map((sd) => <Bx key={'co' + i + sd} p={[sd * 25.4, 7, -21 + i * 6]} s={[1.2, 14, 1.2]} m={pm('concrete', '#8A88C8', [1, 4])} e={0.05} />))}
      {Array.from({ length: 7 }, (_, i) => [-1, 1].map((sd) => <mesh key={'wn' + i + sd} position={[sd * 25.9, 7, -18 + i * 6]} rotation={[0, -sd * Math.PI / 2, 0]} material={winM}><planeGeometry args={[3.8, 9]} /></mesh>))}
      {morning && [-1, 1].map((sd) => <Beam key={'bm' + sd} from={[sd * 25.4, 11, -6]} to={[sd * 9, 0.2, 2]} w={5} col="#FFC890" o={0.3} />)}
      {/* the grid: a steel frame, the lane lines, the cells, the printed numbers */}
      {[-1, 1].map((sd) => <Bx key={'fx' + sd} p={[sd * (GW / 2 + 0.12), 0.07, 0]} s={[0.24, 0.14, GW + 0.5]} m={steel} e={0.02} />)}
      {[-1, 1].map((sd) => <Bx key={'fz' + sd} p={[0, 0.07, sd * (GW / 2 + 0.12)]} s={[GW + 0.5, 0.14, 0.24]} m={steel} e={0.02} />)}
      {Array.from({ length: LANES - 1 }, (_, k) => <Bx key={'ln' + k} p={[0, 0.045, cellZ((k + 1) * LANE_ROWS - 0.5)]} s={[GW, 0.012, 0.03]} m={flat('#FFB84A', 0.5, 0, { emissive: '#FFB84A', emi: 1.4 })} e={0.002} ns />)}
      <Cells t={t} />
      <Numbers />
      <Workers t={t} />
      <HeroBot t={t} />
      <Cursors t={t} />
      {Array.from({ length: LANES }, (_, k) => <Desk key={k} k={k} t={t} />)}
      {/* floor cables from each desk to the grid */}
      {Array.from({ length: LANES }, (_, k) => <Bx key={'cb' + k} p={[GEN_X + 0.4, 0.02, laneZ(k) + 0.55]} s={[GEN_X * -1 - GW / 2 - 0.2 + 0.4 - 1.0, 0.03, 0.05]} r={[0, 0, 0]} m={dark} e={0.01} ns />)}
      {/* the two grids to multiply, and the step counter */}
      <Panel p={[-8, 4.4, -15.6]} w={5.4} h={5.4} tex={A} k="A" /><Panel p={[8, 4.4, -15.6]} w={5.4} h={5.4} tex={B} k="B" />
      <mesh position={[0, 3.0, -15.6]} material={tm('xg', glyph, { color: '#000000', emissive: '#ffffff', emi: 1.4, emiMap: true, noBump: true, transparent: true, alpha: 0.05 })}><planeGeometry args={[2.2, 2.2]} /></mesh>
      {[-8, 8].map((x) => <group key={x}><Bx p={[x - 2.5, 1.6, -15.9]} s={[0.2, 3.2, 0.2]} m={steel} e={0.02} /><Bx p={[x + 2.5, 1.6, -15.9]} s={[0.2, 3.2, 0.2]} m={steel} e={0.02} /><Pool p={[x, 0, -15.8]} w={7} d={1.8} /></group>)}
      <Panel p={[0, 9.0, -25.4]} w={13.6} h={7.36} tex={chatT} k={'chat'} emi={0.85} />
      <Panel p={[13.2, 3.4, -9.5]} w={7.2} h={2.7} tex={stepsT} k={'steps'} r={[0, -Math.PI / 2 + 0.55, 0]} emi={0.95} />
      <Bx p={[13.2, 6.8, -9.5]} s={[0.1, 3.2, 0.1]} m={steel} e={0.01} />
      {needy && NEEDY.map(([c, r], i) => <group key={i}><mesh position={[cellX(c), 0.55, cellZ(r)]} material={tm('tagM', tag, { color: '#000000', emissive: '#ffffff', emi: 0.9, emiMap: true, noBump: true, rough: 0.5 })} scale={[1, 1, 1]}><planeGeometry args={[0.62, 0.19]} /></mesh>
        <Beam from={[cellX(c), 0.45, cellZ(r)]} to={[cellX(c), 0.08, cellZ(r)]} w={0.04} col="#7FF0FF" o={0.5} /></group>)}
      <Motes t={t} c={[0, 5, 0]} r={[16, 5, 16]} n={110} col="#CFE0FF" o={0.4} s={0.06} />
      <sprite position={[0, 2.4, 0]} scale={[26, 4, 1]} renderOrder={-3} userData={{ auditSkip: true }}><spriteMaterial map={glowTex()} color={t >= T.flash ? '#52E8FF' : '#6A78FF'} transparent opacity={0.25 + 0.45 * gridLevel(t)} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} fog={false} /></sprite>
    </group>
  );
};
void lerp;
