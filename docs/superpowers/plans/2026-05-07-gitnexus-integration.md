# GitNexus Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Integrate GitNexus code intelligence into pry-f-eth — configure MCP, index codebase, create server scripts, update AGENTS.md, and verify execution flows and impact analysis.

**Architecture:** GitNexus runs as two servers (backend API on 4747, frontend UI on 5173) managed via tmux. The project-level `opencode.json` declares the `gitnexus` MCP server using `npx -y gitnexus@latest mcp`. Three scripts (`gitnexus-start.sh`, `gitnexus-stop.sh`, `gitnexus-status.sh`) handle server lifecycle. AGENTS.md gets pre-commit, debugging, audit, and freshness directives.

**Tech Stack:** GitNexus (via npx), Node.js 22+, tmux, bash scripts, opencode.json MCP config

---

### Task 1: Configure opencode.json with GitNexus MCP Server

**Files:**
- Modify: `opencode.json`

- [ ] **Step 1: Add gitnexus server to opencode.json**

Current content:
```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": ["superpowers@git+https://github.com/obra/superpowers.git"]
}
```

Replace with:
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

- [ ] **Step 2: Verify JSON is valid**

Run: `python3 -m json.tool /home/jav/apps/pry-f-eth/opencode.json`
Expected: No parse errors, valid JSON output

- [ ] **Step 3: Commit**

```bash
git add opencode.json && git commit -m "feat: add gitnexus and academic-certification MCP servers to opencode.json"
```

---

### Task 2: Create scripts/gitnexus-start.sh

**Files:**
- Create: `scripts/gitnexus-start.sh`

- [ ] **Step 1: Write the start script**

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

lsof -ti :4747 2>/dev/null | xargs kill -9 2>/dev/null || true
sleep 1

tmux new-session -d -s gitnexus-backend \
  "cd '$GITNEXUS_DIR' && \
   npx gitnexus serve --host 0.0.0.0 --port 4747 2>&1 | \
   tee '$LOG_DIR/gitnexus-backend.log'"

sleep 3

if tmux list-sessions 2>/dev/null | grep -q gitnexus-backend; then
  echo "   ✓ Backend session created"
else
  echo "   ✗ Backend session failed to create"
  exit 1
fi

# --- Frontend (port 5173) ---
echo "[2/2] Starting frontend on port 5173..."

lsof -ti :5173 2>/dev/null | xargs kill -9 2>/dev/null || true
sleep 1

tmux new-session -d -s gitnexus-frontend \
  "cd '$GITNEXUS_DIR/gitnexus-web' && \
   npm run dev 2>&1 | \
   tee '$LOG_DIR/gitnexus-frontend.log'"

sleep 5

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

- [ ] **Step 2: Verify script was created**

Run: `head -5 scripts/gitnexus-start.sh`
Expected: Shows `#!/usr/bin/env bash` and first lines

---

### Task 3: Create scripts/gitnexus-stop.sh

**Files:**
- Create: `scripts/gitnexus-stop.sh`

- [ ] **Step 1: Write the stop script**

```bash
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
```

- [ ] **Step 2: Verify script was created**

Run: `head -5 scripts/gitnexus-stop.sh`
Expected: Shows `#!/usr/bin/env bash`

---

### Task 4: Create scripts/gitnexus-status.sh

**Files:**
- Create: `scripts/gitnexus-status.sh`

- [ ] **Step 1: Write the status script**

```bash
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
  if curl -sf http://localhost:4747/api/repos >/dev/null 2>&1; then
    echo "    Port 4747 (backend):  RESPONDING"
    REPO_COUNT=$(curl -sf http://localhost:4747/api/repos 2>/dev/null | python3 -c "import sys,json; data=json.load(sys.stdin); print(len(data) if isinstance(data, list) else '?')" 2>/dev/null || echo "?")
    echo "    Indexed repos: $REPO_COUNT"
  else
    echo "    Port 4747 (backend):  NOT RESPONDING"
  fi

  if curl -sf -o /dev/null http://localhost:5173 2>&1; then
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
if [ -f "$(dirname "$0")/../.gitnexus/meta.json" ]; then
  INDEXED=$(python3 -c "import json; f=open('$(dirname "$0")/../.gitnexus/meta.json'); d=json.load(f); print(d.get('indexedAt', 'unknown'))" 2>/dev/null || echo "unknown")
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
```

