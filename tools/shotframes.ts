import { CUTS, DURATION, FPS } from '../src/cues';
const c = [...CUTS(), DURATION]; console.log(c.slice(0, -1).map((a, i) => Math.round((a + 0.62 * (c[i + 1] - a)) * FPS)).join(' '));
