#!/bin/sh
# Składa grę z kawałków w src/ w jeden plik ../index.html
cd "$(dirname "$0")"
OUT=${1:-../index.html}
cat src/00-head.html src/10-types.js src/11-art.js src/13-gen.js src/14-recipes.js src/12-creatures.js src/15-sheet.js src/16-otoczenie.js src/20-tiles.js src/21-maps-hand.js src/21-trasy.js \
    src/22-world.js src/22-historia.js src/23-wyglad.js src/24-ludziki.js src/25-portrety.js src/26-krajobraz.js src/30-engine.js src/40-battle.js src/41-animacje.js src/50-menus.js src/52-mapa.js src/55-title.js src/58-dzwiek.js src/59-przygoda.js src/59-wiez.js src/60-main.js src/99-tail.html > "$OUT"
echo "zbudowano: $OUT ($(wc -c < "$OUT") bajtów)"
