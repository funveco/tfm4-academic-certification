#!/usr/bin/env bash
set -e

ANVIL_PORT="${ANVIL_PORT:-8545}"
PID=$(pgrep -f "anvil.*--port.$ANVIL_PORT" 2>/dev/null || true)

if [ -n "$PID" ]; then
  echo "Stopping Anvil (PID: $PID, port: $ANVIL_PORT)..."
  kill "$PID" 2>/dev/null || true
  sleep 1
  if kill -0 "$PID" 2>/dev/null; then
    echo "Force killing..."
    kill -9 "$PID" 2>/dev/null || true
  fi
  echo "Anvil stopped"
else
  echo "No Anvil process found on port $ANVIL_PORT"
fi
