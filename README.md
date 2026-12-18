# Animated shorts

Vertical animated shorts made in code: flat cartoon characters in lit 3D sets, cut to a generated voice. The film here is "What If the Internet Disappeared for 24 Hours?" (53 s, 1080x1920, 30 fps).

The finished film is `out/WhatIfInternetDisappeared_Zhongli_v2.mp4`.

## Run it

```bash
npx remotion studio src/index.ts                  # live preview
node tools/stills.mjs test 100 500 1300           # test frames -> out/stills/
tools/audio.sh                                    # lists the audio steps
npx remotion render src/index.ts Film out/NAME_v3.mp4 --gl=angle --crf=17 --audio-bitrate=256k
```

Checks: `node tools/run-ts.mjs tools/cam_check.ts`, `node tools/run-ts.mjs tools/overlap_check.ts`, `node tools/audit.mjs`, `node tools/facecheck.mjs you greg`.

## What is where

| Path | What it is |
|---|---|
| `src/cues.ts` | Shots, cuts and cameras |
| `src/cast.ts`, `src/chars.ts` | Acting, and how the characters look |
| `src/home.tsx`, `shop.tsx`, `street.tsx`, `sea.tsx` | The sets |
| `src/words.json` | When each word is spoken; cuts and captions follow it |
| `voice/` | Script and cues (tracked); `build/` (spoken lines, stems, mixes) and `models/` are generated and ignored |
| `tools/` | Audio, stills and checks |
| `engines/` | Copies of Vocalize, the word-timing model and the sound-effect library |
| `AUDIO.md` | How the audio is made |
| `WhatIfInternetDisappeared_v2_NOTES.md`, `PRODUCTION_BRIEF.md`, `SETS.md` | Sources, shot list and set notes |

Needs Node, ffmpeg, and Python 3.12.10 from pyenv (the tools in `engines/` run on it). The method comes from the "master-animated-shorts" skill; see its `LICENSE.md` before sharing the code.