- [ ] **Step 2: Verify script was created**

Run: `head -5 scripts/gitnexus-status.sh`
Expected: Shows `#!/usr/bin/env bash`

---

### Task 5: Make scripts executable and verify

**Files:**
- Modify: `scripts/gitnexus-start.sh` (chmod)
- Modify: `scripts/gitnexus-stop.sh` (chmod)
- Modify: `scripts/gitnexus-status.sh` (chmod)

- [ ] **Step 1: Make scripts executable**

Run: `chmod +x scripts/gitnexus-*.sh`

- [ ] **Step 2: Verify executability and shellcheck**

Run: `ls -la scripts/gitnexus-*.sh`
Expected: All three files show `-rwxr-xr-x` permission

Run: `bash -n scripts/gitnexus-start.sh && echo "SYNTAX OK"`
Expected: `SYNTAX OK`

Run: `bash -n scripts/gitnexus-stop.sh && echo "SYNTAX OK"`
Expected: `SYNTAX OK`

Run: `bash -n scripts/gitnexus-status.sh && echo "SYNTAX OK"`
Expected: `SYNTAX OK`

- [ ] **Step 3: Test status script while servers are running**

Run: `./scripts/gitnexus-status.sh`
Expected: Shows both backend and frontend RUNNING, ports RESPONDING

- [ ] **Step 4: Test start script idempotency (should work even if servers already running)**

Run: `./scripts/gitnexus-start.sh`
Expected: Restarts both servers, exits 0

- [ ] **Step 5: Test stop script**

Run: `./scripts/gitnexus-stop.sh`
Expected: Stops both tmux sessions, removes port listeners

- [ ] **Step 6: Restart servers for subsequent tasks**

Run: `./scripts/gitnexus-start.sh`
Expected: Both servers running again

- [ ] **Step 7: Commit**

```bash
git add scripts/gitnexus-start.sh scripts/gitnexus-stop.sh scripts/gitnexus-status.sh
git commit -m "feat: add GitNexus server management scripts (start/stop/status) with tmux"
```

---

### Task 6: Update AGENTS.md with new GitNexus directives

**Files:**
- Modify: `AGENTS.md`

- [ ] **Step 1: Add Pre-Commit Workflow section before `<!-- gitnexus:end -->`**

Insert after line 41 (CLI table closing) and before line 43 (`<!-- gitnexus:end -->`):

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

- [ ] **Step 2: Update Always Do to reference Risk Response Protocol**

Find the first bullet in `## Always Do`:
```
- **MUST run impact analysis before editing any symbol.** Before modifying a function, class, or method, run `gitnexus_impact({target: "symbolName", direction: "upstream"})` and report the blast radius (direct callers, affected processes, risk level) to the user.
```

Replace with:
```
- **MUST run impact analysis before editing any symbol.** Before modifying a function, class, or method, run `gitnexus_impact({target: "symbolName", direction: "upstream"})` and report the blast radius (direct callers, affected processes, risk level) to the user.
- **Risk Response Protocol:** LOW risk → edit freely, run tests. MEDIUM → notify user, update affected tests. HIGH → explain blast radius, get explicit approval. CRITICAL → pause, write migration plan, get approval.
```

- [ ] **Step 3: Update the stats line**

Find:
```
This project is indexed by GitNexus as **pry-f-eth** (260 symbols, 251 relationships, 0 execution flows).
```

Replace with:
```
This project is indexed by GitNexus as **pry-f-eth** (260+ symbols, 250+ relationships, 0 execution flows — no .git repo, flows require git history). Use the GitNexus MCP tools to understand code, assess impact, and navigate safely.
```

