# How Billions of Transistors Fit Inside Your Phone

The Remotion entry for this film is `src/transistors/index.ts`. The script is in `voice/build/BillionsOfTransistors/v11/script.json`. Camera positions, focus, and apertures are in `Film.tsx`. The production brief and set sheets document the sources and visual decisions.

## Render an existing voice build

From the worktree root, use the repository dependencies and the voice assets for the selected run. ANGLE is the renderer used for the master.

```sh
npx remotion render src/transistors/index.ts BillionsOfTransistors \
  out/BillionsOfTransistors/v11/HowBillionsOfTransistorsFitInsideYourPhone_Zhongli_v11.mp4 \
  --public-dir=voice/build/BillionsOfTransistors/v11/assets \
  --gl=angle --crf=17 --audio-bitrate=256k
```

Use `npx remotion studio src/transistors/index.ts --public-dir=voice/build/BillionsOfTransistors/v11/assets` for an editable preview.

## Rebuild the voice

Initialize `engines/vocalize` using its pinned submodule revision and follow its installation instructions for the runtime and inference models. Place the Zhongli checkpoint at `voice/models/zhongli.pth`. The film’s audio builder needs Python with `edge-tts`, `faster-whisper` and `numpy`, plus FFmpeg.

```sh
python src/transistors/produce_audio.py
engines/vocalize/.venv/bin/python src/transistors/convert_voice.py
python src/transistors/produce_audio.py --converted
```

The first command makes the fresh source-voice takes and speech boundary events. The second applies the Zhongli checkpoint. The final command makes the master audio and updates `timing.json` for the converted read. The original takes, converted takes, clean voice and effects stems remain available under `voice/build/BillionsOfTransistors/v11/`.

## Stills

The review helper renders one midpoint per shot using Chrome on macOS.

```sh
node src/transistors/review.mjs stills
```
