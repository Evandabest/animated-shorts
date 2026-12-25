// The cast, in the locked look (one body plan, costume changes only). Hero marker: the visitor's red beanie.
import { CharSpec } from './draw';
const BASE = { eyes: 'half', mouth: 'line', brow: 0, armL: 0.3, armR: 0.3, legL: 0.05, legR: -0.05, bendL: 20, bendR: 20 } as const;
export const VISITOR: CharSpec = { ...BASE, coat: '#E9A32C', trousers: '#2F3F6E', accent: '#FBE9C0', outfit: 'sport', hat: 'beanie', hatCol: '#D6343C', headShape: 'bean', headTilt: 0.04, bodyShape: 'bean' };
export const TRIMMER: CharSpec = { ...BASE, coat: '#EDEBE4', trousers: '#34506A', accent: '#2E8A86', outfit: 'doctor', glasses: true, hairStyle: 'bun', hairCol: '#5A3420', headShape: 'egg', bodyShape: 'barrel' };
