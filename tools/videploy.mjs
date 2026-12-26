// Writes the request videploy needs for a finished video. It only writes the file; nothing is sent or uploaded.
//   node tools/videploy.mjs [project] [run]    one video (default: project.json)
//   node tools/videploy.mjs --all              every project that has a films/<project>/publish.json
//   --dry-run                                  adds "dryRun": true to the request
// Input:  films/<project>/publish.json   { "title", "description", "tags": [], "thumbnail"?, "video"? }
//         thumbnail and video are file names, only needed to override the picks below.
// Output: out/<project>/<run>/videploy.json
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { root, project as curProject, run as curRun } from './paths.mjs';

const version = (s) => (s.match(/(\d+)(?:\.(\d+))?$/) || []).slice(1).map((n) => Number(n || 0));
const byVersion = (a, b) => { const [x, y] = [version(a), version(b)]; return x[0] - y[0] || x[1] - y[1]; };
const renders = (dir) => fs.readdirSync(dir).filter((f) => /_v\d+(\.\d+)?\.mp4$/.test(f))
  .sort((a, b) => byVersion(a.slice(0, -4), b.slice(0, -4)));

function latestRun(project) {
  const dir = path.join(root, 'out', project);
  const runs = fs.readdirSync(dir).filter((r) => /^v\d+(\[.*\])?$/.test(r) && renders(path.join(dir, r)).length)
    .sort((a, b) => parseInt(a.slice(1), 10) - parseInt(b.slice(1), 10));
  if (!runs.length) throw new Error('no rendered run');
  return runs.at(-1);
}

// The description with its hashtags on the line below.
const caption = ({ description, tags }) => [description, (tags || []).map((t) => `#${t}`).join(' ')].filter(Boolean).join('\n');

function check({ title, description, tags }) {
  const bad = [];
  if (!title || [...title].length > 100) bad.push('title must be 1 to 100 characters');
  if (/[<>]/.test(`${title}${description}`)) bad.push('YouTube rejects < and > in titles and descriptions');
  if (!description) bad.push('description is empty (it is the Instagram caption)');
  // Instagram allows five hashtags.
  if (!Array.isArray(tags) || tags.length > 5 || tags.some((t) => !/^[\p{L}\p{N}_]+$/u.test(t)))
    bad.push('tags must be up to 5 words without spaces or #');
  if (caption({ description: description || '', tags: Array.isArray(tags) ? tags : [] }).length > 2200) bad.push('caption is over 2200 characters');
  if (bad.length) throw new Error(bad.join('; '));
}

function build(project, run, dryRun) {
  const metaFile = path.join(root, 'films', project, 'publish.json');
  if (!fs.existsSync(metaFile)) throw new Error(`missing ${path.relative(root, metaFile)}`);
  const meta = JSON.parse(fs.readFileSync(metaFile, 'utf8'));
  check(meta);

  const runDir = path.join(root, 'out', project, run ?? latestRun(project));
  const name = meta.video ?? renders(runDir).at(-1);
  const video = name && path.join(runDir, name);
  if (!video || !fs.existsSync(video)) throw new Error(`no render in ${path.relative(root, runDir)}`);

  let thumbnail = path.join(runDir, 'thumbnail', meta.thumbnail ?? 'cover_vertical.png');
  if (!fs.existsSync(thumbnail)) throw new Error(`missing cover ${path.relative(root, thumbnail)}`);
  if (!/\.jpe?g$/i.test(thumbnail)) {
    // The platforms take JPEG covers, and YouTube caps them at 2 MB.
    const jpg = path.join(runDir, 'videploy_thumb.jpg');
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', thumbnail, '-q:v', '3', jpg]);
    thumbnail = jpg;
  }
  if (fs.statSync(thumbnail).size > 2 * 1024 * 1024) throw new Error(`cover over 2 MB: ${path.relative(root, thumbnail)}`);

  const request = {
    video, platforms: ['youtube', 'instagram'],
    title: meta.title, description: meta.description, tags: meta.tags,
    completedDescription: caption(meta), thumbnail,
    visibility: 'public', madeForKids: false, ...(dryRun && { dryRun: true }),
  };
  const out = path.join(runDir, 'videploy.json');
  fs.writeFileSync(out, JSON.stringify(request, null, 2) + '\n');
  return out;
}

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const [project = curProject, run = project === curProject ? curRun : undefined] = args.filter((a) => !a.startsWith('--'));
const jobs = args.includes('--all')
  ? fs.readdirSync(path.join(root, 'films')).filter((p) => fs.existsSync(path.join(root, 'films', p, 'publish.json'))).map((p) => [p])
  : [[project, run]];
let failed = 0;
for (const [p, r] of jobs) {
  try { console.log(path.relative(root, build(p, r, dryRun))); }
  catch (e) { failed++; console.error(`${p}: ${e.message}`); }
}
if (jobs.length > 1) console.log(`${jobs.length - failed} written, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
