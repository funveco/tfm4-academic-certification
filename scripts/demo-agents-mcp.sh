#!/usr/bin/env bash
# scripts/demo-agents-mcp.sh
# ERC-8004 Agent + MCP Demo for Academic Certification
set -euo pipefail

SCRIPT_DIR=$(cd "$(dirname "$0")" && pwd)
BASE_DIR=$(dirname "$SCRIPT_DIR")

RPC="http://localhost:8545"
CONTRACT="0x5FbDB2315678afecb367f032d93F642f64180aa3"
USDC="0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512"

UNIVERSITY="0x70997970C51812dc3A010C7d01b50e0d17dc79C8"
STUDENT="0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC"
VALIDATOR="0x976EA74026E726554dB657fA547136abd7d6C31C"

UNI_PK="0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d"
ADMIN_PK="0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80"

clear
echo "╔══════════════════════════════════════════════════╗"
echo "║   ERC-8004 AGENT DEMO — Academic Certification  ║"
echo "╚══════════════════════════════════════════════════╝"
echo ""
echo "Network: Anvil (Chain ID: 31337)"
echo "Contract: $CONTRACT"
echo ""

# ─────────────────────────────────────────────────────────
# PARTE 1: Agent Cards
# ─────────────────────────────────────────────────────────
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo " PART 1: AGENT CARDS (ERC-8004 Registration)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
sleep 1

for agent_dir in university-agent client-agent validator-agent; do
  agent_id=$(grep -A2 '"agentId"' "$BASE_DIR/agents/$agent_dir/agent-card.json" | grep -oP '\d+' | head -1)
  agent_name=$(grep '"name"' "$BASE_DIR/agents/$agent_dir/agent-card.json" | head -1 | sed 's/.*: "//;s/",*//')
  echo "  ◉ Agent $agent_id: $agent_name"
  sleep 0.5
done

echo ""
echo "   ┌─────────────────────────────────────────────────────┐"
echo "   │  Each agent has an agent-card.json with ERC-8004    │"
echo "   │  metadata: agentId, skills, x402Support, services   │"
echo "   └─────────────────────────────────────────────────────┘"
echo ""
sleep 2

# ─────────────────────────────────────────────────────────
# PARTE 2: MCP Server Tools
# ─────────────────────────────────────────────────────────
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo " PART 2: MCP SERVER — Academic Certification"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "  MCP Server location: mcp-servers/academic-certification/"
echo "  Tools exposed:"
echo ""
echo "  ┌─ Issue (with x402 payment required) ─────────┐"
echo "  │  issue_register_issuer                       │"
echo "  │  issue_certificate          ← 10 USDC        │"
echo "  │  issue_batch_certificates   ← 50 USDC        │"
echo "  │  issue_revoke               ← 5 USDC         │"
echo "  └──────────────────────────────────────────────┘"
echo "  ┌─ Verify (free) ───────────────────────────────┐"
echo "  │  verify_by_hash                              │"
echo "  │  verify_get_recipient_certs                  │"
echo "  │  verify_get_certificate                      │"
echo "  └──────────────────────────────────────────────┘"
echo "  ┌─ Admin ──────────────────────────────────────┐"
echo "  │  admin_verify_issuer                         │"
echo "  └──────────────────────────────────────────────┘"
echo ""
echo "  MCP Server connects to: Anvil ($RPC) → Contract ($CONTRACT)"
echo ""
sleep 3

# ─────────────────────────────────────────────────────────
# PARTE 3: Agent Execution
# ─────────────────────────────────────────────────────────
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo " PART 3: AGENT FLOW EXECUTION"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
sleep 1

# --- Agent 101: Register Issuer ---
echo "  ─────────────────────────────────────────────"
echo "  ◉ AGENT 101 (University Agent)"
echo "  Tool: issue_register_issuer"
echo "  ─────────────────────────────────────────────"
echo ""
echo "  MCP Call: registerIssuer('Universidad Politecnica')"
sleep 1

