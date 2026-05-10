# GitNexus Integration Strategy — pry-f-eth

**Project:** TFM 4 — Certificación Académica Digital con Blockchain
**Date:** 2026-05-07
**Status:** Draft

---

## 1. GitNexus MCP Configuration

### opencode.json `mcpServers` Entry

Add the `gitnexus` server to `/home/jav/apps/pry-f-eth/opencode.json`:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": ["superpowers@git+https://github.com/obra/superpowers.git"],
  "mcpServers": {
    "gitnexus": {
      "description": "Code intelligence — query execution flows, impact analysis, rename refactoring, change detection",
      "command": "npx",
      "args": ["-y", "gitnexus@latest", "mcp"]
    },
    "academic-certification": {
      "command": "node",
      "args": ["mcp-servers/academic-certification/dist/index.js"],
      "env": {
        "RPC_URL": "http://localhost:8545",
        "CHAIN_ID": "31337",
        "X402_ENABLED": "true",
        "X402_PRICE_ISSUE_WEI": "1000000000000000"
      }
    }
  }
}
```

Using `npx -y gitnexus@latest mcp` ensures the latest version without a global install. The server registers tools: `gitnexus_query`, `gitnexus_context`, `gitnexus_impact`, `gitnexus_rename`, `gitnexus_detect_changes`, `gitnexus_cypher`, and resources: `gitnexus://repo/pry-f-eth/*`.

> **Note:** The `opencode.json` schema uses `mcpServers` (not `mcp` as in `~/.config/opencode/config.json`). The global config is for user-level MCP servers; the project-level `opencode.json` is for project-specific servers. GitNexus should be in both — globally for all projects, locally in `opencode.json` so it auto-starts when opening this project.

---

## 2. Indexing Strategy

### What to Index and Why

| Directory | Files to Index | Rationale |
|---|---|---|
| `contracts/` | `AcademicCertification.sol`, USDC mock, x402 paymaster | Core smart contracts. GitNexus maps `issueCertificate()` → callers → event emission. Enables impact analysis before modifying any Solidity function. |
| `backend/src/` | Express routes, middleware (`x402.ts`), services, indexer | All server-side execution flows. `gitnexus_query("x402 payment")` traces from middleware through to blockchain adapter. |
| `frontend/src/` | React components, hooks (`useWallet.ts`, `useCertificates.ts`), stores | UI ↔ API call chains. `gitnexus_impact({target: "issueCertificate"})` shows which components call it, so we know frontend scope of backend changes. |
| `agents/` | `university-agent/agent-card.json`, `validator-agent/agent-card.json`, `client-agent/agent-card.json` | ERC-8004 agent cards define tool permissions. Indexing them lets GitNexus track which agent has access to which tools, preventing auth drift. |
| `docs/superpowers/specs/` | `2026-05-07-academic-certification-mcp-design.md`, `2026-05-07-gitnexus-integration.md` | Design specs. `gitnexus_query("mcp tool design")` surfaces these docs alongside implementation code. |
| `.gitnexus/` | `meta.json`, `agents/GitNexus-setup.md` | GitNexus own config and agent. Indexing ensures setup instructions are searchable from the knowledge graph. |

### Indexing Command

```bash
cd ~/apps/pry-f-eth && npx gitnexus analyze --force
```

Run this after:
- Adding new contracts, routes, or components
- Modifying agent card permissions
- Renaming functions/classes
- When GitNexus warns "index is stale"

### Ignore Patterns

Files that should NOT be indexed (noise reduction):
- `node_modules/`, `.next/`, `out/` — build artifacts
- `*.log` — runtime logs
- `coverage/`, `lcov.info` — test coverage
- `.env`, `.env.local` — secrets

---

## 3. Execution Flow Mapping

These three processes are the core of the TFM 4 system. Each should be traceable through the GitNexus knowledge graph.

### 3.1 Certificate Issuance Flow

