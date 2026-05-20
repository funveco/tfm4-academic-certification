#!/usr/bin/env bash
set -e

ANVIL_PORT="${ANVIL_PORT:-8545}"
BLOCK_TIME="${BLOCK_TIME:-2}"
ANVIL_LOG="${ANVIL_LOG:-/tmp/anvil.log}"

echo "Starting Anvil on port $ANVIL_PORT (block time: ${BLOCK_TIME}s)..."
if pgrep -f "anvil.*--port.$ANVIL_PORT" > /dev/null 2>&1; then
  echo "Anvil already running on port $ANVIL_PORT (PID: $(pgrep -f 'anvil.*--port' | head -1))"
  exit 0
fi

anvil --port "$ANVIL_PORT" --block-time "$BLOCK_TIME" > "$ANVIL_LOG" 2>&1 &
ANVIL_PID=$!
echo "Anvil started (PID: $ANVIL_PID)"

# Wait for it to be ready
for i in $(seq 1 10); do
  if curl -s -X POST -H "Content-Type: application/json" \
    --data '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}' \
    "http://localhost:$ANVIL_PORT" > /dev/null 2>&1; then
    echo "Anvil ready (attempt $i)"
    break
  fi
  sleep 1
done

echo ""
echo "Accounts:"
echo "  Admin:     0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266"
echo "  University: 0x70997970C51812dc3A010C7d01b50e0d17dc79C8"
echo "  Validator:  0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC"
echo "  Student:    0x90F79bf6EB2c4f870365E785982E1f101E93b906"
echo ""
echo "Logs: $ANVIL_LOG"
