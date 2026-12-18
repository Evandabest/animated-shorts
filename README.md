# Animated shorts

Vertical animated shorts made in code: flat cartoon characters in lit 3D sets, cut to a generated voice. The film here is "What If the Internet Disappeared for 24 Hours?" (53 s, 1080x1920, 30 fps).

The finished film is `out/WhatIfInternetDisappeared/v2/WhatIfInternetDisappeared_Zhongli_v2.mp4`.

## Projects and runs

`project.json` names the current project and run (`{ "project": "WhatIfInternetDisappeared", "run": "v2" }`). Override per command: `RUN=v3 tools/audio.sh voice`. Every tool writes into that run's own folders:

| Folder | Holds |
|---|---|
| `out/<project>/<run>/` | Renders, `stills/`, `audit.jsonl`, logs, `_work/` scratch |
| `voice/build/<project>/<run>/` | Spoken lines (`zh/`, `raw/`), `voice_tight.wav`, `stems/`, `mix.wav`, `cues.json`, `cam_moves.json` |
| `voice/<project>/script.json` | The lines to speak (tracked) |

`src/words.json` and `public/mix.wav` are the working copies the Remotion code reads, so they belong to whichever run you built last.

## Run it

```bash
npx remotion studio src/index.ts                  # live preview
node tools/stills.mjs test 100 500 1300           # test frames -> out/<project>/<run>/stills/
tools/audio.sh                                    # lists the audio steps
npx remotion render src/index.ts Film out/<project>/<run>/NAME.mp4 --gl=angle --crf=17 --audio-bitrate=256k
```

Checks: `node tools/run-ts.mjs tools/cam_check.ts`, `node tools/run-ts.mjs tools/overlap_check.ts`, `node tools/audit.mjs`, `node tools/facecheck.mjs you greg`.

## What is where

| Path | What it is |
|---|---|
| `src/cues.ts` | Shots, cuts and cameras |
| `src/cast.ts`, `src/chars.ts` | Acting, and how the characters look |
| `src/home.tsx`, `shop.tsx`, `street.tsx`, `sea.tsx` | The sets |
| `src/words.json` | When each word is spoken; cuts and captions follow it |
| `voice/` | Per-project `script.json` (tracked); `build/<project>/<run>/` and `models/` are generated and ignored |
| `tools/` | Audio, stills and checks |
| `engines/` | Copies of Vocalize, the word-timing model and the sound-effect library |
| `AUDIO.md` | How the audio is made |
| `WhatIfInternetDisappeared_v2_NOTES.md`, `PRODUCTION_BRIEF.md`, `SETS.md` | Sources, shot list and set notes |

Needs Node, ffmpeg, and Python 3.12.10 from pyenv (the tools in `engines/` run on it). The method comes from the "master-animated-shorts" skill; see its `LICENSE.md` before sharing the code.
