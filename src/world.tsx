// Picks the set for the shot and its practical lights.
import React from 'react';
import { V3, shotNo, setOf } from './cues';
import { Actor } from './cast';
import { Move, moveLights, ForkSet, forkLights, Count, countLights, Dial, dialLights, Room, roomLights } from './quartz';
export type Fx = { pos: V3; col: string; cardCol?: string; i: number; rim: number };
const L: Record<string, (t: number) => Fx[]> = { move: moveLights, fork: forkLights, count: countLights, dial: dialLights, room: roomLights };
const W: Record<string, React.FC<{ t: number }>> = { move: Move, fork: ForkSet, count: Count, dial: Dial, room: Room };
export const fxLights = (t: number): Fx[] => L[setOf(shotNo(t))](t);
export const World: React.FC<{ t: number; cam: V3; actors: Actor[] }> = ({ t }) => { const s = setOf(shotNo(t)), S = W[s]; return <group key={s}><S t={t} /></group>; };
