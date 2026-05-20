#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
GITNEXUS_DIR="$HOME/tools/gitnexus"
LOG_DIR="$PROJECT_DIR/logs"
mkdir -p "$LOG_DIR"

echo "==> Starting GitNexus servers for pry-f-eth..."
echo "    Project: $PROJECT_DIR"

# Source NVM if available
if [ -f "$HOME/.nvm/nvm.sh" ]; then
  source "$HOME/.nvm/nvm.sh"
  nvm use 22 2>/dev/null || true
fi

# --- Backend (port 4747) ---
echo "[1/2] Starting backend on port 4747..."

lsof -ti :4747 2>/dev/null | xargs kill -9 2>/dev/null || true
sleep 1

tmux kill-session -t gitnexus-backend 2>/dev/null || true

tmux new-session -d -s gitnexus-backend \
  "source '$HOME/.nvm/nvm.sh' && nvm use 22 && \
   cd '$GITNEXUS_DIR' && \
   npx gitnexus serve --host 0.0.0.0 --port 4747 2>&1 | \
   tee '$LOG_DIR/gitnexus-backend.log'"

echo "   Waiting for backend..."
for i in $(seq 1 15); do
  if curl -sf --max-time 2 http://localhost:4747/api/repos >/dev/null 2>&1; then
    echo "   ✓ Backend ready (${i}s)"
    break
  fi
  if [ "$i" -eq 15 ]; then
    echo "   ✗ Backend failed to respond within 15s"
    exit 1
  fi
  sleep 1
done

# --- Frontend (port 5173) ---
echo "[2/2] Starting frontend on port 5173..."

lsof -ti :5173 2>/dev/null | xargs kill -9 2>/dev/null || true
sleep 1

tmux kill-session -t gitnexus-frontend 2>/dev/null || true

tmux new-session -d -s gitnexus-frontend \
  "source '$HOME/.nvm/nvm.sh' && nvm use 22 && \
   cd '$GITNEXUS_DIR/gitnexus-web' && \
   npm run dev 2>&1 | \
   tee '$LOG_DIR/gitnexus-frontend.log'"

echo "   Waiting for frontend..."
for i in $(seq 1 20); do
  if curl -sf --max-time 2 http://localhost:5173 >/dev/null 2>&1; then
    echo "   ✓ Frontend ready (${i}s)"
    break
  fi
  if [ "$i" -eq 20 ]; then
    echo "   ✗ Frontend failed to respond within 20s"
    exit 1
  fi
  sleep 1
done

echo ""
echo "==> Both servers started successfully"
echo "    Backend:  http://localhost:4747  (API health: curl http://localhost:4747/api/repos)"
echo "    Frontend: http://localhost:5173"
echo "    Logs:     $LOG_DIR/gitnexus-backend.log"
echo "              $LOG_DIR/gitnexus-frontend.log"
echo ""
echo "    tmux sessions:"
tmux list-sessions