```
Process: "CertificateIssuance"
Risk: CRITICAL

Steps:
  1. university agent calls issue_certificate (MCP tool)
  2. x402 middleware validates payment → returns 402 if unpaid
  3. issue.ts handler receives certificateHash, recipientAddress
  4. blockchain adapter calls AcademicCertification.issueCertificate()
  5. Solidity: onlyVerifiedIssuer modifier → check issuer status
  6. Solidity: check usedHashes[hash] → prevent duplicate
  7. Solidity: nextCertificateId++ → emit CertificateIssued
  8. Event indexer picks up CertificateIssued event
  9. Indexer writes to local DB (certificates table)
  10. API serves /api/certificates/:id for frontend
  11. Frontend CertificateList component re-renders

GitNexus query:
  gitnexus_query({query: "certificate issuance flow from MCP to blockchain"})

Impact analysis entry points:
  gitnexus_impact({target: "issueCertificate", direction: "upstream"})
  gitnexus_impact({target: "issue_certificate", direction: "upstream"})
```

**Key symbols to mark as entry points:**
- `issue_certificate` (MCP tool handler in `mcp-servers/academic-certification/src/tools/issue.ts`)
- `issueCertificate` (Solidity function in `contracts/AcademicCertification.sol`)
- `CertificateIssued` (event, triggers indexer)
- `handleCertificateIssued` (indexer callback in `backend/src/services/indexer.ts`)

### 3.2 x402 Payment Flow

```
Process: "X402PaymentFlow"
Risk: HIGH

Steps:
  1. Student approves USDC spend (or sends ETH for native)
  2. issue_certificate tool invoked → middleware intercepts
  3. Middleware estimates gas via Quote Engine
  4. Middleware returns 402 Payment Required with quote
  5. Agent sends payment tx to paymaster address
  6. Paymaster contract validates payment (x402 spec)
  7. On tx confirmation, middleware forwards to actual handler
  8. Handler calls issueCertificate on AcademicCertification.sol
  9. Payment receipt stored in audit DB

GitNexus query:
  gitnexus_query({query: "x402 payment middleware flow"})

Impact analysis:
  gitnexus_impact({target: "x402Middleware", direction: "upstream"})
```

**Key symbols:**
- `x402Middleware` (Express middleware in `mcp-servers/academic-certification/src/middleware/x402.ts`)
- `QuoteEngine` (gas estimation in `backend/src/services/quote.ts`)
- `paymaster` contract address (in `contracts/`)
- USDC mock contract (for token-based payments)

### 3.3 Certificate Verification Flow

```
Process: "CertificateVerification"
Risk: LOW (read-only)

Steps:
  1. Employer submits certificate JSON or hash via verify_by_hash tool
  2. No x402 check (verify tools are free, read-only)
  3. Tool handler computes SHA-256 of JSON (if file provided)
  4. Calls AcademicCertification.verifyCertificate(hash) — view function
  5. Solidity: check hashToCertificateId mapping
  6. Solidity: return exists, isValid, status, issuer, recipient
  7. Tool returns formatted result
  8. Optionally checks revocations mapping and expiryDate

GitNexus query:
  gitnexus_query({query: "certificate verification by hash or id"})

Impact analysis:
  gitnexus_impact({target: "verifyCertificate", direction: "upstream"})
```

**Key symbols:**
- `verify_by_hash` (MCP tool handler)
- `verifyCertificate` (Solidity view function)
- `verifyCertificateById` (Solidity view function)
- `hashToCertificateId` (mapping, read in verification)

---

## 4. Impact Analysis Integration

### Critical Symbols and Their Blast Radius

