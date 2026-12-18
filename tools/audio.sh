#!/bin/bash
# Every audio step, using only the tools inside this folder. Works from anywhere, and after the folder is moved or renamed.
#   tools/audio.sh voice [line ids]   speak script.json through Vocalize (all lines, or only the ids given)
#   tools/audio.sh time               trim, join and time every word -> voice/build/voice_tight.wav, src/words.json
#   tools/audio.sh mix                music, effects and voice -> public/mix.wav
set -euo pipefail
P=$(cd "$(dirname "$0")/.." && pwd); cd "$P"
VP=$P/engines/vocalize/.venv/bin/python; EP=$P/engines/earshot_env/.venv/bin/python
MODEL=${MODEL:-zhongli}; SPEAKER=${SPEAKER:-en-US-AndrewNeural}; PITCH=${PITCH:--2}
case "${1:-}" in
  voice) shift; mkdir -p voice/build/tmp voice/build/zh
    if curl -s -o /dev/null http://127.0.0.1:8011/health; then echo "Port 8011 is already in use. Stop that server first."; exit 1; fi
    (cd engines/vocalize && VOICES_DIR=$P/voice/models TMP_DIR=$P/voice/build/tmp PYTORCH_ENABLE_MPS_FALLBACK=1 exec .venv/bin/python -m uvicorn vocalize.main:app --host 127.0.0.1 --port 8011) > voice/build/server.log 2>&1 &
    S=$!; trap 'kill $S 2>/dev/null' EXIT
    until curl -sf -o /dev/null http://127.0.0.1:8011/health; do kill -0 $S || { tail voice/build/server.log; exit 1; }; sleep 1; done
    "$VP" tools/vocalize_api.py "$P" "$MODEL" "$SPEAKER" "$PITCH" build/zh "$@" ;;
  time) "$VP" -P tools/build_voice.py "$P" ;;
  mix) node tools/dump_cues.mjs; node tools/camspeed.mjs; "$EP" -P tools/mix.py "$P" ;;
  *) sed -n 2,5p "$0"; exit 1 ;;
esac
