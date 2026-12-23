#!/bin/bash
# Every audio step, using only the tools inside this folder. Works from anywhere, and after the folder is moved or renamed.
#   tools/audio.sh voice              speak script.json through Vocalize as one joined take (/tts/batch), with manifest.json of line positions
#   tools/audio.sh voice --lines      the same result, one request per line (/tts)
#   tools/audio.sh voice id [id ...]  redo only these lines, then join the script again
#   tools/audio.sh time               time every word -> voice/build/<project>/<run>/voice_tight.wav, src/words.json
#   tools/audio.sh mix                music, effects and voice -> public/mix.wav
set -euo pipefail
P=$(cd "$(dirname "$0")/.." && pwd); cd "$P"
eval "$(node tools/paths.mjs --sh)"   # PROJECT RUN OUT_DIR VOICE_DIR BUILD_DIR, from project.json (override: PROJECT=.. RUN=..)
VP=$P/engines/vocalize/.venv/bin/python; EP=$P/engines/earshot_env/.venv/bin/python
MODEL=${MODEL:-zhongli}; SPEAKER=${SPEAKER:-en-US-AndrewNeural}; PITCH=${PITCH:--2}
case "${1:-}" in
  voice) shift; [ -f "$VOICE_DIR/timing.json" ] || { echo "Write $VOICE_DIR/timing.json first (pauses per line; see AUDIO.md)."; exit 1; }; mkdir -p "$BUILD_DIR/tmp" "$BUILD_DIR/zh"
    if curl -s -o /dev/null http://127.0.0.1:8011/health; then echo "Port 8011 is already in use. Stop that server first."; exit 1; fi
    (cd engines/vocalize && VOICES_DIR=$P/voice/models TMP_DIR=$BUILD_DIR/tmp PYTORCH_ENABLE_MPS_FALLBACK=1 exec .venv/bin/python -m uvicorn vocalize.main:app --host 127.0.0.1 --port 8011) > "$BUILD_DIR/server.log" 2>&1 &
    S=$!; trap 'kill $S 2>/dev/null' EXIT
    until curl -sf -o /dev/null http://127.0.0.1:8011/health; do kill -0 $S || { tail "$BUILD_DIR/server.log"; exit 1; }; sleep 1; done
    "$VP" tools/vocalize_api.py "$MODEL" "$SPEAKER" "$PITCH" "$@" ;;
  time) "$VP" -P tools/build_voice.py ;;
  mix) node tools/dump_cues.mjs; node tools/camspeed.mjs; "$EP" -P tools/mix.py ;;
  *) sed -n 2,5p "$0"; exit 1 ;;
esac