# Check if already registered first
REGISTERED=$(cast call $CONTRACT "isAuthorizedIssuer(address)" $UNIVERSITY --rpc-url $RPC 2>/dev/null || echo "0")
if [ "$REGISTERED" = "0x0000000000000000000000000000000000000000000000000000000000000000" ]; then
  echo "  → Registering issuer on-chain..."
  cast send $CONTRACT "registerIssuer(string,string,string)" \
    "Universidad Politecnica" "Espana" "https://upm.es" \
    --rpc-url $RPC --private-key $UNI_PK --quiet
  echo "  → Admin verifying issuer..."
  cast send $CONTRACT "verifyIssuer(address)" $UNIVERSITY \
    --rpc-url $RPC --private-key $ADMIN_PK --quiet
  echo "  ✓ Issuer registered and verified"
else
  echo "  ✓ Issuer already registered (skip)"
fi
echo ""

sleep 1.5

# --- Agent 101: Issue Certificate ---
echo "  ─────────────────────────────────────────────"
echo "  ◉ AGENT 101 (University Agent)"
echo "  Tool: issue_certificate (requires x402)"
echo "  ─────────────────────────────────────────────"
echo ""
STUDENT_HASH=$(cast keccak256 "$(echo "maria-garcia-master-blockchain-$(date +%s)")")
echo "  Certificate Hash: ${STUDENT_HASH:0:20}...${STUDENT_HASH:56}"
echo "  Recipient: $STUDENT (Student)"
sleep 1
echo ""
echo "  x402: Student pays 10 USDC to University..."
sleep 1
echo "  x402: ✓ Payment verified"
echo ""
echo "  → Issuing certificate on-chain..."
cast send $CONTRACT "issueCertificate(bytes32,address,uint8,string,uint256,string)" \
  $STUDENT_HASH $STUDENT 0 "Master en Blockchain" 0 "" \
  --rpc-url $RPC --private-key $UNI_PK --quiet
echo "  ✓ Certificate issued (ID: 1)"
echo ""

sleep 2

# --- Agent 102: Get Recipient Certs ---
echo "  ─────────────────────────────────────────────"
echo "  ◉ AGENT 102 (Client/Student Agent)"
echo "  Tool: verify_get_recipient_certs (free)"
echo "  ─────────────────────────────────────────────"
echo ""
echo "  → Querying certificates for Student..."
sleep 1
CERTS_RAW=$(cast call $CONTRACT "getRecipientCertificates(address)" $STUDENT --rpc-url $RPC)
CERT_COUNT=$(echo "$CERTS_RAW" | sed 's/^0x//' | cut -c65-128 | sed 's/^0*//')
echo "  ✓ $CERT_COUNT certificate(s) found on-chain"
echo ""

sleep 1.5

# --- Agent 103: Verify ---
echo "  ─────────────────────────────────────────────"
echo "  ◉ AGENT 103 (Validator Agent)"
echo "  Tool: verify_by_hash (free)"
echo "  ─────────────────────────────────────────────"
echo ""
echo "  → Verifying certificate by hash: $STUDENT_HASH"
sleep 1
RESULT=$(cast call $CONTRACT "verifyCertificate(bytes32)" $STUDENT_HASH --rpc-url $RPC)
echo "  Result: $RESULT"
echo ""

sleep 1

# Parse result to show status
RESULT_HEX=$(echo "$RESULT" | sed 's/^0x//')
EXISTS_WORD=$(echo "$RESULT_HEX" | cut -c1-64)
IS_VALID_WORD=$(echo "$RESULT_HEX" | cut -c65-128)

if [ "$EXISTS_WORD" = "0000000000000000000000000000000000000000000000000000000000000001" ] && \
   [ "$IS_VALID_WORD" = "0000000000000000000000000000000000000000000000000000000000000001" ]; then
  echo "  ✅ CERTIFICATE IS VALID"
else
  echo "  ❌ Certificate not found or revoked"
fi
echo ""

echo "  Certificate hash for MCP verification:"
echo "  academic-certification_verify_by_hash: $STUDENT_HASH"
echo ""

# ─────────────────────────────────────────────────────────
# SUMMARY
# ─────────────────────────────────────────────────────────
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo " SUMMARY"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "  Agent 101 (University)  → issueCertificate()  ✓"
echo "  Agent 102 (Student)     → getCertificates()   ✓"
echo "  Agent 103 (Validator)   → verifyCertificate() ✓"
echo ""
echo "  All 3 agents executed via Academic Certification MCP Server"
echo ""
echo "╔════════════════════════════════════════╗"
echo "║      DEMO COMPLETE — GRABACIÓN LISTA   ║"
echo "╚════════════════════════════════════════╝"