| Symbol | Risk | Affected Flows | Affected Modules | Impact Command |
|---|---|---|---|---|
| `issueCertificate` (Solidity) | **HIGH** | CertificateIssuance, X402PaymentFlow, CertificateVerification (indirect via state changes) | `contracts/`, `mcp-servers/`, `backend/`, `frontend/` | `gitnexus_impact({target: "issueCertificate", direction: "upstream", maxDepth: 3})` |
| `x402Middleware` | **HIGH** | X402PaymentFlow end-to-end | `mcp-servers/`, `backend/paymaster` | `gitnexus_impact({target: "x402Middleware", direction: "upstream", maxDepth: 3})` |
| `agentRegistry` | **MEDIUM** | CertificateIssuance (auth gate), CertificateVerification (permission check) | `agents/`, `mcp-servers/` | `gitnexus_impact({target: "agentRegistry", direction: "upstream"})` |
| `registerIssuer` | **MEDIUM** | CertificateIssuance (precondition) | `contracts/`, `mcp-servers/admin.ts` | `gitnexus_impact({target: "registerIssuer", direction: "upstream"})` |
| `revokeCertificate` | **MEDIUM** | CertificateIssuance (reverse), CertificateVerification (status change) | `contracts/`, `mcp-servers/issue.ts` | `gitnexus_impact({target: "revokeCertificate", direction: "upstream"})` |
| `usedHashes` (mapping) | **HIGH** | CertificateIssuance (duplicate prevention) | `contracts/` | `gitnexus_impact({target: "usedHashes", direction: "upstream"})` |

### Pre-Edit Workflow Example

Before modifying `issueCertificate` in the Solidity contract:

```bash
# 1. Check blast radius
gitnexus_impact({
  target: "issueCertificate",
  direction: "upstream",
  maxDepth: 3
})
# Expected: d=1 → x402 middleware, issue.ts handler, verifyCertificate
#            d=2 → issue_certificate MCP tool, frontend CertificateForm
#            d=3 → university agent, batchIssue tool

# 2. Get full context on the symbol
gitnexus_context({name: "issueCertificate"})

# 3. Read the execution flow
# READ gitnexus://repo/pry-f-eth/process/CertificateIssuance

# 4. Only then: edit the contract
```

### Risk Response Protocol

| Impact Risk | Required Action |
|---|---|
| **LOW** (0-3 callers, 1 module) | Edit freely, run tests |
| **MEDIUM** (4-9 callers, 2 modules) | Notify user, update tests for affected flows |
| **HIGH** (10+ callers, 3+ modules) | MUST explain blast radius to user, get explicit approval |
| **CRITICAL** (affects all flows, cross-contract) | MUST pause, write migration plan, get user approval |

---

## 5. AGENTS.md Updates

Add these sections to `/home/jav/apps/pry-f-eth/AGENTS.md` inside the `<!-- gitnexus:start -->` block:

### New Directives

```markdown
## Pre-Commit Workflow

Before every commit, run IN ORDER:

1. `gitnexus_detect_changes({scope: "unstaged"})`
   — Maps uncommitted diffs to affected symbols and processes.
   — If it shows unexpected affected processes, STOP and investigate.

2. For each changed symbol reported by detect_changes:
   — If risk is HIGH or CRITICAL: run `gitnexus_impact({target: "<symbol>", direction: "upstream", maxDepth: 2})`
   — Report blast radius to user before proceeding.

3. Only commit after resolving all HIGH/CRITICAL warnings with user approval.

## Process Query for Debugging

When investigating a bug or unexpected behavior:

1. `gitnexus_query({query: "<error symptom or feature name>"})`
   — Returns ranked execution flows containing the relevant code.

2. `gitnexus_context({name: "<suspect symbol>"})`
   — Shows callers, callees, and which processes the symbol participates in.

3. Read the full process trace:
   — `gitnexus://repo/pry-f-eth/process/<ProcessName>`

4. For deep dives beyond default trace depth:
   — `gitnexus_cypher({query: "MATCH path = ..."})`

## Agent Card Permissions Audit

When modifying agent cards in `agents/*/agent-card.json`:

1. `gitnexus_context({name: "agentRegistry"})`
   — Verify the permission changes don't break existing tools.

2. `gitnexus_impact({target: "<modified tool name>", direction: "upstream"})`
   — Verify no agent loses access they need.

## Index Freshness

- If any GitNexus tool returns "Index is stale":
  → `npx gitnexus analyze --force`
  → Re-run the failed tool

- After major structural changes (new contracts, new routes, new components):
  → `npx gitnexus analyze --force`
  → Verify the new symbols appear in `gitnexus_query`
