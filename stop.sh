#!/usr/bin/env bash
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

PIDFILE="$ROOT_DIR/logs/server.pid"
LOGFILE="$ROOT_DIR/logs/startup.log"
STOPPED=0

echo "================================================================"
echo "  Stopping OIRMS Server..."
echo "================================================================"

if [ -f "$PIDFILE" ]; then
  SERVER_PID="$(cat "$PIDFILE")"
  if [ -n "$SERVER_PID" ] && kill -0 "$SERVER_PID" 2>/dev/null; then
    kill "$SERVER_PID" 2>/dev/null || true
    sleep 1
    kill -9 "$SERVER_PID" 2>/dev/null || true
    echo "  -> Stopped OIRMS server process (PID $SERVER_PID)."
    echo "[$(date -u +"%Y-%m-%dT%H:%M:%SZ")] Stopped PID $SERVER_PID" >> "$LOGFILE"
    STOPPED=1
  fi
  rm -f "$PIDFILE"
fi

if [ "$STOPPED" -eq 0 ]; then
  echo "  -> OIRMS does not appear to be running right now."
else
  echo "  -> OIRMS stopped cleanly."
fi
