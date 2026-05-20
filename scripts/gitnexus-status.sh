#!/usr/bin/env bash
set -euo pipefail

echo "==> GitNexus Server Status"
echo ""

BACKEND_RUNNING=false
FRONTEND_RUNNING=false

if tmux list-sessions 2>/dev/null | grep -q gitnexus-backend; then
  BACKEND_RUNNING=true
fi

if tmux list-sessions 2>/dev/null | grep -q gitnexus-frontend; then
  FRONTEND_RUNNING=true
fi

echo "  tmux sessions:"
echo "    gitnexus-backend:  $([ "$BACKEND_RUNNING" = true ] && echo 'RUNNING' || echo 'STOPPED')"
echo "    gitnexus-frontend: $([ "$FRONTEND_RUNNING" = true ] && echo 'RUNNING' || echo 'STOPPED')"
echo ""

echo "  Port checks:"

if command -v curl &>/dev/null; then
  if curl -sf --max-time 5 http://localhost:4747/api/repos >/dev/null 2>&1; then
    echo "    Port 4747 (backend):  RESPONDING"
    REPO_COUNT=$(curl -sf --max-time 5 http://localhost:4747/api/repos 2>/dev/null | python3 -c "import sys,json; data=json.load(sys.stdin); print(len(data) if isinstance(data, list) else '?')" 2>/dev/null || echo "?")
    echo "    Indexed repos: $REPO_COUNT"
  else
    echo "    Port 4747 (backend):  NOT RESPONDING"
  fi

  if curl -sf --max-time 5 -o /dev/null http://localhost:5173 2>&1; then
    echo "    Port 5173 (frontend): RESPONDING"
  else
    echo "    Port 5173 (frontend): NOT RESPONDING"
  fi
else
  for port in 4747 5173; do
    if lsof -i :"$port" 2>/dev/null | grep -q LISTEN; then
      echo "    Port $port: LISTENING"
    else
      echo "    Port $port: NOT LISTENING"
    fi
  done
fi

echo ""
echo "  Index status:"
META_PATH="$(dirname "$0")/../.gitnexus/meta.json"
if [ -f "$META_PATH" ]; then
  INDEXED=$(python3 -c "import json; f=open('$META_PATH'); d=json.load(f); print(d.get('indexedAt', 'unknown'))" 2>/dev/null || echo "unknown")
  echo "    Last indexed: $INDEXED"
else
  echo "    Not indexed (run: npx gitnexus analyze)"
fi

echo ""
if [ "$BACKEND_RUNNING" = true ] && [ "$FRONTEND_RUNNING" = true ]; then
  echo "==> ALL SERVICES RUNNING"
  exit 0
else
  echo "==> SOME SERVICES DOWN"
  exit 1
fi
