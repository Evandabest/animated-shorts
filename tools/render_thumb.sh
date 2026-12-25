#!/bin/bash
# tools/render_thumb.sh <project> <out.jpg> [name]  -> renders one posed thumbnail shot (see tools/thumbs.mjs) from
# films/<project>/thumb.ts, or thumb_<name>.ts when a name is given.
set -euo pipefail
exec node "$(dirname "$0")/thumbs.mjs" "$1" "${3:--}=$2"
