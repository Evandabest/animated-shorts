// Shared parts: CC0 photo plates (Poly Haven), the material shorthand, box/cylinder helpers, signs, and props that appear in several sets.
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { staticFile } from 'remotion';
import { ct } from './tex2';
import { tm } from './tex3';
import { V3 } from './cues';
export const PLATES = ['asphalt', 'brick', 'cabinet', 'concrete', 'grass', 'painted_plaster_wall', 'roof', 'sand', 'siding', 'tiles', 'wood_floor'] as const;
type Plate = (typeof PLATES)[number];
const PT = new Map<string, THREE.Texture>();
// every plate is loaded before the canvas mounts (Video.tsx), so no frame is drawn without its textures
export const platesReady = () => Promise.all(PLATES.map(async (p) => { if (PT.has(p)) return; const t = await new THREE.TextureLoader().loadAsync(staticFile(`plates/${p}.jpg`)); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; PT.set(p, t); }));
// mean brightness of a plate (0-1), so each one is lifted to the same level whatever its exposure
const MEAN = new Map<string, number>();
const mean = (p: Plate) => { let v = MEAN.get(p); if (v === undefined) { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d')!; g.drawImage(PT.get(p)!.image as CanvasImageSource, 0, 0, 16, 16); const d = g.getImageData(0, 0, 16, 16).data; v = 0; for (let i = 0; i < d.length; i += 4) v += (d[i] + d[i + 1] + d[i + 2]) / 765 / 256; MEAN.set(p, v); } return v; };
const lifted = (p: Plate) => ct('lift_' + p, 1024, 1024, (g) => { g.filter = `brightness(${Math.max(1, 0.6 / mean(p))}) saturate(0.8)`; g.drawImage(PT.get(p)!.image as CanvasImageSource, 0, 0, 1024, 1024); }, { repeat: [1, 1] });
export const pm = (p: Plate, color: string, rep: [number, number], o: Parameters<typeof tm>[2] = {}) => tm('pl_' + p + color + rep.join('x'), lifted(p), { color, rep, bump: 2.5, rough: 0.85, ...o });
// a plate tinted to a bright paint: the plate's own colour is lifted to grey first, so the paint colour stays strong
const greyed = (p: Plate, k: number) => ct('grey_' + p + k, 1024, 1024, (g) => { g.filter = `grayscale(1) brightness(${(0.46 * k) / mean(p)}) contrast(0.75)`; g.drawImage(PT.get(p)!.image as CanvasImageSource, 0, 0, 1024, 1024); }, { repeat: [1, 1] });
export const paint = (p: Plate, color: string, rep: [number, number], k = 1.7, o: Parameters<typeof tm>[2] = {}) => tm('pt_' + p + color + rep.join('x'), greyed(p, k), { color, rep, bump: 2.2, rough: 0.8, ...o });
export const flat = (color: string, rough = 0.6, metal = 0, o: Parameters<typeof tm>[2] = {}) => tm('flat', null, { color, rough, metal, ...o });
export const glow = (color: string, emi: number) => tm('glow', null, { color: '#000000', emissive: color, emi, rough: 1 });
const RB = new Map<string, THREE.BufferGeometry>();
const rbox = (s: V3, r: number) => { const k = s.join() + r; let g = RB.get(k); if (!g) { g = r > 0 ? new RoundedBoxGeometry(s[0], s[1], s[2], 2, Math.min(r, Math.min(...s) * 0.49)) : new THREE.BoxGeometry(...s); RB.set(k, g); } return g; };
type P = { p: V3; m: THREE.Material; r?: V3; ns?: boolean; name?: string };
export const Bx: React.FC<P & { s: V3; e?: number }> = ({ p, s, m, r = [0, 0, 0], e = 0.012, ns, name }) => <mesh name={name} geometry={rbox(s, e)} material={m} position={p} rotation={r} castShadow={!ns} receiveShadow />;
export const Cy: React.FC<P & { a: number; b?: number; h: number; n?: number }> = ({ p, a, b, h, m, r = [0, 0, 0], n = 24, ns, name }) => <mesh name={name} material={m} position={p} rotation={r} castShadow={!ns} receiveShadow><cylinderGeometry args={[b ?? a, a, h, n]} /></mesh>;
export const Sp: React.FC<P & { a: number; s?: V3 }> = ({ p, a, m, s = [1, 1, 1], ns }) => <mesh material={m} position={p} scale={s} castShadow={!ns} receiveShadow><sphereGeometry args={[a, 20, 14]} /></mesh>;
export const Tube: React.FC<{ pts: V3[]; a: number; m: THREE.Material; n?: number; ns?: boolean }> = ({ pts, a, m, n = 40, ns }) => { const g = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), n, a, 10), [JSON.stringify(pts)]); return <mesh geometry={g} material={m} castShadow={!ns} receiveShadow />; };
// dark contact pool under a grounded prop
const poolTex = () => ct('pool', 128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,0.9)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
let PM: THREE.MeshBasicMaterial | null = null;
export const Pool: React.FC<{ p: V3; w: number; d: number }> = ({ p, w, d }) => { PM ??= new THREE.MeshBasicMaterial({ map: poolTex(), color: '#1A0E38', transparent: true, opacity: 0.7, depthWrite: false }); return <mesh position={[p[0], p[1] + 0.008, p[2]]} rotation={[-Math.PI / 2, 0, 0]} material={PM} renderOrder={1} userData={{ auditSkip: true }}><planeGeometry args={[w, d]} /></mesh>; };
// text textures: [text, size, y, colour?, align?]
export type Ln = [string, number, number, string?, CanvasTextAlign?];
export const txt = (key: string, w: number, h: number, bg: string | null, lines: Ln[], extra?: (g: CanvasRenderingContext2D) => void) => ct('txt_' + key, w, h, (g) => {
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  extra?.(g);
  for (const [s, z, y, c, al] of lines) { g.fillStyle = c ?? '#1A1420'; g.font = `900 ${z}px Inter, "Open Sans", sans-serif`; g.textAlign = al ?? 'center'; g.textBaseline = 'middle'; g.fillText(s, al === 'left' ? w * 0.07 : w / 2, y, w * 0.9); }
});
export const Sign: React.FC<{ p: V3; w: number; h: number; tex: THREE.Texture; k: string; r?: V3; emi?: number; alpha?: boolean }> = ({ p, w, h, tex, k, r = [0, 0, 0], emi, alpha }) => {
  const m = emi ? tm('sg_' + k, tex, { color: '#000000', emissive: '#ffffff', emi, emiMap: true, noBump: true, rough: 0.4, transparent: !!alpha, alpha: alpha ? 0.05 : 0 }) : tm('sg_' + k, tex, { noBump: true, rough: 0.6, alpha: alpha ? 0.3 : 0 });
  return <mesh material={m} position={p} rotation={r} receiveShadow><planeGeometry args={[w, h]} /></mesh>;
};
// ---------- the router: case, vents, four status lights, two antennas, ports, a sticker
export const Router: React.FC<{ p: V3; r?: V3; s?: number; led: string }> = ({ p, r = [0, 0, 0], s = 1, led }) => {
  const body = flat('#23232E', 0.45), dk = flat('#101018', 0.6), port = flat('#E8C24A', 0.4, 0.3);
  return (
    <group position={p} rotation={r} scale={s}>
      <Bx p={[0, 0, 0]} s={[0.3, 0.055, 0.19]} m={body} e={0.02} /><Bx p={[0, 0.029, -0.01]} s={[0.27, 0.006, 0.15]} m={flat('#34343F', 0.35)} e={0.003} />
      {Array.from({ length: 9 }, (_, i) => <Bx key={i} p={[-0.1 + i * 0.025, 0.033, -0.03]} s={[0.008, 0.004, 0.08]} m={dk} e={0.001} ns />)}
      {Array.from({ length: 5 }, (_, i) => <mesh key={i} position={[-0.08 + i * 0.04, 0.008, 0.097]} material={glow(led, led === '#FF2A1E' ? (i === 2 ? 22 : 1.5) : 12)}><boxGeometry args={[0.018, 0.01, 0.006]} /></mesh>)}
      {[-0.125, 0.125].map((x) => <group key={x} position={[x, 0.01, -0.1]} rotation={[0, 0, -x * 1.6]}><Cy p={[0, 0.02, 0]} a={0.012} h={0.03} m={dk} n={10} /><Bx p={[0, 0.13, 0]} s={[0.02, 0.2, 0.012]} m={body} e={0.005} /></group>)}
      {[-0.06, -0.02, 0.02, 0.06].map((x) => <Bx key={x} p={[x, 0, -0.095]} s={[0.026, 0.022, 0.01]} m={port} e={0.002} ns />)}
    </group>
  );
};
// ---------- a gable-top milk carton with a label on both faces
const milkTex = () => txt('milk', 256, 384, '#F8F6F0', [['MILK', 76, 120, '#1E5FB4'], ['WHOLE', 34, 178, '#1E5FB4'], ['1 L', 34, 336, '#FFFFFF']], (g) => { g.fillStyle = '#2C7AD0'; g.beginPath(); g.moveTo(0, 270); g.quadraticCurveTo(70, 210, 140, 260); g.quadraticCurveTo(200, 300, 256, 240); g.lineTo(256, 384); g.lineTo(0, 384); g.fill(); });
let GB: THREE.BufferGeometry | null = null;
const gable = () => { if (GB) return GB; const s = new THREE.Shape(); s.moveTo(-0.048, 0); s.lineTo(0, 0.055); s.lineTo(0.048, 0); s.closePath(); GB = new THREE.ExtrudeGeometry(s, { depth: 0.096, bevelEnabled: false }); GB.translate(0, 0, -0.048); return GB; };
export const Milk: React.FC<{ p: V3; r?: number; s?: number }> = ({ p, r = 0, s = 1 }) => { const side = tm('milkSide', milkTex(), { noBump: true, rough: 0.5 }), wh = flat('#F8F6F0', 0.5); return (
  <group position={p} rotation={[0, r, 0]} scale={s}><mesh position={[0, 0.1, 0]} material={[side, side, wh, wh, side, side]} castShadow receiveShadow><boxGeometry args={[0.096, 0.2, 0.096]} /></mesh><mesh geometry={gable()} rotation={[0, Math.PI / 2, 0]} position={[0, 0.2, 0]} material={wh} castShadow /><Bx p={[0, 0.265, 0]} s={[0.096, 0.03, 0.008]} m={flat('#2C7AD0')} e={0.002} /></group>); };
