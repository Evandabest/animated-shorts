#!/bin/bash
# tools/render_archived.sh <project> <run> [frame]  -> re-renders a film kept in films/<project>, or one still frame of it.
# Works in a temporary copy, so the current film's src/ and public/mix.wav are not touched. Never overwrites an existing render.
set -euo pipefail
P=$(cd "$(dirname "$0")/.." && pwd); N=$1; R=$2; W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
cp -R "$P/films/$N/src" "$W/src"; mkdir "$W/public"; cp -R "$P/public/plates" "$W/public/"; cp "$P/voice/build/$N/$R/mix.wav" "$W/public/mix.wav"
cp "$P/package.json" "$P/tsconfig.json" "$P/remotion.config.ts" "$W/"; ln -s "$P/node_modules" "$W/node_modules"
PROPS=${PROPS:-'{}'}   # input props, e.g. '{"noCaptions":true}'
O=$P/out/$N/$R; mkdir -p "$O"; S=$(date +%Y%m%d_%H%M%S); cd "$W"
if [ -n "${3:-}" ]; then npx remotion still src/index.ts Film "$O/rerender_${3}_$S.jpg" --frame="$3" --props="$PROPS" --gl=angle --log=error >&2; echo "$O/rerender_${3}_$S.jpg"
else npx remotion render src/index.ts Film "$O/${N}_$S.mp4" --gl=angle --crf=17 --audio-bitrate=256k --log=error; echo "$O/${N}_$S.mp4"; fi
