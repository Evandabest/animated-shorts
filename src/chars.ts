// The cast, in the locked look (one body plan, costume changes only). Hero marker: YOU wear a yellow beanie. Nobody else wears yellow on the head.
// The eight geniuses (the CPU's cores) share one marker instead: round glasses, and each a different coat and hair.
import { CharSpec } from './draw';
const BASE = { eyes: 'half', mouth: 'line', brow: 0, armL: 0.3, armR: 0.3, legL: 0.05, legR: -0.05, bendL: 20, bendR: 20 } as const;
export const YOU: CharSpec = { ...BASE, coat: '#2F7F86', trousers: '#3A4468', accent: '#F2B632', outfit: 'oilskin', hat: 'beanie', hatCol: '#F4B62A', headShape: 'bean', headTilt: 0.05, bodyShape: 'bean' };
export const GENIUS: CharSpec[] = [
  { ...BASE, coat: '#7A3A5C', trousers: '#2E2A44', accent: '#F0C8D8', outfit: 'lady', headShape: 'egg', headTilt: 0.05, bodyShape: 'bell', hairStyle: 'bun', hairCol: '#3A2A3A', earrings: true, specs: true },
  { ...BASE, coat: '#3E4A8A', trousers: '#262A44', accent: '#E8E0F0', outfit: 'suit', headShape: 'squircle', headTilt: -0.04, bodyShape: 'barrel', hairStyle: 'slick', hairCol: '#1E1A22', tie: '#D8503A', specs: true },
  { ...BASE, coat: '#6A5A3A', trousers: '#3A3228', accent: '#D8C890', outfit: 'tweed', headShape: 'round', headTilt: 0.06, bodyShape: 'stout', hairStyle: 'swept', hairCol: '#B8B4B8', mustache: true, specs: true },
  { ...BASE, coat: '#2E6A5A', trousers: '#2A3A3E', accent: '#C8F0D8', outfit: 'suit', headShape: 'bean', headTilt: 0.04, bodyShape: 'bean', hairStyle: 'curls', hairCol: '#5A3A28', tie: '#F2C230', specs: true },
  { ...BASE, coat: '#8A4A8E', trousers: '#4A3048', accent: '#F0C8D8', outfit: 'lady', headShape: 'egg', headTilt: -0.05, bodyShape: 'bell', hairStyle: 'curls', hairCol: '#B8B0B8', earrings: true, specs: true },
  { ...BASE, coat: '#8A3A3A', trousers: '#2E2A38', accent: '#F0D0C0', outfit: 'gent', headShape: 'squircle', headTilt: 0.03, bodyShape: 'barrel', hairStyle: 'side', hairCol: '#4A3A2E', specs: true },
  { ...BASE, coat: '#4A6A9A', trousers: '#2A3248', accent: '#D8E8F8', outfit: 'tweed', headShape: 'bean', headTilt: -0.04, bodyShape: 'stout', hairStyle: 'forelock', hairCol: '#2A2A32', specs: true, beard: '#2A2A32' },
  { ...BASE, coat: '#5A4A8A', trousers: '#30284A', accent: '#E8D8F8', outfit: 'suit', headShape: 'round', headTilt: 0.05, bodyShape: 'bell', hairStyle: 'swept', hairCol: '#9A8A8E', tie: '#3A8A8A', specs: true },
];
