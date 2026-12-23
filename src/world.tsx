// Picks the set for the shot and its practical lights.
import React from 'react';
import { V3, shotNo, setOf } from './cues';
import { Actor } from './cast';
import { Hall, hallLights } from './grid';
import { Layers, layerLights, Fork, forkLights } from './layers';
export type Fx = { pos: V3; col: string; cardCol?: string; i: number; rim: number };
const L: Record<string, (t: number) => Fx[]> = { hall: hallLights, layers: layerLights, fork: forkLights };
export const fxLights = (t: number): Fx[] => L[setOf(shotNo(t))](t);
export const World: React.FC<{ t: number; cam: V3; actors: Actor[] }> = ({ t, cam }) => {
  const s = setOf(shotNo(t));
  return <group>{s === 'hall' && <Hall t={t} cam={cam} />}{s === 'layers' && <Layers t={t} />}{s === 'fork' && <Fork t={t} />}</group>;
};
