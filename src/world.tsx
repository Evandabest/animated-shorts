// Picks the set for the shot, its practical lights, the sky, and puts routers in raised hands.
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { V3, shotNo, setOf, todOf, palette, sunDir, PALS, ws } from './cues';
import { Actor, handWorld } from './cast';
import { skyMaterial } from './nature';
import { Home, homeLights } from './home';
import { Shop, shopLights } from './shop';
import { Street, streetLights } from './street';
import { Sea, CloudGag, seaLights } from './sea';
import { Router } from './kit';
export type Fx = { pos: V3; col: string; cardCol?: string; i: number; rim: number };
export const fxLights = (t: number): Fx[] => { const s = setOf(shotNo(t)); return s === 'home' ? homeLights(t) : s === 'shop' ? shopLights(t) : s === 'sea' ? seaLights(t) : s === 'street' ? streetLights(t) : []; };
const Sky: React.FC<{ t: number; cam: V3 }> = ({ t, cam }) => { const tod = todOf(shotNo(t)); const m = useMemo(() => { const p = PALS[tod]; return skyMaterial({ zen: p.zen, hor: p.hor, sun: sunDir(t), sunCol: p.sun, cover: p.cover, belly: p.belly, off: [3.1, 1.2] }); }, [tod]); return <mesh position={cam} material={m} renderOrder={-10} frustumCulled={false}><sphereGeometry args={[3000, 32, 20]} /></mesh>; };
const Stars: React.FC = () => { const g = useMemo(() => { const p: number[] = []; for (let i = 0; i < 700; i++) { const a = i * 2.399, y = 0.06 + ((i * 0.618) % 1) * 0.9, r = Math.sqrt(1 - y * y); p.push(Math.cos(a) * r * 900, y * 900, Math.sin(a) * r * 900); } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return b; }, []); return <points geometry={g}><pointsMaterial size={3.2} sizeAttenuation={false} color="#E8ECFF" fog={false} toneMapped={false} transparent opacity={0.8} /></points>; };
export const World: React.FC<{ t: number; cam: V3; actors: Actor[] }> = ({ t, cam, actors }) => {
  const n = shotNo(t), s = setOf(n), hands: Record<string, V3> = {};
  for (const a of actors) { hands[a.id + 'L'] = handWorld(a, cam, 'L'); hands[a.id + 'R'] = handWorld(a, cam, 'R'); }
  return (
    <group>
      {(s === 'street' || s === 'sky') && <Sky t={t} cam={cam} />}{todOf(n) === 'night' && <Stars />}
      {s === 'home' && <Home t={t} />}{s === 'shop' && <Shop t={t} hand={hands['you_9L']} />}{s === 'street' && <Street t={t} cam={cam} hands={hands} />}{s === 'sky' && <CloudGag t={t} />}{s === 'sea' && <Sea t={t} />}
      {actors.filter((a) => a.router).map((a) => { const h = hands[a.id + a.router], arm = a.router === 'R' ? a.spec.armR : -a.spec.armL, yaw = Math.atan2(cam[0] - a.pos[0], cam[2] - a.pos[2]), k = a.s ?? 1; return <group key={a.id} position={h} rotation={[0, yaw, 0]} userData={{ auditSkip: true }}><group rotation={[1.15, 0, (arm > 0 ? 2.35 - arm : -2.35 - arm) * 1.2 + (n === 1 ? -0.25 : 0), 'ZXY']} position={[0, 0.07 * k, 0.07]}><Router p={[0, 0, 0]} s={(n === 1 ? 1.35 : 1.25) * k} led={n === 1 && t < ws(4) ? '#3CFF7A' : '#FF2A1E'} /></group></group>; })}
    </group>
  );
};
