// The kitchen. Who lives here: someone who watches a cat video. Lamp over the island is the key light.
import React from 'react';
import * as THREE from 'three';
import { V3, T, shotNo, ws, clamp } from './cues';
import { Bx, Cy, Sp, Tube, Pool, Sign, Phone, Mug, PlantPot, pm, paint, flat, glow, txt, tm, ct } from './kit';
export const LAMP: V3 = [0.42, 2.02, -0.1];
const viewTex = (eve: boolean) => ct('view' + eve, 512, 384, (g, r) => {
  const s = g.createLinearGradient(0, 0, 0, 384); if (eve) { s.addColorStop(0, '#3A3C88'); s.addColorStop(0.6, '#E88858'); } else { s.addColorStop(0, '#6EA8E8'); s.addColorStop(0.7, '#E4F0F4'); } g.fillStyle = s; g.fillRect(0, 0, 512, 384);
  for (let i = 0; i < 40; i++) { g.fillStyle = eve ? ['#3A3858', '#4A4468'][i % 2] : ['#5E9A58', '#7AB066', '#4E8A50'][i % 3]; g.beginPath(); g.arc(r() * 512, 300 + r() * 60, 30 + r() * 30, 0, 7); g.fill(); }
  g.fillStyle = eve ? '#6A4458' : '#D8785A'; g.fillRect(270, 170, 190, 160); g.fillStyle = eve ? '#2E2444' : '#6A4A50'; g.beginPath(); g.moveTo(250, 176); g.lineTo(365, 96); g.lineTo(480, 176); g.fill();
  g.fillStyle = eve ? '#FFD27A' : '#BCD8EC'; g.fillRect(300, 206, 44, 54); g.fillRect(386, 206, 44, 54);
});
const clockTex = () => ct('clock8', 256, 256, (g) => { g.fillStyle = '#FBF8F0'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.fillStyle = '#1A1420'; g.font = '900 34px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 1; i <= 12; i++) g.fillText(String(i), 128 + Math.sin(i * Math.PI / 6) * 98, 128 - Math.cos(i * Math.PI / 6) * 98); const h = (a: number, l: number, w: number) => { g.lineWidth = w; g.lineCap = 'round'; g.strokeStyle = '#1A1420'; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l); g.stroke(); }; h(Math.PI * 4 / 3, 52, 13); h(0.02, 78, 8); });
// the phone's screen: a cat on the very edge of a couch. u 0..1 = the fall (the film's last picture, planted in shot 1)
export const catTex = (u: number) => { const k = Math.round(u * 24); return ct('cat' + k, 512, 1100, (g) => {
  const q = k / 24, W = 512, ink = '#160C0E'; g.lineJoin = g.lineCap = 'round';
  g.fillStyle = '#F2C27A'; g.fillRect(0, 0, W, 1100); g.fillStyle = '#E8AE62'; for (let i = 0; i < 9; i++) g.fillRect(i * 64, 0, 26, 800); g.fillStyle = '#A8643C'; g.fillRect(0, 800, W, 300);
  const R = (x: number, y: number, w: number, h: number, r: number, c: string) => { g.fillStyle = c; g.strokeStyle = ink; g.lineWidth = 10; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.stroke(); };
  R(60, 120, 170, 130, 6, '#FFFFFF'); g.fillStyle = '#5A8AD8'; g.fillRect(74, 134, 142, 102);
  R(-60, 430, 380, 260, 40, '#2F8A90'); R(-60, 600, 400, 170, 30, '#38A0A4'); R(270, 540, 80, 240, 36, '#2F8A90'); R(20, 780, 26, 50, 4, '#5A3420'); R(290, 780, 26, 50, 4, '#5A3420');
  // the cat: sits on the arm, tips over, lands flat on its face
  const tip = Math.min(1, q / 0.3), drop = Math.max(0, (q - 0.3) / 0.5), land = q > 0.8;
  g.save(); g.translate(310 + tip * 45 + Math.min(1, drop) * -55, 470 + (land ? 345 : drop * drop * 345)); g.rotate(tip * 0.5 + Math.min(1, drop) * 1.9 - (land ? 0.82 : 0));
  g.fillStyle = '#F08A2C'; g.strokeStyle = ink; g.lineWidth = 11;
  g.beginPath(); g.moveTo(-50, 50); g.bezierCurveTo(-130, 60, -130, -30, -100, -50); g.lineWidth = 34; g.stroke(); g.strokeStyle = '#F08A2C'; g.lineWidth = 16; g.stroke(); g.strokeStyle = ink; g.lineWidth = 11;
  g.beginPath(); g.ellipse(0, 10, 62, 78, 0, 0, 7); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(-62, -100); g.lineTo(-60, -172); g.lineTo(-18, -142); g.lineTo(18, -142); g.lineTo(60, -172); g.lineTo(62, -100); g.bezierCurveTo(70, -40, -70, -40, -62, -100); g.fill(); g.stroke();
  g.strokeStyle = '#B85A14'; g.lineWidth = 8; for (const x of [-16, 0, 16]) { g.beginPath(); g.moveTo(x, -138); g.lineTo(x, -118); g.stroke(); }
  g.fillStyle = ink; const wide = q > 0.02 && !land;
  for (const x of [-28, 28]) { if (wide) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, -96, 18, 0, 7); g.fill(); g.strokeStyle = ink; g.lineWidth = 5; g.stroke(); g.fillStyle = ink; g.beginPath(); g.arc(x, -96, 6, 0, 7); g.fill(); } else { g.beginPath(); g.ellipse(x, -96, 12, land ? 3 : 9, 0, 0, 7); g.fill(); } }
  g.beginPath(); g.ellipse(0, -74, 8, 6, 0, 0, 7); g.fill(); g.restore();
  if (land) { g.strokeStyle = '#FFFFFF'; g.lineWidth = 9; for (let i = 0; i < 7; i++) { const a = Math.PI + (i / 6) * Math.PI; g.beginPath(); g.moveTo(312 + Math.cos(a) * 125, 850 + Math.sin(a) * 105); g.lineTo(312 + Math.cos(a) * 160, 850 + Math.sin(a) * 140); g.stroke(); } }
  g.fillStyle = 'rgba(10,8,24,0.72)'; g.fillRect(0, 985, W, 115); g.fillStyle = '#fff'; g.font = '900 40px Inter'; g.textAlign = 'left'; g.fillText('cat vs couch', 34, 1038); g.fillStyle = '#8A88A0'; g.fillRect(34, 1062, 444, 10); g.fillStyle = '#FF4A5A'; g.fillRect(34, 1062, 300 + 144 * q, 10);
}); };
const offTex = () => ct('phoneoff', 64, 128, (g) => { g.fillStyle = '#0A0A14'; g.fillRect(0, 0, 64, 128); });
const countTex = (a: string, y: string) => txt('count' + a + y, 760, 520, '#F6F2E4', [['SWITCHES COUNTED', 62, 80, '#2A3A78'], [a, 96, 220, '#C8322A'], ['YEAR ' + y, 110, 400, '#1A1420']], (g) => { g.strokeStyle = '#2A3A78'; g.lineWidth = 16; g.strokeRect(8, 8, 744, 504); });
const jars = ['#D8A040', '#B85A3A', '#7A9A50', '#E8D8B0', '#8A5A3A'];
export const homeLights = (t: number) => { const n = shotNo(t), eve = n === 13; return [{ pos: n === 4 ? [0.5, 2.1, 1.0] as V3 : LAMP, col: '#FFD9A0', cardCol: '#FFF1D6', i: eve ? 3.5 : 6.5, rim: 1.2 }, eve ? { pos: [0.15, 1.35, -0.35] as V3, col: '#8CC4FF', i: t > T.picks + 0.15 ? 1.3 : 0.05, rim: 1 } : { pos: [-0.3, 1.9, -2.6] as V3, col: '#CFE2FF', i: 6, rim: 1 }, { pos: [-1.6, 2.2, 2.4] as V3, col: eve ? '#8A78FF' : '#E8E4FF', i: eve ? 2.5 : 7, rim: 0 }]; };
const Cobweb: React.FC<{ p: V3; s: number; r?: V3 }> = ({ p, s, r = [0, 0, 0] }) => <mesh position={p} rotation={r} material={tm('web', ct('web', 256, 256, (g) => { g.strokeStyle = 'rgba(240,240,255,0.95)'; g.lineWidth = 3; for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 250, Math.sin(a) * 250); g.stroke(); } for (let k = 1; k < 7; k++) { g.beginPath(); for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2, d = k * 38 - (i % 2 ? 10 : 0); i ? g.lineTo(Math.cos(a) * d, Math.sin(a) * d) : g.moveTo(d, 0); } g.stroke(); } }), { transparent: true, noBump: true, side: THREE.DoubleSide })}><planeGeometry args={[s, s]} /></mesh>;
export const Home: React.FC<{ t: number }> = ({ t }) => {
  const n = shotNo(t), eve = n === 13, fall = n === 28 ? clamp((t - T.fall + 0.05) / 0.62) : 0, flatPhone = n === 4;
  const cu = clamp((t - T.count) / (ws(23) - T.count)), secs = Math.floor(19e9 * Math.pow(cu, 6)), year = Math.max(1, Math.round(602 * Math.pow(cu, 6)));
  const cab = paint('cabinet', '#3E7C80', [1, 1]), cabD = paint('cabinet', '#336A70', [1, 1]), top = pm('wood_floor', '#A87C50', [1.2, 0.5], { rough: 0.45 }), brass = flat('#E0B050', 0.3, 0.8), white = flat('#F4F2EC', 0.5);
  const tiles = paint('tiles', '#F4E4C8', [5, 1.2], 1.5, { rough: 0.35 });
  return (
    <group>
      <mesh material={pm('wood_floor', '#F0B888', [3, 3], { rough: 0.35 })} rotation={[-Math.PI / 2, 0, 0]} receiveShadow name="floor"><planeGeometry args={[7, 8]} /></mesh>
      <Bx p={[-1.94, 1.4, -3.15]} s={[2.3, 2.9, 0.1]} m={paint('painted_plaster_wall', '#E8A878', [1.5, 1.5])} e={0} /><Bx p={[1.92, 1.4, -3.15]} s={[2.5, 2.9, 0.1]} m={paint('painted_plaster_wall', '#E8A878', [1.5, 1.5])} e={0} />
      <Bx p={[-0.06, 0.5, -3.15]} s={[1.5, 1.1, 0.1]} m={paint('painted_plaster_wall', '#E8A878', [1, 0.8])} e={0} /><Bx p={[-0.06, 2.6, -3.15]} s={[1.5, 0.55, 0.1]} m={paint('painted_plaster_wall', '#E8A878', [1, 0.4])} e={0} />
      {[-3.05, 3.05].map((x) => <Bx key={x} p={[x, 1.4, 0]} s={[0.1, 2.9, 7]} m={paint('painted_plaster_wall', '#D8906A', [4, 1.5])} e={0} />)}
      <Bx p={[0, 2.8, 0]} s={[6.2, 0.1, 7]} m={paint('painted_plaster_wall', '#F0E0D0', [3, 3])} e={0} /><Bx p={[0, 0.06, -3.08]} s={[6, 0.12, 0.05]} m={white} />
      {/* window: view, frame, mullions, sill, curtains, herbs */}
      <mesh position={[-0.06, 1.7, -3.3]} material={tm('view' + eve, viewTex(eve), { color: '#000000', emissive: '#ffffff', emi: eve ? 1 : 1.25, emiMap: true, noBump: true })}><planeGeometry args={[1.9, 1.45]} /></mesh>
      {[-0.74, -0.06, 0.62].map((x) => <Bx key={x} p={[x, 1.69, -3.09]} s={[0.06, 1.3, 0.08]} m={white} />)}{[1.06, 1.72, 2.33].map((y) => <Bx key={y} p={[-0.06, y, -3.09]} s={[1.46, 0.06, y < 1.1 ? 0.2 : 0.08]} m={white} />)}
      {[-0.86, 0.74].map((x) => <group key={x}>{[0, 1, 2, 3].map((i) => <Cy key={i} p={[x + (i - 1.5) * 0.055, 1.72, -3.02]} a={0.04} h={1.4} m={paint('cabinet', i % 2 ? '#E8C860' : '#F2D878', [1, 3])} n={12} />)}</group>)}<Cy p={[-0.06, 2.44, -3.02]} a={0.014} h={2.1} r={[0, 0, Math.PI / 2]} m={brass} />
      <PlantPot p={[-0.45, 1.09, -3.02]} s={0.8} /><PlantPot p={[0.35, 1.09, -3.02]} s={0.65} seed={3} />
      {/* back counter: doors, drawers, worktop, tiles, tap, kettle, toaster, jars, knife block, upper shelf */}
      <Bx p={[-0.65, 0.46, -2.74]} s={[4.7, 0.84, 0.6]} m={cabD} /><Bx p={[-0.65, 0.9, -2.73]} s={[4.75, 0.05, 0.66]} m={top} /><mesh position={[-1.94, 1.2, -3.09]} material={tiles} receiveShadow><planeGeometry args={[2.2, 0.55]} /></mesh>
      {Array.from({ length: 8 }, (_, i) => <group key={i}><Bx p={[-2.7 + i * 0.58, 0.36, -2.43]} s={[0.54, 0.54, 0.03]} m={cab} /><Bx p={[-2.7 + i * 0.58, 0.36, -2.412]} s={[0.42, 0.42, 0.012]} m={cabD} /><Bx p={[-2.7 + i * 0.58, 0.75, -2.43]} s={[0.54, 0.17, 0.03]} m={cab} /><Cy p={[-2.7 + i * 0.58, 0.75, -2.39]} a={0.012} h={0.13} r={[0, 0, Math.PI / 2]} m={brass} /><Sp p={[-2.48 + i * 0.58, 0.56, -2.4]} a={0.018} m={brass} /></group>)}
      <Tube pts={[[-0.06, 0.92, -2.92], [-0.06, 1.2, -2.92], [-0.06, 1.27, -2.82], [-0.06, 1.18, -2.72]]} a={0.016} m={flat('#D8DCE4', 0.2, 0.9)} />
      <group position={[0.95, 0.925, -2.7]}><Bx p={[0, 0.1, 0]} s={[0.3, 0.18, 0.18]} m={flat('#E8503A', 0.3)} e={0.05} />{[-0.06, 0.06].map((x) => <Bx key={x} p={[x, 0.21, 0]} s={[0.1, 0.1, 0.018]} m={paint('concrete', '#D89A50', [1, 1])} />)}</group>
      <group position={[-1.2, 0.925, -2.72]}><Cy p={[0, 0.1, 0]} a={0.1} b={0.07} h={0.2} m={flat('#D8DCE4', 0.2, 0.85)} /><Sp p={[0, 0.21, 0]} a={0.03} m={flat('#1A1420')} /><mesh position={[0.1, 0.13, 0]} material={flat('#1A1420')}><torusGeometry args={[0.06, 0.012, 8, 16]} /></mesh></group>
      {jars.map((c, i) => <group key={c} position={[-2.65 + i * 0.22, 0.925, -2.8]}><Cy p={[0, 0.08, 0]} a={0.06} h={0.16 + (i % 3) * 0.03} m={flat(c, 0.35)} /><Cy p={[0, 0.18 + (i % 3) * 0.015, 0]} a={0.063} h={0.03} m={pm('wood_floor', '#D8A070', [1, 1])} /></group>)}
      <Bx p={[-1.95, 1.72, -2.97]} s={[1.9, 0.04, 0.26]} m={top} />{[-2.7, -1.25].map((x) => <Bx key={x} p={[x, 1.62, -3.03]} s={[0.03, 0.18, 0.12]} m={brass} />)}
      {Array.from({ length: 6 }, (_, i) => <Mug key={i} p={[-2.75 + i * 0.19, 1.74, -2.96]} col={['#E85C3A', '#F2D878', '#3E7C80', '#F4F2EC', '#8A4A8E', '#5AA84E'][i]} r={i} />)}<PlantPot p={[-1.3, 1.74, -2.96]} s={0.8} seed={5} />
      <group position={[1.32, 2.2, -3.06]}><mesh rotation={[Math.PI / 2, 0, 0]} material={flat('#E8503A', 0.4)} castShadow><cylinderGeometry args={[0.2, 0.2, 0.05, 32]} /></mesh><mesh position={[0, 0, 0.028]} material={tm('clock', clockTex(), { noBump: true })}><circleGeometry args={[0.175, 32]} /></mesh></group>
      {/* fridge with the tally whiteboard, magnets, a drawing */}
      <Pool p={[2.2, 0, -2.6]} w={1.3} d={1.2} /><Bx p={[2.2, 0.98, -2.68]} s={[0.9, 1.92, 0.76]} m={flat('#F0D8A8', 0.3)} e={0.06} /><Bx p={[2.2, 0.62, -2.285]} s={[0.86, 1.14, 0.05]} m={flat('#F6E0B4', 0.3)} e={0.03} /><Bx p={[2.2, 1.57, -2.285]} s={[0.86, 0.68, 0.05]} m={flat('#F6E0B4', 0.3)} e={0.03} />
      <Cy p={[1.84, 0.95, -2.22]} a={0.015} h={0.4} m={flat('#D8DCE4', 0.2, 0.9)} /><Cy p={[1.84, 1.42, -2.22]} a={0.015} h={0.28} m={flat('#D8DCE4', 0.2, 0.9)} />
      <Sign p={[2.1, 0.8, -2.256]} w={0.3} h={0.2} r={[0, 0, 0.06]} tex={txt('kid', 300, 200, '#FFFFFF', [['FEED CAT', 52, 100, '#2A6AD0']])} k="feedcat" /><Sp p={[2.1, 0.89, -2.25]} a={0.016} m={flat('#3E9A4E')} />
      {/* island */}
      <Pool p={[0, 0, -0.2]} w={2.9} d={1.5} /><Bx p={[0, 0.44, -0.2]} s={[2.1, 0.86, 0.62]} m={cabD} />{[-0.78, -0.26, 0.26, 0.78].map((x) => <group key={x}><Bx p={[x, 0.46, 0.12]} s={[0.48, 0.74, 0.03]} m={cab} /><Bx p={[x, 0.46, 0.138]} s={[0.36, 0.6, 0.012]} m={cabD} /><Cy p={[x + 0.18, 0.6, 0.16]} a={0.01} h={0.12} m={brass} /></group>)}<Bx p={[0, 0.9, -0.2]} s={[2.24, 0.05, 0.74]} m={top} />
      {/* on the island */}
      {n !== 13 && n !== 3 && (flatPhone ? <Phone p={[0.1, 0.932, -0.1]} r={[-Math.PI / 2, 0, 0.25]} s={1.9} tex={catTex(0)} k="cat0" emi={0.8} /> : <group position={[0.1, 0.925, -0.12]}><Phone p={[0, 0.185, 0]} r={[-0.14, 0, 0]} s={1.9} tex={catTex(fall)} k={'cat' + Math.round(fall * 24)} emi={0.95} /><Bx p={[0, 0.012, 0]} s={[0.2, 0.024, 0.13]} m={top} /><Bx p={[0, 0.07, -0.06]} s={[0.12, 0.12, 0.03]} r={[-0.2, 0, 0]} m={top} /></group>)}
      {eve && t < T.picks + 0.12 && <Phone p={[0.45, 0.932, 0.0]} r={[-Math.PI / 2, 0, -0.2]} s={1.5} tex={offTex()} k="off" emi={0.1} />}
      {n === 3 && <><group position={[-0.33, 0.925, -0.1]} rotation={[0, 0.05, 0]}><Bx p={[0, 0.2, 0]} s={[0.52, 0.37, 0.03]} m={top} /><Sign p={[0, 0.2, 0.017]} w={0.48} h={0.33} tex={countTex(secs.toLocaleString('en-US'), String(year))} k={'cnt' + secs} /><Bx p={[0, 0.012, 0]} s={[0.4, 0.024, 0.14]} m={top} /></group>
        {year > 60 && <><Cobweb p={[-0.5, 1.24, -0.076]} s={0.12} r={[0, 0.05, -Math.PI / 2]} /><Cobweb p={[0.78, 2.1, -3.0]} s={0.6} r={[0, 0, -Math.PI / 2]} /><Cobweb p={[0.3, 2.02, 0.0]} s={0.3} r={[0, 0, -Math.PI / 2]} /></>}</>}
      <Mug p={[0.95, 0.925, -0.32]} col="#F2D878" r={2} />{n !== 3 && <group position={[-0.98, 0.925, -0.35]}><Cy p={[0, 0.04, 0]} a={0.08} b={0.14} h={0.08} m={flat('#F4F2EC', 0.4)} />{[0, 1, 2, 3].map((i) => <Sp key={i} p={[Math.cos(i * 1.6) * 0.06, 0.11 + (i === 3 ? 0.06 : 0), Math.sin(i * 1.6) * 0.06]} a={0.048} m={flat(i % 2 ? '#E8A030' : '#D8402E', 0.4)} />)}</group>}
      {/* pendant lamp */}
      <Cy p={[LAMP[0], 2.5, LAMP[2]]} a={0.006} h={0.6} m={flat('#1A1420')} ns /><mesh position={[LAMP[0], 2.14, LAMP[2]]} material={flat('#E8503A', 0.35, 0, { side: THREE.DoubleSide })}><cylinderGeometry args={[0.05, 0.19, 0.17, 32, 1, true]} /></mesh><Sp p={[LAMP[0], 2.07, LAMP[2]]} a={0.05} m={glow('#FFD08A', 14)} ns />
      <Bx p={[0.1, 0.012, 1.1]} s={[2.2, 0.02, 1.1]} m={paint('cabinet', '#B8483A', [3, 2])} />
    </group>
  );
};
