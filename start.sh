#!/usr/bin/env bash
# Works with both `bash start.sh` and `sh start.sh`.
# Serves the pixelByte app over HTTP.
set -e

PORT="${PORT:-8080}"
DIR="$(cd "$(dirname "$0")" && pwd)"

echo "pixelByte starting up..."

if command -v termux-wake-lock >/dev/null 2>&1; then
  termux-wake-lock || true
fi

# --- Serve the app over HTTP (file:// breaks service workers/fetch) ---
cd "$DIR"
URL="http://localhost:$PORT"
echo "Serving pixelByte at $URL"

( sleep 1
  if command -v xdg-open >/dev/null 2>&1; then xdg-open "$URL" >/dev/null 2>&1
  elif command -v open >/dev/null 2>&1; then open "$URL" >/dev/null 2>&1
  fi
) &

if command -v python3 >/dev/null 2>&1; then
  python3 -m http.server "$PORT"
elif command -v npx >/dev/null 2>&1; then
  npx --yes http-server -p "$PORT"
else
  echo "Need python3 or npx to serve the files. Install one and re-run."
  exit 1
fi
