// Where one project's run keeps its files. Set in project.json; override per command with PROJECT=... RUN=...
//   out/<project>/<run>/          renders, stills/, audit.jsonl, logs, _work/ (scratch)
//   voice/build/<project>/<run>/  spoken lines (zh/, raw/), voice_tight.wav, stems/, mixes, cues.json, cam_moves.json
//   voice/<project>/script.json   the lines to speak (an input, tracked)
// `node tools/paths.mjs --sh` prints shell exports for tools/audio.sh.
import fs from 'node:fs';
import path from 'node:path';
export const root = path.resolve(import.meta.dirname, '..');
const cfg = JSON.parse(fs.readFileSync(path.join(root, 'project.json'), 'utf8'));
export const project = process.env.PROJECT || cfg.project;
export const run = process.env.RUN || cfg.run;
export const outDir = path.join(root, 'out', project, run);
export const workDir = path.join(outDir, '_work');
export const voiceDir = path.join(root, 'voice', project);
export const buildDir = path.join(root, 'voice', 'build', project, run);
export const mk = (...dirs) => { for (const d of dirs) fs.mkdirSync(d, { recursive: true }); return dirs[0]; };
if (process.argv[2] === '--sh') console.log(Object.entries({ PROJECT: project, RUN: run, OUT_DIR: outDir, VOICE_DIR: voiceDir, BUILD_DIR: buildDir }).map(([k, v]) => `export ${k}=${JSON.stringify(v)}`).join('\n'));
