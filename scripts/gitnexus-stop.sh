#!/usr/bin/env bash
set -euo pipefail

echo "==> Stopping GitNexus servers..."

for session in gitnexus-backend gitnexus-frontend; do
  if tmux list-sessions 2>/dev/null | grep -q "$session"; then
    tmux kill-session -t "$session"
    echo "   ✗ Stopped $session"
  else
    echo "   - $session not running"
  fi
done

for port in 4747 5173; do
  if lsof -ti :"$port" 2>/dev/null; then
    lsof -ti :"$port" | xargs kill -9 2>/dev/null || true
    echo "   ✗ Killed process on port $port"
  fi
done

echo "==> All servers stopped"