```

### Full Updated AGENTS.md Structure

```
<!-- gitnexus:start -->
# GitNexus — Code Intelligence
[existing sections: overview, Always Do, Never Do, Resources, CLI]
[new sections: Pre-Commit Workflow, Process Query for Debugging, 
               Agent Card Permissions Audit, Index Freshness]
<!-- gitnexus:end -->
```

---

## 6. Server Management Scripts

### 6.1 `scripts/gitnexus-start.sh`

```bash
#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
GITNEXUS_DIR="$HOME/tools/gitnexus"
LOG_DIR="/tmp"

echo "==> Starting GitNexus servers for pry-f-eth..."
echo "    Project: $PROJECT_DIR"

# Source NVM if available
if [ -f "$HOME/.nvm/nvm.sh" ]; then
  source "$HOME/.nvm/nvm.sh"
  nvm use 22 2>/dev/null || true
fi

# --- Backend (port 4747) ---
echo "[1/2] Starting backend on port 4747..."

# Kill existing if any
lsof -ti :4747 2>/dev/null | xargs kill -9 2>/dev/null || true
sleep 1

tmux new-session -d -s gitnexus-backend \
  "cd '$GITNEXUS_DIR' && \
   npx gitnexus serve --host 0.0.0.0 --port 4747 2>&1 | \
   tee '$LOG_DIR/gitnexus-backend.log'"

sleep 3

# Verify backend started
if tmux list-sessions 2>/dev/null | grep -q gitnexus-backend; then
  echo "   ✓ Backend session created"
else
  echo "   ✗ Backend session failed to create"
  exit 1
fi

# --- Frontend (port 5173) ---
echo "[2/2] Starting frontend on port 5173..."

# Kill existing if any
lsof -ti :5173 2>/dev/null | xargs kill -9 2>/dev/null || true
sleep 1

tmux new-session -d -s gitnexus-frontend \
  "cd '$GITNEXUS_DIR/gitnexus-web' && \
   npm run dev 2>&1 | \
   tee '$LOG_DIR/gitnexus-frontend.log'"

sleep 5

# Verify frontend started
if tmux list-sessions 2>/dev/null | grep -q gitnexus-frontend; then
  echo "   ✓ Frontend session created"
else
  echo "   ✗ Frontend session failed to create"
  exit 1
fi

echo ""
echo "==> Both servers started successfully"
echo "    Backend:  http://localhost:4747  (API health: curl http://localhost:4747/api/repos)"
echo "    Frontend: http://localhost:5173"
echo "    Logs:     $LOG_DIR/gitnexus-backend.log"
echo "              $LOG_DIR/gitnexus-frontend.log"
echo ""
echo "    tmux sessions:"
tmux list-sessions
```

### 6.2 `scripts/gitnexus-stop.sh`

```bash
#!/usr/bin/env bash
set -euo pipefail

echo "==> Stopping GitNexus servers..."

# Stop tmux sessions
for session in gitnexus-backend gitnexus-frontend; do
  if tmux list-sessions 2>/dev/null | grep -q "$session"; then
    tmux kill-session -t "$session"
    echo "   ✗ Stopped $session"
  else
    echo "   - $session not running"
  fi
done

# Kill any remaining processes on the ports as fallback
for port in 4747 5173; do
  if lsof -ti :"$port" 2>/dev/null; then
    lsof -ti :"$port" | xargs kill -9 2>/dev/null || true
    echo "   ✗ Killed process on port $port"
  fi
done

echo "==> All servers stopped"
```

### 6.3 `scripts/gitnexus-status.sh`

```bash
#!/usr/bin/env bash
set -euo pipefail

echo "==> GitNexus Server Status"
echo ""

# Check tmux sessions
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

# Check ports
echo "  Port checks:"

