# How the audio for a short is made

This is the process used for "What If the Internet Disappeared for 24 Hours?" on 2026-12-18. Everything it needs is in this folder; the tools are in `engines/`.

Order matters: **the voice comes first**, the word timings come from the voice, the picture is cut to the word timings, and the music and effects are placed from the picture.

```
script.json -> Vocalize (speech, then Zhongli) -> trim and join -> word timings -> shots
                                                        |                           |
                                                        v                           v
                                                   clean voice  ------>  mix  <- cut and camera times
```

## The short version

Run these from this folder:

```bash
tools/audio.sh voice              # speak every line in one request
tools/audio.sh voice --lines      # or one request per line
tools/audio.sh voice cash greg    # or redo only these lines
tools/audio.sh time               # trim, join, time every word
tools/audio.sh mix                # music, effects and voice together
```

To use another voice: `MODEL=name SPEAKER=en-US-AndrewNeural PITCH=0 tools/audio.sh voice`, with the model saved as `voice/models/name.pth`.

The rest of this page explains what each step does.

## 1. Write the script as short lines

`voice/<project>/script.json` holds one entry per line: `[id, text, speed %]`. This film has 18 lines, at speeds from 0 to +18.

- Spell numbers out ("eight a.m.", "four thousand dollars") so they are read correctly.
- Keep each line to one thought. A bad line can then be redone alone.
- Use faster speeds for jokes and slower ones for the turn and the ending.

## 2. Generate the lines

`tools/audio.sh voice` starts Vocalize on port 8011, sends it the script, and stops it at the end. If it fails, look in `server.log` in the run's build folder.

Vocalize does two things per line: Microsoft's Edge-TTS speaks the text, then the Zhongli model (`voice/models/zhongli.pth`) converts that speech on this Mac. The first part needs the internet and sends the script text to Microsoft.

The whole script is one `POST /tts/batch`: Vocalize speaks each line, then trims, levels and joins them (step 3) and returns the joined take plus each line. They are saved as `voice/build/<project>/<run>/voice_tight.wav` and `zh/<id>.wav`. It also returns `manifest.json`, where each line landed in the take.

The alternative is one `POST /tts` per line: `--lines` for the whole script, or line ids to redo only those. Either way the script is then joined again with the same stitching, so `voice_tight.wav` and `manifest.json` come out as they would from a batch. Per line, Edge-TTS is retried up to 5 times and there is no Kokoro fallback, so one film never mixes two speakers. If the earlier take was Kokoro, redo the whole script.

| Setting | Value | What it does |
|---|---|---|
| `voice` | `en-US-AndrewNeural` | The speaker underneath; sets pacing and intonation |
| `model` | `zhongli` | The voice it is converted to |
| `pitch` | `-2` | Semitones down |
| `protect` | `0.33` | Protects breaths and consonants in the conversion |
| `tts_rate` | from the script | Speed of that line |

Everything else is left at Vocalize's defaults.

## 3. Trim, join and time every word

Steps 1-4 run inside Vocalize (`engines/vocalize/vocalize/stitch.py`). `tools/audio.sh time` reads where each line landed from `manifest.json` and runs step 5:

1. Trims silence from both ends of each line.
2. Shortens long pauses inside a line to 0.12 s (0.16-0.22 s for a few lines that need room).
3. Brings every line to the same level.
4. Joins them with hand-set gaps: 0.1-0.2 s normally, about 0.3 s before a turn. These are in `voice/<project>/timing.json`, by line id. **A new script needs its own `timing.json`, or the step stops with an error.**
5. Runs the aligner (`engines/align_worker.py`) to find when each word starts and ends.

It writes `voice/build/<project>/<run>/voice_tight.wav` and `src/words.json`, and prints the pace. Aim for 200-230 words a minute (this film: 226). It also lists words the aligner was unsure of; check those captions by eye.

Captions and shot cuts both read `src/words.json`. If any line changes, rerun this step and everything after it.

## 4. Check the words

```bash
HF_HUB_OFFLINE=1 ~/.cache/watch/whisperx-venv/bin/python -P tools/transcribe.py voice/build/<project>/<run>/voice_tight.wav
```

This check is the one step that uses something outside this folder: the speech recognition installed with the `watch` skill.

Compare the printed text with the script. Sound-alikes are fine ("for 112" for "four hundred and twelve"). A missing or wrong word means redoing that line.

## 5. Build the mix

Once the shots are cut, `tools/audio.sh mix` reads the cut times, key words and fast camera moves from `src/cues.ts`, then writes `public/mix.wav` and, in `voice/build/<project>/<run>/`, `mix.wav`, `stems/`, `cues.json` and `cam_moves.json`.

| Layer | Where it comes from | Level before the final balance |
|---|---|---|
| Voice | `voice_tight.wav`, low rumble removed, light 1.5:1 compression | -14 LUFS |
| Music | Music-box notes (celesta, glockenspiel, plucks) from the earshot bank; chords chosen per scene | -32 LUFS |
| Effects | earshot bank sounds on exact words, a soft swish on cuts, a whoosh on each fast camera move | -32 LUFS |
| Background | Made in code: fridge hum, engine, birds, crickets, fire, underwater rumble, switched per place | -40 LUFS |

Music, effects and background are then set together at **16.5 LU under the voice**. The result goes through a limiter and is adjusted until it measures -14 LUFS.

**Riding the voice level.** The generated voice is very even, and the mix first measured a loudness range of 1.3 LU. Less compression alone only reached 1.6. The fix was to turn the voice up and down by section: quieter for "nothing is broken" and the sea floor, fuller for the jokes. This is the `ride` line in `mix.py`. At full strength it overshot to 4.0, so it is scaled by 0.55, which gave 2.6.

The music, effect times and `ride` points in `mix.py` are written for this film. A new film needs its own.

## 6. Add it to the video and measure

The render picks up `public/mix.wav` by itself. If only the sound changes, swap it in without rendering the picture again:

```bash
ffmpeg -n -i out/<project>/<run>/OLD.mp4 -i public/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -movflags +faststart out/<project>/<run>/NEW.mp4
ffmpeg -hide_banner -nostats -i out/<project>/<run>/NEW.mp4 -vn -af ebur128=peak=true -f null -
```

| Measure | Target | This film |
|---|---|---|
| Loudness | -14 LUFS | -14.0 |
| Loudness range | 1.8-3.5 LU | 2.6 |
| True peak | under -1 dBTP | -2.6 |
| Music and effects under the voice | 15-19 LU | 16.5 |

Then run step 4 again on the finished file, and **listen to it**. No measurement catches an odd reading or a robotic word. Nobody had listened to this film's audio when this was written.

## Before publishing

- Commercial rights to the Zhongli voice are **not confirmed**. It is a model of a game character's voice.
- Using another voice means changing the model and base voice in step 2, then rerunning steps 3 to 6. The word timings move, so the film must be rendered again.
