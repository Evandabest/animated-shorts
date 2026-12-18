// Picks the set for the shot and its practical lights.
import React from 'react';
import { V3, shotNo, setOf } from './cues';
import { Actor } from './cast';
import { Home, homeLights } from './home';
import { PhoneSet, Die, Metal, phoneLights, dieLights, metalLights } from './chip';
import { Fins, Bench, Euv, City, Edge, finLights, benchLights, euvLights, cityLights, edgeLights } from './fab';
export type Fx = { pos: V3; col: string; cardCol?: string; i: number; rim: number };
const L: Record<string, (t: number) => Fx[]> = { home: homeLights, phone: phoneLights, die: dieLights, metal: metalLights, fins: finLights, bench: benchLights, euv: euvLights, city: cityLights, edge: edgeLights };
export const fxLights = (t: number): Fx[] => L[setOf(shotNo(t))](t);
export const World: React.FC<{ t: number; cam: V3; actors: Actor[] }> = ({ t, cam }) => {
  const s = setOf(shotNo(t));
  return <group>{s === 'home' && <Home t={t} />}{s === 'phone' && <PhoneSet t={t} />}{s === 'die' && <Die t={t} />}{s === 'metal' && <Metal t={t} />}{s === 'fins' && <Fins t={t} cam={cam} />}{s === 'bench' && <Bench t={t} />}{s === 'euv' && <Euv t={t} />}{s === 'city' && <City t={t} />}{s === 'edge' && <Edge t={t} />}</group>;
};
