#!/bin/sh
# Export the SVG sources to transparent PNGs with headless Chrome.
# Run from the project root after build.py.
set -e
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
SRC="$(cd "$(dirname "$0")" && pwd)"
mkdir -p public/assets/goblins public/assets/paws
render() { # svg, png, size
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --default-background-color=00000000 --window-size="$3,$3" --screenshot="$2" "file://$1" >/dev/null 2>&1
}
for f in "$SRC"/goblin-*.svg; do n=$(basename "$f" .svg); render "$f" "public/assets/goblins/${n#goblin-}.png" 256; done
for f in "$SRC"/paw-*.svg; do n=$(basename "$f" .svg); render "$f" "public/assets/paws/${n#paw-}.png" 192; done
echo "exported $(ls public/assets/goblins | wc -l | tr -d ' ') goblins and $(ls public/assets/paws | wc -l | tr -d ' ') paws"
