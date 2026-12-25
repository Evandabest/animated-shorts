// node tools/dump_cues.mjs -> voice/build/<project>/<run>/cues.json: the cuts, word anchors and length from src/cues.ts, for tools/mix.py.
// Run it again after any change to words.json or the cuts, so the sound follows the picture.
import { buildSync } from 'esbuild';
import fs from 'node:fs';
import { workDir, buildDir, mk } from './paths.mjs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
buildSync({ entryPoints: ['src/cues.ts'], bundle: true, format: 'esm', platform: 'node', outfile: path.join(mk(workDir), '_cues.mjs'), loader: { '.json': 'json' }, logLevel: 'error' });
const C = await import(pathToFileURL(path.join(workDir, '_cues.mjs')).href + '?' + Date.now());
fs.writeFileSync(path.join(mk(buildDir), 'cues.json'), JSON.stringify({ duration: C.DURATION, fps: C.FPS, cuts: C.CUTS(), anchors: C.T, bangs: C.BANGS(), todOf: C.CUTS().map((_, i) => C.todOf(i + 1)) }, null, 1));
console.log('cuts', C.CUTS().map((x) => x.toFixed(2)).join(' '), ' duration', C.DURATION);
