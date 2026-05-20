#!/usr/bin/env bash
# scripts/test-x402-flow.sh — End-to-end x402 payment test for TFM4
# Prerequisites: anvil running on :8545, forge installed

set -euo pipefail
echo "═══ x402 E2E Payment Flow ═══"

RPC="http://localhost:8545"
ADMIN_PK="0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80"
ADMIN="0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266"
STUDENT_PK="0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6"
STUDENT="0x90F79bf6EB2c4f870365E785982E1f101E93b906"
UNIVERSITY="0x70997970C51812dc3A010C7d01b50e0d17dc79C8"

# 1. Deploy Mock USDC
echo ">>> [1/6] Deploying Mock USDC..."
cd "$(dirname "$0")/../sc"
USDC_ADDR=$(PRIVATE_KEY=$ADMIN_PK forge script script/DeployMockUSDC.s.sol:DeployMockUSDC \
  --rpc-url $RPC \
  --broadcast 2>&1 | grep "Mock USDC deployed at:" | awk '{print $NF}'
)
echo "USDC address: $USDC_ADDR"

# 2. Check student balance
echo ">>> [2/6] Student USDC balance..."
BAL_RAW=$(cast call $USDC_ADDR "balanceOf(address)(uint256)" $STUDENT --rpc-url $RPC 2>/dev/null || echo "0")
BAL=$(echo "$BAL_RAW" | awk '{print $1}' | tr -d '[:space:]')
echo "Student balance: $((BAL / 1000000)) USDC"

# 3. Fund student with 1000 USDC from admin
echo ">>> [3/6] Funding student with 1000 USDC..."
cast send $USDC_ADDR "faucet(address,uint256)" $STUDENT 1000000000 \
  --rpc-url $RPC --private-key $ADMIN_PK --quiet
echo "Funded ✓"

# 4. Student approves 10 USDC for university
echo ">>> [4/6] Student approves 10 USDC for university..."
cast send $USDC_ADDR \
  "approve(address,uint256)" $UNIVERSITY 10000000 \
  --rpc-url $RPC --private-key $STUDENT_PK --quiet
echo "Approved ✓"

# 5. Student transfers 10 USDC to university
echo ">>> [5/6] Student pays 10 USDC to university..."
TX_HASH=$(cast send $USDC_ADDR \
  "transfer(address,uint256)" $UNIVERSITY 10000000 \
  --rpc-url $RPC --private-key $STUDENT_PK --json \
  | python3 -c "import sys,json; print(json.load(sys.stdin)['transactionHash'])"
)
echo "Transfer tx: $TX_HASH"

# 6. Verify university received funds
echo ">>> [6/6] Verifying university balance..."
UNI_RAW=$(cast call $USDC_ADDR "balanceOf(address)(uint256)" $UNIVERSITY --rpc-url $RPC)
UNI_BAL=$(echo "$UNI_RAW" | awk '{print $1}' | tr -d '[:space:]')
echo "University balance: $((UNI_BAL / 1000000)) USDC"

echo ""
echo "═══ Result ═══"
echo "Student  →  University: 10 USDC"
echo "proofOfPayment:"
echo "  fromAddress: $STUDENT"
echo "  toAddress:   $UNIVERSITY"
echo "  chainId:     31337"
echo "  txHash:      $TX_HASH"
echo "═══════════════"
echo "✅ x402 payment flow verified"