- [ ] **Step 4: Verify AGENTS.md structure is valid**

Run: `grep -c 'gitnexus:start' AGENTS.md && grep -c 'gitnexus:end' AGENTS.md`
Expected: Both return 1 (one opening, one closing marker)

Run: `wc -l AGENTS.md`
Expected: 80-100 lines (was 43, adding ~50 lines)

- [ ] **Step 5: Commit**

```bash
git add AGENTS.md && git commit -m "docs: add Pre-Commit Workflow, Process Query, Agent Card Audit, Index Freshness directives to AGENTS.md"
```

---

### Task 7: Index the project with npx gitnexus analyze

**Files:**
- No file changes — indexing command only

- [ ] **Step 1: Ensure Node 22 is active**

Run: `source ~/.nvm/nvm.sh && nvm use 22 && node --version`
Expected: `v22.22.2`

- [ ] **Step 2: Index the project with force flag**

Run: `cd /home/jav/apps/pry-f-eth && npx gitnexus analyze --force --skip-git 2>&1`
Expected: Output shows "Repository indexed successfully" with node and edge counts

- [ ] **Step 3: Verify index content**

Run: `python3 -c "import json; f=open('/home/jav/apps/pry-f-eth/.gitnexus/meta.json'); d=json.load(f); print('Files:', d.get('stats',{}).get('files')); print('Nodes:', d.get('stats',{}).get('nodes')); print('Edges:', d.get('stats',{}).get('edges'))"`
Expected: Files > 10, Nodes > 180, Edges > 170

- [ ] **Step 4: Verify critical directories are indexed**

Run: `python3 -c "import json; f=open('/home/jav/apps/pry-f-eth/.gitnexus/meta.json'); d=json.load(f); print(d.get('stats',{}))"`
Expected: Shows stats object with files count reflecting contracts/, backend/src/, frontend/src/, agents/, docs/superpowers/specs/

---

### Task 8: Verify execution flow queries

**Files:**
- No file changes — API verification tests

- [ ] **Step 1: Ensure backend is running**

Run: `curl -sf http://localhost:4747/api/repos | python3 -m json.tool`
Expected: JSON array with `pry-f-eth` repo object

- [ ] **Step 2: Test gitnexus_query with "certificate issuance"**

Use the gitnexus_query tool:
- query: "certificate issuance flow from MCP to blockchain"
- Expected: Returns execution flows with process steps involving issueCertificate, issue_certificate, CertificateIssued

- [ ] **Step 3: Test gitnexus_query with "x402 payment"**

Use the gitnexus_query tool:
- query: "x402 payment middleware flow"
- Expected: Returns processes involving x402Middleware, QuoteEngine

- [ ] **Step 4: Test gitnexus_query with "certificate verification"**

Use the gitnexus_query tool:
- query: "certificate verification by hash or id"
- Expected: Returns processes involving verifyCertificate, verifyCertificateById, hashToCertificateId

---

### Task 9: Verify impact analysis on critical symbols

**Files:**
- No file changes — API verification tests

- [ ] **Step 1: Test gitnexus_impact on issueCertificate (HIGH risk)**

Use the gitnexus_impact tool:
- target: "issueCertificate"
- direction: "upstream"
- maxDepth: 3
- Expected: Returns affected symbols grouped by depth, risk assessment (HIGH or CRITICAL), affected modules (contracts/, mcp-servers/, backend/, frontend/)

- [ ] **Step 2: Test gitnexus_impact on x402Middleware (HIGH risk)**

Use the gitnexus_impact tool:
- target: "x402Middleware"
- direction: "upstream"
- maxDepth: 3
- Expected: Returns d=1 callers, affected processes (X402PaymentFlow), risk assessment HIGH

- [ ] **Step 3: Test gitnexus_impact on agentRegistry (MEDIUM risk)**