if command -v curl &>/dev/null; then
  # Backend API
  if curl -sf http://localhost:4747/api/repos >/dev/null 2>&1; then
    echo "    Port 4747 (backend):  RESPONDING"
    REPO_COUNT=$(curl -sf http://localhost:4747/api/repos 2>/dev/null | python3 -c "import sys,json; data=json.load(sys.stdin); print(len(data) if isinstance(data, list) else '?')" 2>/dev/null || echo "?")
    echo "    Indexed repos: $REPO_COUNT"
  else
    echo "    Port 4747 (backend):  NOT RESPONDING"
  fi

  # Frontend
  if curl -sf -o /dev/null http://localhost:5173 2>&1; then
    echo "    Port 5173 (frontend): RESPONDING"
  else
    echo "    Port 5173 (frontend): NOT RESPONDING"
  fi
else
  # Fallback: use lsof to check port listeners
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
if [ -f "$(dirname "$0")/../.gitnexus/meta.json" ]; then
  INDEXED=$(python3 -c "import json; f=open('$(dirname "$0")/../.gitnexus/meta.json'); d=json.load(f); print(d.get('indexedAt', 'unknown'))" 2>/dev/null || echo "unknown")
  echo "    Last indexed: $INDEXED"
else
  echo "    Not indexed (run: npx gitnexus analyze)"
fi

echo ""
# Overall status
if [ "$BACKEND_RUNNING" = true ] && [ "$FRONTEND_RUNNING" = true ]; then
  echo "==> ALL SERVICES RUNNING"
  exit 0
else
  echo "==> SOME SERVICES DOWN"
  exit 1
fi
```

### 6.4 Script Usage

```bash
# Make executable
chmod +x scripts/gitnexus-start.sh scripts/gitnexus-stop.sh scripts/gitnexus-status.sh

# Start servers
./scripts/gitnexus-start.sh

# Check status
./scripts/gitnexus-status.sh

# Stop servers
./scripts/gitnexus-stop.sh
```

### Systemd Unit (Optional)

For automatic startup on system boot, create `/etc/systemd/system/gitnexus.target`:

```ini
[Unit]
Description=GitNexus Code Intelligence Servers
After=network.target

[Service]
Type=oneshot
ExecStart=/home/jav/apps/pry-f-eth/scripts/gitnexus-start.sh
ExecStop=/home/jav/apps/pry-f-eth/scripts/gitnexus-stop.sh
RemainAfterExit=yes
User=jav
WorkingDirectory=/home/jav/apps/pry-f-eth

[Install]
WantedBy=multi-user.target
```

---

## 7. Quick Reference Card

| Task | Command |
|---|---|
| Index project | `npx gitnexus analyze --force` |
| Find execution flows | `gitnexus_query({query: "certificate issuance"})` |
| Check blast radius | `gitnexus_impact({target: "issueCertificate", direction: "upstream"})` |
| Full symbol context | `gitnexus_context({name: "issueCertificate"})` |
| Pre-commit check | `gitnexus_detect_changes({scope: "unstaged"})` |
| Safe rename | `gitnexus_rename({symbol_name: "oldName", new_name: "newName"})` |
| Custom graph query | `gitnexus_cypher({query: "MATCH ..."})` |
| Start servers | `./scripts/gitnexus-start.sh` |
| Stop servers | `./scripts/gitnexus-stop.sh` |
| Check status | `./scripts/gitnexus-status.sh` |
| View index freshness | `gitnexus://repo/pry-f-eth/context` |

---

## 8. Integration Checklist

- [ ] `opencode.json` updated with `gitnexus` MCP server entry
- [ ] `npx gitnexus analyze --force` run and verified (260+ symbols indexed)
- [ ] `scripts/gitnexus-start.sh` created and tested
- [ ] `scripts/gitnexus-stop.sh` created and tested
- [ ] `scripts/gitnexus-status.sh` created and tested
- [ ] `AGENTS.md` updated with Pre-Commit Workflow, Process Query, Agent Card Audit sections
- [ ] `gitnexus_query` tested with "certificate issuance", "x402 payment", "certificate verification"
- [ ] `gitnexus_impact` tested on `issueCertificate`, `x402Middleware`, `agentRegistry`
- [ ] `gitnexus_detect_changes` tested (run `git status` first to ensure clean working tree)
- [ ] All three execution flows traceable through knowledge graph