// ---------- a phone, screen out
export const Phone: React.FC<{ p: V3; r?: V3; s?: number; tex: THREE.Texture; k: string; emi?: number }> = ({ p, r = [0, 0, 0], s = 1, tex, k, emi = 1.1 }) => <group position={p} rotation={r} scale={s}><Bx p={[0, 0, 0]} s={[0.084, 0.174, 0.01]} m={flat('#15151D', 0.3, 0.4)} e={0.008} /><Sign p={[0, 0, 0.0062]} w={0.076} h={0.164} tex={tex} k={k} emi={emi} /></group>;
export const Mug: React.FC<{ p: V3; col?: string; r?: number }> = ({ p, col = '#E85C3A', r = 0 }) => <group position={p} rotation={[0, r, 0]}><Cy p={[0, 0.05, 0]} a={0.042} h={0.1} m={flat(col, 0.35)} /><Cy p={[0, 0.099, 0]} a={0.036} h={0.004} m={flat('#3A2014', 0.2)} ns /><mesh material={flat(col, 0.35)} position={[0.048, 0.05, 0]} castShadow><torusGeometry args={[0.025, 0.008, 8, 16]} /></mesh></group>;
export const PlantPot: React.FC<{ p: V3; s?: number; seed?: number }> = ({ p, s = 1, seed = 1 }) => <group position={p} scale={s}><Cy p={[0, 0.08, 0]} a={0.07} b={0.095} h={0.16} m={paint('concrete', '#D87A4E', [1, 1])} />{Array.from({ length: 16 }, (_, i) => { const a = i * 2.4 + seed, l = 0.16 + ((i * 37) % 10) * 0.014; return <mesh key={i} position={[Math.cos(a) * 0.05, 0.16 + l * 0.45, Math.sin(a) * 0.05]} rotation={[Math.sin(a) * 0.6, -a, -Math.cos(a) * 0.15 - 0.4]} material={flat(i % 2 ? '#3E8A4A' : '#5AA84E', 0.6)} castShadow scale={[0.22, 1, 0.05]}><sphereGeometry args={[l * 0.62, 8, 8]} /></mesh>; })}</group>;
export { tm, ct };
// many small lit boxes (or any geometry) in one draw call
export type Inst = { p: V3; s: V3; c: string; r?: number };
export const Boxes: React.FC<{ list: Inst[]; m: THREE.Material; ns?: boolean; geo?: THREE.BufferGeometry }> = ({ list, m, ns, geo }) => {
  const im = useMemo(() => { const q = new THREE.InstancedMesh(geo ?? new THREE.BoxGeometry(1, 1, 1), m, list.length), o = new THREE.Object3D(), c = new THREE.Color(); list.forEach((b, i) => { o.position.set(...b.p); o.scale.set(...b.s); o.rotation.set(0, b.r ?? 0, 0); o.updateMatrix(); q.setMatrixAt(i, o.matrix); q.setColorAt(i, c.set(b.c)); }); q.castShadow = !ns; q.receiveShadow = true; q.frustumCulled = false; return q; }, [list, m]);
  return <primitive object={im} />;
};
