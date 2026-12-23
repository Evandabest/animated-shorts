// S="5:0.2,8:0.2,8:0.8" node tools/run-ts.mjs tools/shotframes.ts  -> frame numbers at shot:fraction (default: the middle of every shot, or U=fraction for all shots)
import { CUTS, cutOf, FPS } from '../src/cues';
const S = process.env.S;
if (S) console.log(S.split(',').map((x) => { const [n, u] = x.split(':').map(Number); return Math.round((cutOf(n) + u * (cutOf(n + 1) - cutOf(n))) * FPS); }).join(' '));
else { const u = Number(process.env.U ?? 0.5); console.log(CUTS().map((_, i) => Math.round((cutOf(i + 1) + u * (cutOf(i + 2) - cutOf(i + 1))) * FPS)).join(' ')); }
