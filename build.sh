#!/bin/sh
# Concatenate sources (in load order) into a single playable index.html
cd "$(dirname "$0")"
ORDER="engine audio art_chars art_bosses art_world art_new art_v3 art_v3_bosses data lore game_core game_weapons game_bosses render ui touch screens runsave main"
: > /tmp/lw_bundle.js
for f in $ORDER; do echo "/* ---- $f.js ---- */" >> /tmp/lw_bundle.js; cat src/$f.js | sed "s/^'use strict';$//" >> /tmp/lw_bundle.js; done
python3 - <<'PY'
t=open('template.html').read(); js="'use strict';\n"+open('/tmp/lw_bundle.js').read()
open('dist/index.html','w').write(t.replace('/*JS*/', js))
PY
echo "built dist/index.html ($(wc -c < dist/index.html) bytes)"
