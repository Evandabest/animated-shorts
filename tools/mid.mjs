// node tools/mid.mjs [fraction...] -> a frame number per shot at each fraction
import { buildSync } from 'esbuild';
buildSync({ entryPoints: ['src/cues.ts'], bundle: true, format: 'esm', platform: 'node', outfile: 'out/_cues.mjs', loader: { '.json': 'json' }, logLevel: 'error' });
const C = await import('../out/_cues.mjs?' + Date.now()); const c = [...C.CUTS(), C.DURATION];
const fr = process.argv.slice(2).map(Number); console.log(c.slice(0, -1).flatMap((a, i) => fr.map((u) => Math.round((a + u * (c[i + 1] - a)) * 30))).join(' '));
