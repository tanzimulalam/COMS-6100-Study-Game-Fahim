#!/usr/bin/env bash
# Bundles src/ into one self-contained index.html (no server or build tools needed to play).
set -euo pipefail
cd "$(dirname "$0")"
{
  printf '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n</head>\n<body>\n'
  cat src/head.html
  printf '<script>\n'
  cat src/data1.js src/data2.js src/data3.js src/prep.js src/final.js src/engine.js
  printf '\n</script>\n<script>\n(function(){\n'
  cat src/lab-core.js src/lab-cmds.js src/lab-text.js src/lab-remote.js src/lab-seed.js src/lab-ui.js
  printf '\n})();\n</script>\n</body>\n</html>\n'
} > index.html
echo "wrote index.html"
