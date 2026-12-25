// Small shared pieces for the tunnel sets: painted steel, a light halo and a lettered plate.
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { V3 } from './cues';
import { Bx, Sign, txt, tm, flat } from './kit';
import { gunTex } from './tex3';
import { glowTex } from './props';

export const steel = (c = '#8C929E') => tm('en_st' + c, gunTex('en' + c, c), { rough: 0.42, metal: 0.55, bump: 1.5 });
export const Halo: React.FC<{ p: V3; s: number; col: string; o?: number }> = ({ p, s, col, o = 0.6 }) => {
  const m = useMemo(() => new THREE.SpriteMaterial({ map: glowTex(), color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), [col]);
  m.opacity = o;
  return <sprite position={p} scale={[s, s, 1]} material={m} userData={{ auditSkip: true }} />;
};
const signTex = (key: string, w: number, h: number, bg: string, ink: string, lines: [string, number, number][]) => txt('pl_' + key, w, h, bg, lines.map(([s, z, y]) => [s, z, y, ink]), (g) => { g.strokeStyle = ink; g.lineWidth = 12; g.strokeRect(10, 10, w - 20, h - 20); });
export const Plate: React.FC<{ p: V3; w: number; h: number; k: string; bg?: string; ink?: string; lines: [string, number, number][]; emi?: number }> = ({ p, w, h, k, bg = '#F4EAD0', ink = '#2A2438', lines, emi = 0.45 }) =>
  <group position={p}><Bx p={[0, 0, -0.035]} s={[w + 0.08, h + 0.08, 0.06]} m={flat('#23222E', 0.5, 0.4)} /><Sign p={[0, 0, 0]} w={w} h={h} tex={signTex(k, Math.round(w * 300), Math.round(h * 300), bg, ink, lines)} k={k} emi={emi} /></group>;

// the cutting wheel, seen from the front: rim, spokes, scraper teeth and disc cutters, turning about its own axis
export const CutWheel: React.FC<{ p: V3; r: number; a: number }> = ({ p, r, a }) => {
  const body = steel('#C9762E'), rim = steel('#8E93A8'), tooth = steel('#E4E8F0'), dk = flat('#2A2436', 0.7, 0.2), PI = Math.PI;
  return (
    <group position={p}>
      <group rotation={[0, 0, -a]}>
        <mesh material={dk} position={[0, 0, -0.34]} rotation={[PI / 2, 0, 0]} castShadow receiveShadow><cylinderGeometry args={[r * 0.97, r * 0.97, 0.2, 56]} /></mesh>
        <mesh material={rim} castShadow receiveShadow><torusGeometry args={[r * 0.96, r * 0.065, 14, 72]} /></mesh>
        <mesh material={rim} castShadow><torusGeometry args={[r * 0.55, r * 0.03, 10, 56]} /></mesh>
        {[0, 1, 2, 3, 4, 5].map((i) => <group key={i} rotation={[0, 0, (i * PI) / 3]}>
          <Bx p={[0, r * 0.52, 0]} s={[r * 0.2, r * 0.86, r * 0.13]} m={body} e={0.04} />
          {[0.3, 0.46, 0.62, 0.78].map((u) => <group key={u}>{[-1, 1].map((s) => <Bx key={s} p={[s * r * 0.11, r * u, r * 0.09]} s={[r * 0.05, r * 0.09, r * 0.09]} r={[0, 0, s * 0.25]} m={tooth} e={0.01} />)}
            <mesh material={tooth} position={[0, r * (u + 0.04), r * 0.09]} rotation={[0, PI / 2, 0]} castShadow><cylinderGeometry args={[r * 0.055, r * 0.055, r * 0.035, 20]} /></mesh></group>)}
          <group rotation={[0, 0, PI / 6]}><Bx p={[0, r * 0.76, -0.1]} s={[r * 0.07, r * 0.4, r * 0.06]} m={body} e={0.02} /></group>
          {[0.14, 0.9].map((u) => <mesh key={u} material={tooth} position={[0, r * u, r * 0.075]}><sphereGeometry args={[r * 0.02, 8, 6]} /></mesh>)}
        </group>)}
        {Array.from({ length: 36 }, (_, i) => <group key={i} rotation={[0, 0, (i * PI) / 18]}><Bx p={[0, r * 0.99, r * 0.04]} s={[r * 0.06, r * 0.07, r * 0.09]} m={tooth} e={0.008} /></group>)}
        <mesh material={body} position={[0, 0, r * 0.08]} rotation={[PI / 2, 0, 0]} castShadow><cylinderGeometry args={[r * 0.19, r * 0.22, r * 0.14, 32]} /></mesh>
        <mesh material={tooth} position={[0, 0, r * 0.19]} rotation={[PI / 2, 0, 0]} castShadow><coneGeometry args={[r * 0.09, r * 0.13, 20]} /></mesh>
      </group>
    </group>
  );
};
