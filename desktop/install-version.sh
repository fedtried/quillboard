#!/bin/bash
# Build the site and make it the installed version. The desktop app and the update button both use this.
# Nothing here goes near anyone's books: those live in Chrome's storage, not in these files.
set -euo pipefail
cd "$(dirname "$0")/.."
DATA="${QUILLBOARD_DATA:-$HOME/Library/Application Support/Quillboard}"
[ "${1:-}" = "--clean" ] && npm ci
npm run build
COMMIT="$(git rev-parse HEAD 2>/dev/null || echo unknown)"
NAME="$(date +%Y%m%d-%H%M%S)-${COMMIT:0:8}"
NEW="$DATA/versions/$NAME"
mkdir -p "$NEW"
cp -R dist "$NEW/site"
cp desktop/server.py "$NEW/"
VERSION="$(node -p "require('./package.json').version")"
VERSION="$VERSION" COMMIT="$COMMIT" SOURCE="$PWD" NODE_DIR="$(dirname "$(command -v node)")" \
  node -e 'const e=process.env;console.log(JSON.stringify({version:e.VERSION,commit:e.COMMIT,installed:new Date().toISOString(),source:e.SOURCE,nodeDir:e.NODE_DIR},null,2))' > "$NEW/build.json"
# Switch over in one step, so there is never a half-installed version.
ln -sfn "versions/$NAME" "$DATA/current.new"
python3 -c 'import os,sys; os.replace(sys.argv[1], sys.argv[2])' "$DATA/current.new" "$DATA/current"
# Keep the three newest versions.
ls -1 "$DATA/versions" | sort -r | tail -n +4 | while read -r old; do rm -rf "${DATA:?}/versions/${old:?}"; done
echo "Installed version $VERSION ($NAME)"
