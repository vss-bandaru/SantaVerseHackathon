#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
PYTHON="${PYTHON:-.venv/bin/python}"
"$PYTHON" -m unittest discover -s backend/tests -v
if command -v node >/dev/null; then
  node --check frontend/app.js
  node --check frontend/redesign/app.js
  node --check frontend/sw.js
  node frontend/tests/render.test.cjs
  node frontend/tests/redesign.test.cjs
fi
