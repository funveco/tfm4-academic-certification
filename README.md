# TFM4 — Academic Certification on Blockchain

TFM4 — Academic Certification on Blockchain
Sistema descentralizado de certificación académica que garantiza la autenticidad, trazabilidad y verificación de títulos universitarios sin intermediarios. Construido con Solidity (Foundry), Express API, Next.js y agentes IA con estándar ERC-8004. Implementa pagos x402 con USDC y un diseño inspirado en la estética Ferrari.
Stack: Solidity · Foundry · Express · TypeScript · Next.js · SQLite · ERC-8004 · x402 · MetaMask

---

## link de video: 

https://www.linkedin.com/posts/ing-javier_blockchain-web3-solidity-ugcPost-7462940591098630147-52an?utm_source=share&utm_medium=member_desktop&rcm=ACoAABQYxAwBRbCEFKWhJnceUJMM1VqJ1bbakEk


## Prerequisites

- **Node.js** 18+ and npm
- **Foundry** (forge, anvil, cast) — `curl -L https://foundry.paradigm.xyz | bash && foundryup`
- **MetaMask** browser extension
- **Git**

---

## Quick Start

### 1. Anvil (local blockchain)

```bash
cd sc && anvil
```

### 2. Deploy contracts

```bash
cd sc && forge script script/DeployAll.s.sol --rpc-url http://localhost:8545 --broadcast
```

### 3. Backend

```bash
cp backend/.env.example backend/.env  # then edit RPC & contract addresses
cd backend && npm install && npm run dev
```

### 4. Frontend

```bash
cd web && npm install && npm run dev
```

---

## Tests

```bash
cd sc && forge test              # Solidity unit tests
bash scripts/test-e2e.sh        # Full E2E flow
bash scripts/test-x402-flow.sh  # x402 payment flow
```

---

## Scripts

| Script | Purpose |
|--------|---------|
| `scripts/anvil-start.sh` | Start Anvil |
| `scripts/anvil-stop.sh` | Stop Anvil |
| `scripts/fund-accounts.sh` | Fund test accounts with USDC |
| `scripts/test-e2e.sh` | End-to-end test |
| `scripts/test-x402-flow.sh` | x402 payment test |

---

## Architecture

```
sc/               # Foundry smart contracts
  src/            #   AcademicCertification.sol, MockUSDC.sol
  test/           #   Solidity tests
  script/         #   Deploy scripts
backend/          # Express + ethers.js API
  src/routes/     #   certificates, issuers
  src/services/   #   blockchain.ts
  src/middleware/ #   x402.ts
  src/db/         #   SQLite
web/              # Next.js 14 App Router
  src/app/        #   Pages (issue, issuer, verify, dashboard)
  src/components/ #   UI components + PayButton
  src/contexts/   #   Web3Context
```

---

## Key Design Decisions

- **x402 verification is paid** (5 USDC to validator) via ERC-8004 agent fee model
- **USDC is local-only** — deployed on Anvil via `DeployMockUSDC.s.sol`
- **University issue** bypasses x402 via `/api/issuers/issue-certificate`
- **Student verify** is free
- **Contract addresses** are set at deploy time via `backend/.env`