Use the gitnexus_impact tool:
- target: "agentRegistry"
- direction: "upstream"
- Expected: Returns callers, affected processes, risk MEDIUM

- [ ] **Step 4: Test gitnexus_impact on registerIssuer (MEDIUM risk)**

Use the gitnexus_impact tool:
- target: "registerIssuer"
- direction: "upstream"
- Expected: Returns callers in contracts/ and mcp-servers/admin.ts

- [ ] **Step 5: Test gitnexus_impact on revokeCertificate (MEDIUM risk)**

Use the gitnexus_impact tool:
- target: "revokeCertificate"
- direction: "upstream"
- Expected: Returns callers in contracts/ and mcp-servers/issue.ts

- [ ] **Step 6: Test gitnexus_impact on usedHashes mapping (HIGH risk)**

Use the gitnexus_impact tool:
- target: "usedHashes"
- direction: "upstream"
- Expected: Returns callers in contracts/ (duplicate prevention logic)

---

### Task 10: Verify gitnexus_detect_changes

**Files:**
- No file changes — API verification test

- [ ] **Step 1: Confirm working tree is clean**

Run: `cd /home/jav/apps/pry-f-eth && git status`
Expected: "nothing to commit, working tree clean" (or minimal staged files)

- [ ] **Step 2: Run detect_changes with unstaged scope**

Use the gitnexus_detect_changes tool:
- scope: "unstaged"
- Expected: Returns changed symbols and affected processes (may be empty if clean)

- [ ] **Step 3: Verify tool returns expected structure**

The response should include:
- changed_symbols: array
- affected_processes: array
- risk_summary: string (LOW/MEDIUM/HIGH/CRITICAL)

- [ ] **Step 4: Re-index after structural changes (future-proofing test)**

Run: `cd /home/jav/apps/pry-f-eth && npx gitnexus analyze --force --skip-git 2>&1`
Expected: Completes successfully (this captures any changes made during plan implementation)

---

### Task 11: Final Integration Checklist Verification

**Files:**
- Check all plan artifacts exist

- [ ] **Step 1: Verify opencode.json has gitnexus server**

Run: `python3 -c "import json; f=open('opencode.json'); d=json.load(f); print('gitnexus' in d.get('mcpServers',{}))"`
Expected: True

- [ ] **Step 2: Verify all 3 scripts exist and are executable**

Run: `ls -la scripts/gitnexus-*.sh`
Expected: 3 files, all executable (-rwxr-xr-x)

- [ ] **Step 3: Verify AGENTS.md has all 4 new sections**

Run: `grep -c 'Pre-Commit Workflow' AGENTS.md && grep -c 'Process Query for Debugging' AGENTS.md && grep -c 'Agent Card Permissions Audit' AGENTS.md && grep -c 'Index Freshness' AGENTS.md`
Expected: All return 1

- [ ] **Step 4: Verify backend API responds**

Run: `curl -sf http://localhost:4747/api/repos | python3 -c "import sys,json; d=json.load(sys.stdin); print(d[0]['name'] if isinstance(d, list) and len(d) > 0 else 'empty')"`
Expected: `pry-f-eth`

- [ ] **Step 5: Verify frontend serves**

Run: `curl -sf -o /dev/null -w '%{http_code}' http://localhost:5173`
Expected: `200`

- [ ] **Step 6: Verify index has nodes and edges**

Run: `python3 -c "import json; f=open('.gitnexus/meta.json'); d=json.load(f); s=d.get('stats',{}); print(f'Files: {s.get(\"files\")}, Nodes: {s.get(\"nodes\")}, Edges: {s.get(\"edges\")}')"`
Expected: Files > 0, Nodes > 0, Edges > 0

- [ ] **Step 7: Final commit with remaining artifacts**

Run: `git add -A && git commit -m "feat: complete GitNexus integration - MCP config, server scripts, AGENTS.md directives, project indexing"`
Expected: Commit created (or "nothing to commit" if already committed)
