#!/bin/bash
# tools/render_thumb.sh <project> <out.jpg> [name]  -> renders a posed thumbnail shot without captions, from
# films/<project>/thumb.ts, or thumb_<name>.ts when a name is given.
# The source is src/ for the film named in project.json, and films/<project>/src for any other.
# Works in a temporary copy of it in which the camera and cast are replaced by the shot's own.
set -euo pipefail
P=$(cd "$(dirname "$0")/.." && pwd); N=$1; case $2 in /*) O=$2 ;; *) O=$PWD/$2 ;; esac
F=$P/films/$N; S=$F/thumb${3:+_$3}.ts; [ -f "$S" ] || { echo "No $S" >&2; exit 1; }
SRC=$F/src; if grep -qE "\"project\": *\"$N\"" "$P/project.json"; then SRC=$P/src; fi
[ -d "$SRC" ] || { echo "No source for $N: $SRC" >&2; exit 1; }
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
cp -R "$SRC" "$W/src"; cp "$S" "$W/src/thumb.ts"; mkdir "$W/public"; cp -R "$P/public/plates" "$W/public/"
cp "$P/package.json" "$P/tsconfig.json" "$P/remotion.config.ts" "$W/"; ln -s "$P/node_modules" "$W/node_modules"
# The film's camAt and castAt become filmCamAt and filmCastAt, and the thumbnail's take their names.
grep -q '^export const camAt = ' "$W/src/cues.ts" && grep -q '^export function castAt(' "$W/src/cast.ts" || { echo "This film has no camAt or castAt to replace." >&2; exit 1; }
sed -i '' 's/^export const camAt = /const filmCamAt = /' "$W/src/cues.ts"
printf "import { SHOT } from './thumb';\nexport const camAt = (t: number) => ({ ...filmCamAt(t), ...SHOT.cam });\n" >> "$W/src/cues.ts"
sed -i '' 's/^export function castAt(/function filmCastAt(/' "$W/src/cast.ts"
printf "import { SHOT } from './thumb';\nexport const castAt = (t: number, cam: V3): Actor[] => SHOT.cast(filmCastAt(t, cam));\n" >> "$W/src/cast.ts"
# Optional: SHOT.pal changes the light set-up, for films that have a palette().
if grep -q '^export const palette = ' "$W/src/cues.ts"; then
  sed -i '' 's/^export const palette = /const filmPalette = /' "$W/src/cues.ts"
  printf "export const palette = (t: number): Pal => ({ ...filmPalette(t), ...(SHOT as { pal?: Partial<Pal> }).pal });\n" >> "$W/src/cues.ts"
fi
T=$(cd "$W" && node -e 'const s = require("fs").readFileSync("src/thumb.ts", "utf8"); const m = s.match(/frame:\s*(\d+)/); if (!m) process.exit(1); console.log(m[1])')
mkdir -p "$(dirname "$O")"; cd "$W"
npx remotion still src/index.ts Film "$O" --frame="$T" --props='{"noCaptions":true,"noAudio":true}' --gl=angle --jpeg-quality=95 --log=error >&2
echo "$O"
