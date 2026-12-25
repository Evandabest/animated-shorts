#!/bin/bash
# Every audio step, using only the tools inside this folder. Works from anywhere, and after the folder is moved or renamed.
#   tools/audio.sh voice [line ids]   speak script.json through Vocalize (all lines, or only the ids given)
#   tools/audio.sh time               trim, join and time every word -> voice/build/<project>/<run>/voice_tight.wav, src/words.json
#   tools/audio.sh mix                music, effects and voice -> public/mix.wav
set -euo pipefail
P=$(cd "$(dirname "$0")/.." && pwd); cd "$P"
eval "$(node tools/paths.mjs --sh)"   # PROJECT RUN OUT_DIR VOICE_DIR BUILD_DIR, from project.json (override: PROJECT=.. RUN=..)
VP=$P/engines/vocalize/.venv/bin/python; EP=$P/engines/earshot_env/.venv/bin/python
MODEL=${MODEL:-zhongli}; SPEAKER=${SPEAKER:-en-US-AndrewNeural}; PITCH=${PITCH:--2}
case "${1:-}" in
  voice) shift; mkdir -p "$BUILD_DIR/tmp" "$BUILD_DIR/zh"
    # other sessions may be running: take a free port of our own (or PORT, if it is free), and never touch a server we did not start
    PORT=$("$VP" -c 'import socket,sys; s=socket.socket(); s.bind(("127.0.0.1",int(sys.argv[1]))); print(s.getsockname()[1])' "${PORT:-0}") || { echo "Port ${PORT:-} is taken. Leave PORT unset to pick a free one."; exit 1; }
    export PORT
    (cd engines/vocalize && VOICES_DIR=$P/voice/models TMP_DIR=$BUILD_DIR/tmp PYTORCH_ENABLE_MPS_FALLBACK=1 exec .venv/bin/python -m uvicorn vocalize.main:app --host 127.0.0.1 --port $PORT) > "$BUILD_DIR/server.log" 2>&1 &
    S=$!; trap 'kill $S 2>/dev/null' EXIT
    until curl -sf -o /dev/null http://127.0.0.1:$PORT/health; do kill -0 $S || { tail "$BUILD_DIR/server.log"; exit 1; }; sleep 1; done
    # the answer must come from our own process, not one that grabbed the port first
    [ "$(lsof -nP -t -iTCP:$PORT -sTCP:LISTEN)" = "$S" ] || { echo "Port $PORT belongs to another process. Run again."; exit 1; }
    "$VP" tools/vocalize_api.py "$MODEL" "$SPEAKER" "$PITCH" "$@" ;;
  time) "$VP" -P tools/build_voice.py ;;
  mix) node tools/dump_cues.mjs; node tools/camspeed.mjs; "$EP" -P tools/mix.py ;;
  *) sed -n 2,5p "$0"; exit 1 ;;
esac
