#!/usr/bin/env bash
# Use: bash start.sh [port]
set -euo pipefail
cd "$(dirname "$0")"

if command -v python3 >/dev/null; then
  PY=python3
elif command -v python >/dev/null; then
  PY=python
else
  echo "Python 3 install korun." >&2
  exit 1
fi

exec "$PY" server.py "${1:-8000}"
