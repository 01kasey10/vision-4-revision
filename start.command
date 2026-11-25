#!/usr/bin/env bash
# Serves Vision 4 Revision locally and opens it in your browser.
cd "$(dirname "$0")"
PORT=${PORT:-8000}
( sleep 1; (xdg-open "http://localhost:$PORT" || open "http://localhost:$PORT") >/dev/null 2>&1 ) &
echo "Serving on http://localhost:$PORT  (Ctrl+C to stop)"
python3 -m http.server "$PORT" --bind 127.0.0.1
