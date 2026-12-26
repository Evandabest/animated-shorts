# Animated shorts

Vertical animated shorts made in code: flat cartoon characters in lit 3D sets, cut to a generated voice. The repository holds the code only. Film content (`films/`, the voice scripts in `voice/`, notes and briefs) is ignored by git and stays on your machine.

## Companion projects

Two other projects of mine work with this one:

- [Vocalize](https://github.com/Evandabest/Vocalize) turns text and a voice model into speech. It speaks every line of the films here; a copy runs from `engines/vocalize/` (see [AUDIO.md](AUDIO.md)).
- [Videploy](https://github.com/Evandabest/Videploy) is a microservice for publishing one video to several platforms. Requests from here name YouTube and Instagram. `tools/videploy.mjs` writes its request for each finished video. There is no connector yet, so nothing is sent from here.

## Projects and runs

`project.json` names the current project and run (`{ "project": "GPUsAreGoodAtAI", "run": "v1" }`). Override per command: `RUN=v3 tools/audio.sh voice`. Every tool writes into that run's own folders:

| Folder | Holds |
|---|---|
| `out/<project>/<run>/` | Renders, `stills/`, `audit.jsonl`, logs, `_work/` scratch |
| `voice/build/<project>/<run>/` | Spoken lines (`zh/`, `raw/`), `voice_tight.wav`, `stems/`, `mix.wav`, `cues.json`, `cam_moves.json` |
| `voice/<project>/script.json` | The lines to speak, with `timing.json` for the pauses (local, not in git) |

`src/words.json` and `public/mix.wav` are the working copies the Remotion code reads, so they belong to whichever run you built last.

## Run it

```bash
npx remotion studio src/index.ts                  # live preview
node tools/stills.mjs test 100 500 1300           # test frames -> out/<project>/<run>/stills/
tools/audio.sh                                    # lists the audio steps
npx remotion render src/index.ts Film out/<project>/<run>/NAME.mp4 --gl=angle --crf=17 --audio-bitrate=256k
```

Checks: `node tools/run-ts.mjs tools/cam_check.ts`, `node tools/run-ts.mjs tools/overlap_check.ts`, `node tools/audit.mjs`, `node tools/facecheck.mjs you lady`.

## What is where

| Path | What it is |
|---|---|
| `src/cues.ts` | Shots, cuts and cameras |
| `src/cast.ts`, `src/chars.ts` | Acting, and how the characters look |
| `src/grid.tsx`, `layers.tsx` | The sets (the grid hall with its instanced cells and workers; the stack of grids and the IF/ELSE fork) |
| `src/words.json` | When each word is spoken; cuts and captions follow it |
| `voice/` | Per-project `script.json`, plus generated `build/<project>/<run>/` and `models/`; all ignored by git |
| `tools/` | Audio, stills and checks |
| `tools/videploy.mjs` | Writes `videploy.json` for a finished video from `films/<project>/publish.json` (`--all`, `--dry-run`). It sends nothing |
| `engines/` | Copies of Vocalize, the word-timing model and the sound-effect library |
| `AUDIO.md` | How the audio is made |
| `films/<project>/` | Each film's archived source and `*_NOTES.md` (ignored by git) |

Needs Node, ffmpeg, and Python 3.12.10 from pyenv (the tools in `engines/` run on it). The method comes from the "master-animated-shorts" skill; see its `LICENSE.md` before sharing the code.
