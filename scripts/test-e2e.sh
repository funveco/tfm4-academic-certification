#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
SC_DIR="$PROJECT_ROOT/sc"

# --- Step 1: Check Anvil ---
echo ">>> Checking Anvil..."
if ! cast block-number --rpc-url http://localhost:8545 > /dev/null 2>&1; then
  echo "FAIL: Anvil is not running on localhost:8545"
  exit 1
fi
echo "OK"

# --- Step 2: Build & unit test ---
echo ">>> Building and running unit tests..."
cd "$SC_DIR"
forge build --force > /dev/null 2>&1 || { echo "FAIL: forge build"; exit 1; }
forge test -vvv --summary > /dev/null 2>&1 || { echo "FAIL: forge test"; exit 1; }
echo "OK"

# --- Step 3: Deploy contracts ---
echo ">>> Deploying contracts..."
DEPLOY_OUTPUT=$(PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 forge script script/DeployAll.s.sol:DeployAll --rpc-url http://localhost:8545 --broadcast 2>&1) || { echo "FAIL: deploy"; echo "$DEPLOY_OUTPUT"; exit 1; }
CONTRACT=$(echo "$DEPLOY_OUTPUT" | grep 'AcademicCertification deployed at:' | awk '{print $NF}')
USDC=$(echo "$DEPLOY_OUTPUT" | grep 'MockUSDC deployed at:' | awk '{print $NF}')
if [ -z "$CONTRACT" ]; then
  echo "FAIL: Could not extract AcademicCertification address"
  echo "$DEPLOY_OUTPUT"
  exit 1
fi
echo "AcademicCertification: $CONTRACT"
echo "USDC: $USDC"
echo "OK"

# --- Step 4: Register university ---
echo ">>> Registering university..."
cast send "$CONTRACT" 'registerIssuer(string,string,string)' 'Universidad Politecnica' 'Espana' 'https://upm.es' \
  --rpc-url http://localhost:8545 \
  --private-key 0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d > /dev/null 2>&1 || { echo "FAIL: registerIssuer"; exit 1; }
echo "OK"

# --- Step 5: Admin verify issuer ---
echo ">>> Admin verifying issuer..."
cast send "$CONTRACT" 'verifyIssuer(address)' 0x70997970C51812dc3A010C7d01b50e0d17dc79C8 \
  --rpc-url http://localhost:8545 \
  --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 > /dev/null 2>&1 || { echo "FAIL: verifyIssuer"; exit 1; }
echo "OK"

# --- Step 6: Issue certificate ---
echo ">>> Issuing certificate..."
JSON_DATA='{"student":"Maria Garcia","program":"Master Blockchain","gpa":8.5,"issuer":"UPM"}'
HASH=$(cast keccak256 "$(printf '%s' "$JSON_DATA")")
cast send "$CONTRACT" 'issueCertificate(bytes32,address,uint8,string,uint256,string)' \
  "$HASH" \
  0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC \
  0 \
  'Master en Blockchain' \
  0 \
  'ipfs://diploma-metadata' \
  --rpc-url http://localhost:8545 \
  --private-key 0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d > /dev/null 2>&1 || { echo "FAIL: issueCertificate"; exit 1; }
echo "OK"

# --- Step 7: Verify certificate ---
echo ">>> Verifying certificate..."
VERIFY_RESULT=$(cast call "$CONTRACT" 'verifyCertificate(bytes32)' "$HASH" --rpc-url http://localhost:8545 2>&1) || { echo "FAIL: verifyCertificate"; exit 1; }
echo "Result: $VERIFY_RESULT"
echo "OK"

# --- Step 8: Revoke certificate ---
echo ">>> Revoking certificate..."
cast send "$CONTRACT" 'revokeCertificate(uint256,string)' 1 'Academic dishonesty' \
  --rpc-url http://localhost:8545 \
  --private-key 0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d > /dev/null 2>&1 || { echo "FAIL: revokeCertificate"; exit 1; }
echo "OK"

# --- Step 9: Verify revoked ---
echo ">>> Verifying revoked certificate..."
VERIFY_REVOKED=$(cast call "$CONTRACT" 'verifyCertificate(bytes32)' "$HASH" --rpc-url http://localhost:8545 2>&1) || { echo "FAIL: verifyCertificate after revoke"; exit 1; }
echo "Result: $VERIFY_REVOKED"
echo "OK"

# --- Step 10: Check recipient certificates ---
echo ">>> Checking recipient certificates..."
RECIPIENT_CERTS=$(cast call "$CONTRACT" 'getRecipientCertificates(address)' 0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC --rpc-url http://localhost:8545 2>&1) || { echo "FAIL: getRecipientCertificates"; exit 1; }
echo "Result: $RECIPIENT_CERTS"
echo "OK"

# --- Step 11: Check revocation details ---
echo ">>> Checking revocation details..."
REVOCATION=$(cast call "$CONTRACT" 'getRevocation(uint256)' 1 --rpc-url http://localhost:8545 2>&1) || { echo "FAIL: getRevocation"; exit 1; }
echo "Result: $REVOCATION"
echo "OK"

echo "ALL E2E TESTS PASSED"
