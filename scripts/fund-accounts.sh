#!/usr/bin/env bash
set -e

RPC="${RPC_URL:-http://localhost:8545}"
ADMIN_PK="${ADMIN_PK:-0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80}"
ADMIN_ADDR="0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266"
UNIVERSITY="0x70997970C51812dc3A010C7d01b50e0d17dc79C8"
VALIDATOR="0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC"
STUDENT="0x90F79bf6EB2c4f870365E785982E1f101E93b906"

ADDR_FILE="$(cd "$(dirname "$0")" && pwd)/../.deployed-addresses"

if [ ! -f "$ADDR_FILE" ]; then
  echo "No .deployed-addresses found. Run deploy-all.sh first."
  exit 1
fi
source "$ADDR_FILE"

echo "=== Funding Accounts ==="
echo "USDC Contract: $MOCK_USDC"

fund() {
  local addr="$1" amount="$2" label="$3"
  echo "Funding $label ($addr)..."
  cast send "$MOCK_USDC" "mint(address,uint256)" "$addr" "$amount" \
    --rpc-url "$RPC" --private-key "$ADMIN_PK" --silent
  echo "  +$(( amount / 1000000 )) USDC"
}

fund "$UNIVERSITY" 50000_000000 "University"
fund "$VALIDATOR" 10000_000000 "Validator"
fund "$STUDENT" 5000_000000 "Student"

echo ""
echo "=== Balances ==="
for entry in "Admin:$ADMIN_ADDR" "University:$UNIVERSITY" "Validator:$VALIDATOR" "Student:$STUDENT"; do
  label="${entry%%:*}"
  addr="${entry#*:}"
  bal=$(cast call "$MOCK_USDC" "balanceOf(address)(uint256)" "$addr" --rpc-url "$RPC" 2>/dev/null || echo "0")
  eth_bal=$(cast balance "$addr" --rpc-url "$RPC" 2>/dev/null || echo "0")
  echo "  $label: $eth_bal ETH | $(( bal / 1000000 )) USDC"
done

echo ""
echo "Done"
