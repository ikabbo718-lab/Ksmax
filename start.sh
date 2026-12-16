#!/usr/bin/env bash
# bash start.sh [port] [https]
set -euo pipefail
cd "$(dirname "$0")"
PY=$(command -v python3 || command -v python) || { echo "Python 3 install korun." >&2; exit 1; }
if [ "${2:-}" = "https" ]; then
  C="$HOME/.sur-certs"   # key web folder-er baire thake
  mkdir -p "$C"
  [ -f "$C/cert.pem" ] || openssl req -x509 -newkey rsa:2048 -nodes -days 365 -subj /CN=localhost \
    -addext "subjectAltName=DNS:localhost,IP:127.0.0.1" -keyout "$C/key.pem" -out "$C/cert.pem"
  exec "$PY" server.py "${1:-8443}" --cert "$C/cert.pem" --key "$C/key.pem"
fi
exec "$PY" server.py "${1:-8000}"
