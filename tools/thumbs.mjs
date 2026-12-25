// node tools/thumbs.mjs <project> <name>=<out.jpg>...  -> renders posed thumbnail shots, without captions.
// <name> is "-" for films/<project>/thumb.ts, else <name> for thumb_<name>.ts. One bundle serves them all.
// The source is src/ for the film named in project.json, films/<project>/src for any other. It is copied to a
// temporary folder, where the film's camera, cast and lights are wrapped so that the shot can change them.
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition, openBrowser } from '@remotion/renderer';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const P = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [project, ...jobs] = process.argv.slice(2);
const F = path.join(P, 'films', project);
const current = JSON.parse(fs.readFileSync(path.join(P, 'project.json'))).project;
const src = current === project ? path.join(P, 'src') : path.join(F, 'src');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'thumb-'));
let browser;
try {
  fs.cpSync(src, path.join(W, 'src'), { recursive: true });
  fs.mkdirSync(path.join(W, 'public'));
  fs.cpSync(path.join(P, 'public/plates'), path.join(W, 'public/plates'), { recursive: true });
  if (fs.existsSync(path.join(P, 'public/concrete.jpg'))) fs.copyFileSync(path.join(P, 'public/concrete.jpg'), path.join(W, 'public/concrete.jpg'));
  for (const f of ['package.json', 'tsconfig.json']) fs.copyFileSync(path.join(P, f), path.join(W, f));
  fs.symlinkSync(path.join(P, 'node_modules'), path.join(W, 'node_modules'));
  fs.copyFileSync(path.join(P, 'tools/thumb_pose.ts'), path.join(W, 'src/thumbpose.ts'));
  const shots = jobs.map((job, i) => {
    const [name, out] = job.split('=');
    const file = path.join(F, name === '-' ? 'thumb.ts' : `thumb_${name}.ts`);
    const text = fs.readFileSync(file, 'utf8');
    const frame = text.match(/frame:\s*(\d+)/);
    if (!frame) throw new Error(`No frame in ${file}`);
    fs.writeFileSync(path.join(W, `src/thumb${i}.ts`), text.replace(/from '[^']*thumb_pose'/g, "from './thumbpose'"));
    return { frame: Number(frame[1]), out: path.resolve(out) };
  });
  fs.writeFileSync(path.join(W, 'src/thumb.ts'),
    shots.map((_, i) => `import { SHOT as S${i} } from './thumb${i}';`).join('\n') +
    `\nconst ALL: any[] = [${shots.map((_, i) => 'S' + i)}];\nexport const shotAt = (t: number): any => ALL.find((s) => s.frame === Math.round(t * 30)) ?? ALL[0];\n`);
  const edit = (file, from, to, extra) => {
    const at = path.join(W, 'src', file), text = fs.readFileSync(at, 'utf8');
    if (!from.test(text)) return false;
    fs.writeFileSync(at, `import { shotAt } from './thumb';\n` + text.replace(from, to) + '\n' + extra + '\n');
    return true;
  };
  if (!edit('cues.ts', /^export const camAt = /m, 'const filmCamAt = ',
    `export const camAt = (t: number) => { const c = filmCamAt(t), s = shotAt(t); return typeof s.cam === 'function' ? s.cam(c) : { ...c, ...s.cam }; };`)) throw new Error('This film has no camAt to replace.');
  edit('cues.ts', /^export const palette = /m, 'const filmPalette = ', `export const palette = (t: number): Pal => ({ ...filmPalette(t), ...shotAt(t).pal });`);
  if (!edit('cast.ts', /^export function castAt\(/m, 'function filmCastAt(',
    `import { camAt as shotCam } from './cues';\nexport const castAt = (t: number, cam: V3): Actor[] => shotAt(t).cast(filmCastAt(t, cam), shotCam(t), filmCastAt);`)) throw new Error('This film has no castAt to replace.');

  const serveUrl = await bundle({ entryPoint: path.join(W, 'src/index.ts'), rootDir: W, publicDir: path.join(W, 'public'), outDir: path.join(W, 'bundle') });
  const chromiumOptions = { gl: 'angle' }, inputProps = { noCaptions: true, noAudio: true };
  browser = await openBrowser('chrome', { chromiumOptions });
  const composition = await selectComposition({ serveUrl, id: 'Film', inputProps, puppeteerInstance: browser, chromiumOptions });
  for (const s of shots) {
    fs.mkdirSync(path.dirname(s.out), { recursive: true });
    await renderStill({ serveUrl, composition, frame: s.frame, output: s.out, imageFormat: 'jpeg', jpegQuality: 95, inputProps, chromiumOptions, puppeteerInstance: browser, timeoutInMilliseconds: 120000 });
    console.log(s.out);
  }
} finally {
  await browser?.close({ silent: true });
  fs.rmSync(W, { recursive: true, force: true });
}
