# Backend Architecture — Academic Certification DApp

**Project:** TFM 4 — Certificación Académica Digital con Blockchain
**Date:** 2026-05-07
**Stack:** TypeScript, Express, SQLite, viem, SIWE (EIP-4361), x402
**Target Chain:** Anvil (local, Chain ID 31337), Polygon (testnet/prod)

---

## 1. Directory Structure

```
backend/
├── src/
│   ├── index.ts                    # Express app entry point
│   ├── config/
│   │   ├── chain.ts                # RPC, contract addresses, chain config
│   │   └── fees.ts                 # x402 fee constants per operation
│   ├── routes/
│   │   ├── certificates.ts         # Issue, verify, revoke, list
│   │   ├── payments.ts             # x402 init/confirm endpoints
│   │   └── agents.ts               # ERC-8004 agent listing
│   ├── middleware/
│   │   ├── x402.ts                 # Pay-per-use payment guard
│   │   ├── auth.ts                 # SIWE (EIP-4361) verification
│   │   └── rateLimit.ts            # Per-wallet rate limiting
│   ├── services/
│   │   ├── blockchain.ts           # viem contract read/write wrapper
│   │   ├── certificate.ts          # Certificate business logic
│   │   └── payment.ts              # x402 payment verification & receipts
│   ├── db/
│   │   ├── schema.ts               # Kysely/migration schema definitions
│   │   ├── migrations/
│   │   │   ├── 001_certificates.sql
│   │   │   ├── 002_agents.sql
│   │   │   └── 003_payments.sql
│   │   └── connection.ts           # SQLite connection pool
│   └── indexer/
│       ├── service.ts              # Event polling coordinator
│       └── handlers.ts             # Per-event-type DB sync handlers
├── package.json
└── tsconfig.json
```

---

## 2. API Endpoints

### 2.1 Route Map

| Method | Path | Auth | x402 | Description |
|--------|------|------|------|-------------|
| POST | `/api/certificates/issue` | SIWE (university) | Yes | Issue new certificate on-chain |
| GET | `/api/certificates/:id` | None | No | Get certificate details from DB |
| POST | `/api/certificates/verify` | None | No | Verify certificate hash on-chain |
| POST | `/api/certificates/revoke` | SIWE (university) | Yes | Revoke certificate on-chain |
| GET | `/api/certificates` | None | No | List certificates by wallet |
| POST | `/api/payments/x402/init` | SIWE | No | Get payment quote |
| POST | `/api/payments/x402/confirm` | SIWE | No | Confirm x402 payment receipt |
| GET | `/api/agents` | None | No | List registered ERC-8004 agents |

### 2.2 Entry Point

```typescript
// src/index.ts
import express from 'express';
import cors from 'cors';
import { certificateRouter } from './routes/certificates';
import { paymentRouter } from './routes/payments';
import { agentRouter } from './routes/agents';
import { errorHandler } from './middleware/errorHandler';
import { startIndexer } from './indexer/service';

const app = express();

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.use('/api/certificates', certificateRouter);
app.use('/api/payments', paymentRouter);
app.use('/api/agents', agentRouter);

app.use(errorHandler);

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`Backend listening on port ${PORT}`);
  startIndexer().catch(console.error);
});
```

### 2.3 POST /api/certificates/issue

```typescript
// src/routes/certificates.ts (excerpt)
import { Router } from 'express';
import { siweAuth } from '../middleware/auth';
import { x402Guard } from '../middleware/x402';
import { certificateService } from '../services/certificate';
import { config } from '../config/fees';

export const certificateRouter = Router();

certificateRouter.post(
  '/issue',
  siweAuth({ requiredRole: 'university' }),
  x402Guard({ expectedAmountWei: config.issueCertificateFeeWei }),
  async (req, res) => {
    const {
      certificateHash,
      recipientAddress,
      certificateType,
      programName,
      expiryDate,
      metadataURI,
    } = req.body;

    const issuerWallet = req.wallet; // set by siweAuth

    const result = await certificateService.issue({
      certificateHash: certificateHash as `0x${string}`,
      recipientAddress: recipientAddress as `0x${string}`,
      certificateType,
      programName,
      expiryDate: expiryDate ?? 0,
      metadataURI: metadataURI ?? '',
      issuerWallet,
    });

    res.status(201).json({
      certificateId: result.certificateId,
      transactionHash: result.txHash,
      status: 'issued',
    });
  }
);
```

### 2.4 GET /api/certificates/:id

```typescript
certificateRouter.get('/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    return res.status(400).json({ error: 'Invalid certificate ID' });
  }

  const cert = await certificateService.getById(id);
  if (!cert) {
    return res.status(404).json({ error: 'Certificate not found' });
  }

  res.json(cert);
});
```

### 2.5 POST /api/certificates/verify

```typescript
certificateRouter.post('/verify', async (req, res) => {
  const { certificateHash } = req.body;
  if (!certificateHash || typeof certificateHash !== 'string') {
    return res.status(400).json({ error: 'certificateHash required' });
  }

  const result = await certificateService.verify(certificateHash as `0x${string}`);

  res.json({
    exists: result.exists,
    isValid: result.isValid,
    status: result.status,
    issuer: result.issuer,
    recipient: result.recipient,
    expiryDate: result.expiryDate,
  });
});
```

### 2.6 POST /api/certificates/revoke

```typescript
certificateRouter.post(
  '/revoke',
  siweAuth({ requiredRole: 'university' }),
  x402Guard({ expectedAmountWei: config.revokeCertificateFeeWei }),
  async (req, res) => {
    const { certificateHash, reason } = req.body;

    const result = await certificateService.revoke({
      certificateHash: certificateHash as `0x${string}`,
      reason: reason ?? 'No reason provided',
      revokerWallet: req.wallet,
    });

    res.json({
      certificateId: result.certificateId,
      transactionHash: result.txHash,
      status: 'revoked',
    });
  }
);
```

### 2.7 GET /api/certificates?wallet=

```typescript
certificateRouter.get('/', async (req, res) => {
  const wallet = req.query.wallet as string | undefined;
  if (!wallet || !/^0x[a-fA-F0-9]{40}$/.test(wallet)) {
    return res.status(400).json({ error: 'Valid wallet address required' });
  }

  const certs = await certificateService.listByWallet(wallet.toLowerCase() as `0x${string}`);
  res.json({ certificates: certs, count: certs.length });
});
```

### 2.8 Payment Endpoints

```typescript
// src/routes/payments.ts
import { Router } from 'express';
import { siweAuth } from '../middleware/auth';
import { paymentService } from '../services/payment';
import { config } from '../config/fees';

export const paymentRouter = Router();

paymentRouter.post(
  '/x402/init',
  siweAuth(),
  async (req, res) => {
    const { operation } = req.body;

    const feeTable: Record<string, bigint> = {
      issue_certificate: config.issueCertificateFeeWei,
      revoke_certificate: config.revokeCertificateFeeWei,
    };

    const amountWei = feeTable[operation];
    if (!amountWei) {
      return res.status(400).json({ error: `Unknown operation: ${operation}` });
    }

    const quote = await paymentService.createQuote({
      fromWallet: req.wallet,
      amountWei,
      chainId: BigInt(config.chainId),
      recipientWallet: config.serverWallet,
    });

    res.json(quote);
  }
);

paymentRouter.post(
  '/x402/confirm',
  siweAuth(),
  async (req, res) => {
    const { txHash, operation, metadata } = req.body;

    const valid = await paymentService.verifyTransaction({
      txHash: txHash as `0x${string}`,
      expectedAmountWei: config.issueCertificateFeeWei,
      expectedRecipient: config.serverWallet,
    });

    if (!valid) {
      return res.status(402).json({ error: 'Payment verification failed' });
    }

    const receipt = await paymentService.saveReceipt({
      txHash: txHash as `0x${string}`,
      fromWallet: req.wallet,
      toWallet: config.serverWallet,
      amountWei: config.issueCertificateFeeWei,
      operation,
      metadata,
    });

    res.json({ status: 'confirmed', receiptId: receipt.id });
  }
);
```

### 2.9 GET /api/agents

```typescript
// src/routes/agents.ts
import { Router } from 'express';
import { db } from '../db/connection';

export const agentRouter = Router();

agentRouter.get('/', async (_req, res) => {
  const agents = db
    .prepare('SELECT agentId, role, wallet, name, registeredAt FROM agents ORDER BY registeredAt DESC')
    .all();

  res.json({ agents });
});
```

---

## 3. Database Schema (SQLite)

### 3.1 certificates

```sql
-- src/db/migrations/001_certificates.sql
CREATE TABLE IF NOT EXISTS certificates (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  token_id          INTEGER NOT NULL UNIQUE,
  certificate_hash  TEXT NOT NULL,
  issuer_wallet     TEXT NOT NULL,
  recipient_wallet  TEXT NOT NULL,
  certificate_type  TEXT NOT NULL CHECK (certificate_type IN (
    'Diploma', 'Certificate', 'Badge', 'Transcript', 'Recognition', 'Professional'
  )),
  program_name      TEXT NOT NULL,
  metadata_uri      TEXT NOT NULL DEFAULT '',
  issued_at         INTEGER NOT NULL,
  expiry_date       INTEGER NOT NULL DEFAULT 0,
  status            TEXT NOT NULL DEFAULT 'Valid' CHECK (status IN ('Valid', 'Revoked', 'Expired')),
  revoked_at        INTEGER,
  revoke_reason     TEXT,
  tx_hash_issue     TEXT NOT NULL,
  tx_hash_revoke    TEXT,
  created_at        TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_certificates_issuer ON certificates(issuer_wallet);
CREATE INDEX idx_certificates_recipient ON certificates(recipient_wallet);
CREATE INDEX idx_certificates_hash ON certificates(certificate_hash);
CREATE INDEX idx_certificates_status ON certificates(status);
```

### 3.2 agents

```sql
-- src/db/migrations/002_agents.sql
CREATE TABLE IF NOT EXISTS agents (
  agent_id        INTEGER PRIMARY KEY,
  role            TEXT NOT NULL CHECK (role IN ('university', 'validator', 'client', 'admin')),
  wallet          TEXT NOT NULL UNIQUE,
  name            TEXT NOT NULL DEFAULT '',
  did             TEXT,
  endpoint        TEXT,
  registered_at   INTEGER NOT NULL,
  last_active_at  INTEGER,
  status          TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Suspended', 'Revoked')),
  created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_agents_wallet ON agents(wallet);
CREATE INDEX idx_agents_role ON agents(role);
```

### 3.3 payments

```sql
-- src/db/migrations/003_payments.sql
CREATE TABLE IF NOT EXISTS payments (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  payment_id      TEXT NOT NULL UNIQUE,
  from_wallet     TEXT NOT NULL,
  to_wallet       TEXT NOT NULL,
  amount_wei      TEXT NOT NULL,
  token           TEXT NOT NULL DEFAULT '0x0000000000000000000000000000000000000000',
  certificate_id  INTEGER,
  operation       TEXT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'failed')),
  tx_hash         TEXT NOT NULL,
  block_number    INTEGER,
  chain_id        INTEGER NOT NULL DEFAULT 31337,
  metadata        TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  confirmed_at    TEXT,
  FOREIGN KEY (certificate_id) REFERENCES certificates(token_id)
);

CREATE INDEX idx_payments_from ON payments(from_wallet);
CREATE INDEX idx_payments_tx_hash ON payments(tx_hash);
CREATE INDEX idx_payments_status ON payments(status);
```

### 3.4 Connection

```typescript
// src/db/connection.ts
import Database from 'better-sqlite3';
import path from 'path';

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../../data/academic.db');

let db: Database.Database;

export function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    runMigrations(db);
  }
  return db;
}

function runMigrations(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      applied_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  const migrations = [
    '001_certificates.sql',
    '002_agents.sql',
    '003_payments.sql',
  ];

  const applied = new Set(
    db.prepare('SELECT name FROM _migrations').all().map((r: any) => r.name)
  );

  for (const name of migrations) {
    if (!applied.has(name)) {
      const sql = readMigration(name);
      db.exec(sql);
      db.prepare('INSERT INTO _migrations (name) VALUES (?)').run(name);
      console.log(`Migration applied: ${name}`);
    }
  }
}

function readMigration(name: string): string {
  const fs = require('fs');
  return fs.readFileSync(path.join(__dirname, 'migrations', name), 'utf-8');
}
```

---

## 4. Event Indexing Service

Polls the chain for `AcademicCertification.sol` events and syncs to the local SQLite DB.

### 4.1 Events to Index

| Event | Action |
|-------|--------|
| `CertificateIssued(certificateId, certificateHash, recipient, issuer, certType)` | Insert/update certificate row |
| `CertificateRevoked(certificateId, reason, revokedBy)` | Update certificate status & revocation fields |
| `CertificateVerified(certificateId, verifier)` | Increment verification counter |
| `IssuerRegistered(issuerAddress, name, country)` | Upsert agent row |
| `IssuerVerified(issuerAddress)` | Update agent status |
| `IssuerStatusChanged(issuerAddress, newStatus)` | Update agent status |

### 4.2 Service Implementation

```typescript
// src/indexer/service.ts
import { createPublicClient, http, parseAbiItem } from 'viem';
import { anvil } from 'viem/chains';
import { getDb } from '../db/connection';
import { CONTRACT_ADDRESS, CONTRACT_ABI, RPC_URL } from '../config/chain';
import { handleCertificateIssued, handleCertificateRevoked } from './handlers';

const EVENTS = [
  'event CertificateIssued(uint256 indexed certificateId, bytes32 indexed certificateHash, address indexed recipient, address issuer, uint8 certType)',
  'event CertificateRevoked(uint256 indexed certificateId, string reason, address revokedBy)',
  'event CertificateVerified(uint256 indexed certificateId, address verifier)',
  'event IssuerRegistered(address indexed issuerAddress, string name, string country)',
  'event IssuerVerified(address indexed issuerAddress)',
  'event IssuerStatusChanged(address indexed issuerAddress, uint8 newStatus)',
];

const POLL_INTERVAL_MS = Number(process.env.INDEXER_POLL_MS || 5000);
const CONFIRMATIONS = Number(process.env.INDEXER_CONFIRMATIONS || 2);

export async function startIndexer() {
  const client = createPublicClient({
    chain: anvil,
    transport: http(RPC_URL),
  });

  let lastProcessedBlock = Number(process.env.INDEXER_START_BLOCK || 0);

  const db = getDb();
  const row = db.prepare('SELECT value FROM indexer_state WHERE key = ?').get('lastBlock') as any;
  if (row) {
    lastProcessedBlock = Number(row.value);
  }

  console.log(`Indexer starting from block ${lastProcessedBlock}, polling every ${POLL_INTERVAL_MS}ms`);

  const poll = async () => {
    try {
      const currentBlock = await client.getBlockNumber();
      const toBlock = Number(currentBlock) - CONFIRMATIONS;

      if (toBlock <= lastProcessedBlock) return;

      console.log(`Indexer scanning blocks ${lastProcessedBlock + 1} → ${toBlock}`);

      const logs = await client.getLogs({
        address: CONTRACT_ADDRESS,
        events: EVENTS.map((e) => parseAbiItem(e)),
        fromBlock: BigInt(lastProcessedBlock + 1),
        toBlock: BigInt(toBlock),
      });

      for (const log of logs) {
        await processLog(client, log);
      }

      lastProcessedBlock = toBlock;
      db.prepare('REPLACE INTO indexer_state (key, value) VALUES (?, ?)').run(
        'lastBlock',
        String(lastProcessedBlock)
      );
    } catch (err) {
      console.error('Indexer poll error:', err);
    }
  };

  await poll();
  setInterval(poll, POLL_INTERVAL_MS);
}

async function processLog(client: any, log: any) {
  switch (log.eventName) {
    case 'CertificateIssued':
      await handleCertificateIssued(client, log);
      break;
    case 'CertificateRevoked':
      await handleCertificateRevoked(client, log);
      break;
    case 'IssuerRegistered':
      await handleIssuerRegistered(client, log);
      break;
    case 'IssuerVerified':
      await handleIssuerVerified(client, log);
      break;
    case 'IssuerStatusChanged':
      await handleIssuerStatusChanged(client, log);
      break;
    default:
      break;
  }
}
```

### 4.3 Event Handlers

```typescript
// src/indexer/handlers.ts
import { getContract } from 'viem';
import { getDb } from '../db/connection';
import { CONTRACT_ABI, CONTRACT_ADDRESS } from '../config/chain';

const CERT_TYPE_MAP: Record<number, string> = {
  0: 'Diploma', 1: 'Certificate', 2: 'Badge',
  3: 'Transcript', 4: 'Recognition', 5: 'Professional',
};

export async function handleCertificateIssued(client: any, log: any) {
  const { certificateId, certificateHash, recipient, issuer, certType } = log.args;

  const db = getDb();
  const existing = db.prepare('SELECT id FROM certificates WHERE token_id = ?').get(Number(certificateId));

  if (existing) return;

  db.prepare(`
    INSERT INTO certificates (token_id, certificate_hash, issuer_wallet, recipient_wallet,
      certificate_type, program_name, metadata_uri, issued_at, status, tx_hash_issue)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Valid', ?)
  `).run(
    Number(certificateId),
    certificateHash,
    issuer,
    recipient,
    CERT_TYPE_MAP[Number(certType)] || 'Diploma',
    '', // programName fetched via contract
    '', // metadataURI fetched via contract
    Number(log.blockNumber),
    log.transactionHash,
  );
}

export async function handleCertificateRevoked(_client: any, log: any) {
  const { certificateId, reason, revokedBy } = log.args;

  const db = getDb();
  db.prepare(`
    UPDATE certificates SET status = 'Revoked', revoked_at = ?, revoke_reason = ?, tx_hash_revoke = ?
    WHERE token_id = ?
  `).run(
    Number(log.blockNumber),
    reason,
    log.transactionHash,
    Number(certificateId),
  );
}
```

### 4.4 Indexer State Tracking

```sql
CREATE TABLE IF NOT EXISTS indexer_state (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
```

---

## 5. x402 Middleware

### 5.1 Payment Guard Middleware

```typescript
// src/middleware/x402.ts
import { Request, Response, NextFunction } from 'express';
import { createPublicClient, http, parseAbiItem, getAddress } from 'viem';
import { anvil } from 'viem/chains';
import { config } from '../config/chain';
import { getDb } from '../db/connection';

interface x402GuardParams {
  expectedAmountWei: bigint;
  expectedToken?: `0x${string}`;
}

interface ProofOfPayment {
  fromAddress: `0x${string}`;
  toAddress: `0x${string}`;
  chainId: string;
  txHash: `0x${string}`;
}

const ERC20_TRANSFER_EVENT = parseAbiItem(
  'event Transfer(address indexed from, address indexed to, uint256 value)'
);

export function x402Guard(params: x402GuardParams) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const popHeader = req.headers['x-proof-of-payment'];
      if (!popHeader) {
        return res.status(402).json({
          error: 'x402_payment_required',
          x402: {
            amountWei: params.expectedAmountWei.toString(),
            token: params.expectedToken ?? '0x0000000000000000000000000000000000000000',
            recipient: config.serverWallet,
            chainId: config.chainId,
          },
        });
      }

      let pop: ProofOfPayment;
      try {
        pop = JSON.parse(typeof popHeader === 'string' ? popHeader : popHeader[0]);
      } catch {
        return res.status(400).json({ error: 'Invalid x-proof-of-payment header' });
      }

      if (
        !pop.fromAddress || !pop.toAddress || !pop.txHash
      ) {
        return res.status(400).json({ error: 'Malformed proofOfPayment' });
      }

      const client = createPublicClient({
        chain: anvil,
        transport: http(config.rpcUrl),
      });

      const receipt = await client.getTransactionReceipt({ hash: pop.txHash });
      if (!receipt || receipt.status !== 'success') {
        return res.status(402).json({ error: 'x402_payment_not_confirmed' });
      }

      const isNativeEth = params.expectedToken === undefined
        || params.expectedToken === '0x0000000000000000000000000000000000000000';

      if (isNativeEth) {
        const tx = await client.getTransaction({ hash: pop.txHash });
        if (!tx) {
          return res.status(402).json({ error: 'Transaction not found' });
        }
        if (
          getAddress(tx.to!) !== getAddress(config.serverWallet) ||
          tx.value < params.expectedAmountWei
        ) {
          return res.status(402).json({ error: 'x402_payment_insufficient' });
        }
      } else {
        const transferLog = receipt.logs.find(
          (l) =>
            l.address.toLowerCase() === params.expectedToken!.toLowerCase() &&
            l.eventName === 'Transfer'
        );

        if (!transferLog) {
          return res.status(402).json({ error: 'x402_payment_transfer_not_found' });
        }

        const { from, to, value } = transferLog.args;
        if (
          getAddress(from) !== getAddress(pop.fromAddress) ||
          getAddress(to) !== getAddress(config.serverWallet) ||
          value < params.expectedAmountWei
        ) {
          return res.status(402).json({ error: 'x402_payment_mismatch' });
        }
      }

      const db = getDb();
      db.prepare(`
        INSERT OR IGNORE INTO payments (payment_id, from_wallet, to_wallet, amount_wei,
          token, operation, status, tx_hash, chain_id)
        VALUES (?, ?, ?, ?, ?, ?, 'confirmed', ?, ?)
      `).run(
        pop.txHash,
        pop.fromAddress,
        pop.toAddress,
        params.expectedAmountWei.toString(),
        params.expectedToken ?? '0x0000000000000000000000000000000000000000',
        req.path,
        pop.txHash,
        config.chainId,
      );

      req.body = req.body || {};
      req.body.proofOfPayment = pop;
      next();
    } catch (err) {
      console.error('x402 middleware error:', err);
      return res.status(500).json({ error: 'Payment verification server error' });
    }
  };
}
```

### 5.2 Rate Limiting by Wallet

```typescript
// src/middleware/rateLimit.ts
import { Request, Response, NextFunction } from 'express';

const walletRateMap = new Map<string, { count: number; resetAt: number }>();

interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
}

export function walletRateLimit(config: RateLimitConfig) {
  return (req: Request, res: Response, next: NextFunction) => {
    const wallet = req.wallet || req.ip || 'anonymous';
    const now = Date.now();

    let entry = walletRateMap.get(wallet);

    if (!entry || now > entry.resetAt) {
      entry = { count: 0, resetAt: now + config.windowMs };
      walletRateMap.set(wallet, entry);
    }

    entry.count++;

    if (entry.count > config.maxRequests) {
      return res.status(429).json({
        error: 'rate_limit_exceeded',
        retryAfterMs: entry.resetAt - now,
      });
    }

    next();
  };
}

// Periodic cleanup every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of walletRateMap) {
    if (now > entry.resetAt) walletRateMap.delete(key);
  }
}, 300_000);
```

---

## 6. Wallet Auth (SIWE — EIP-4361)

### 6.1 Auth Middleware

```typescript
// src/middleware/auth.ts
import { Request, Response, NextFunction } from 'express';
import { SiweMessage, generateNonce } from 'siwe';
import { createPublicClient, http, verifyMessage } from 'viem';
import { anvil } from 'viem/chains';
import { config } from '../config/chain';

const nonceStore = new Map<string, { nonce: string; expiresAt: number }>();
const sessionStore = new Map<string, { wallet: `0x${string}`; role: string; expiresAt: number }>();

declare global {
  namespace Express {
    interface Request {
      wallet?: `0x${string}`;
      sessionNonce?: string;
    }
  }
}

// GET /api/auth/nonce — returns a fresh nonce
export function nonceHandler(_req: Request, res: Response) {
  const nonce = generateNonce();
  const key = `nonce:${nonce}`;
  nonceStore.set(key, { nonce, expiresAt: Date.now() + 300_000 });
  res.json({ nonce });
}

// POST /api/auth/login — verifies SIWE message and creates session
export async function loginHandler(req: Request, res: Response) {
  const { message, signature } = req.body;

  if (!message || !signature) {
    return res.status(400).json({ error: 'Message and signature required' });
  }

  try {
    const siwe = new SiweMessage(message);
    const fields = await siwe.verify({ signature });

    if (fields.data.chainId !== config.chainId) {
      return res.status(400).json({ error: 'Wrong chain ID' });
    }

    const wallet = fields.data.address.toLowerCase() as `0x${string}`;

    const sessionToken = crypto.randomUUID();
    sessionStore.set(sessionToken, {
      wallet,
      role: fields.data.resources?.[0] || 'client',
      expiresAt: Date.now() + 86_400_000, // 24h
    });

    res.json({
      sessionToken,
      wallet,
      expiresAt: Date.now() + 86_400_000,
    });
  } catch (err: any) {
    console.error('SIWE login error:', err);
    res.status(401).json({ error: 'Signature verification failed' });
  }
}

// Auth middleware — validates session token or SIWE signature
export function siweAuth(opts?: { requiredRole?: string }) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({ error: 'Authorization header required' });
    }

    const [scheme, token] = authHeader.split(' ');

    if (scheme === 'Bearer') {
      const session = sessionStore.get(token);
      if (!session || Date.now() > session.expiresAt) {
        sessionStore.delete(token);
        return res.status(401).json({ error: 'Session expired or invalid' });
      }

      if (opts?.requiredRole && session.role !== opts.requiredRole) {
        return res.status(403).json({ error: `Role ${opts.requiredRole} required` });
      }

      req.wallet = session.wallet;
      return next();
    }

    return res.status(401).json({ error: 'Unsupported auth scheme' });
  };
}
```

### 6.2 SIWE Frontend Signing (client-side reference)

```typescript
// web/src/lib/siwe.ts
import { SiweMessage } from 'siwe';

export async function createSiweMessage(
  address: `0x${string}`,
  chainId: number,
  statement: string,
  resources?: string[]
): Promise<string> {
  const res = await fetch('/api/auth/nonce');
  const { nonce } = await res.json();

  const message = new SiweMessage({
    domain: window.location.host,
    address,
    statement,
    uri: window.location.origin,
    version: '1',
    chainId,
    nonce,
    resources,
  });

  return message.prepareMessage();
}

export async function loginWithSiwe(
  address: `0x${string}`,
  chainId: number,
  signMessage: (msg: string) => Promise<`0x${string}`>
): Promise<{ sessionToken: string }> {
  const message = await createSiweMessage(
    address,
    chainId,
    'Sign in to Academic Certification DApp',
    ['university']
  );

  const signature = await signMessage(message);

  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, signature }),
  });

  return res.json();
}
```

---

## 7. Services Layer

### 7.1 Blockchain Service

```typescript
// src/services/blockchain.ts
import { createPublicClient, createWalletClient, http, getContract } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { anvil } from 'viem/chains';
import { config } from '../config/chain';
import { abi } from '../config/abi';

const publicClient = createPublicClient({
  chain: anvil,
  transport: http(config.rpcUrl),
});

function getIssuerClient(privateKey: `0x${string}`) {
  const account = privateKeyToAccount(privateKey);
  return createWalletClient({
    account,
    chain: anvil,
    transport: http(config.rpcUrl),
  });
}

const contract = (client?: any) =>
  getContract({
    address: config.contractAddress,
    abi,
    client: client ?? publicClient,
  });

export const blockchainService = {
  async issueCertificate(
    issuerPk: `0x${string}`,
    certificateHash: `0x${string}`,
    recipientAddress: `0x${string}`,
    certType: number,
    programName: string,
    expiryDate: number,
    metadataURI: string,
  ) {
    const walletClient = getIssuerClient(issuerPk);
    const c = contract(walletClient);

    const hash = await c.write.issueCertificate([
      certificateHash,
      recipientAddress,
      certType,
      programName,
      expiryDate,
      metadataURI,
    ]);

    const receipt = await publicClient.waitForTransactionReceipt({ hash });
    return { txHash: receipt.transactionHash, certificateId: 0 };
  },

  async verifyCertificate(certificateHash: `0x${string}`) {
    const c = contract();
    const result = await c.read.verifyCertificate([certificateHash]) as any;
    return {
      exists: result[0],
      isValid: result[1],
      status: ['Valid', 'Revoked', 'Expired'][Number(result[2])],
      issuer: result[3],
      recipient: result[4],
    };
  },

  async getCertificate(certificateId: number) {
    const c = contract();
    const cert = await c.read.getCertificate([BigInt(certificateId)]) as any;
    return {
      id: Number(cert.id),
      certificateHash: cert.certificateHash,
      issuer: cert.issuer,
      recipient: cert.recipient,
      certificateType: Number(cert.certificateType),
      programName: cert.programName,
      issuedDate: Number(cert.issuedDate),
      expiryDate: Number(cert.expiryDate),
      status: ['Valid', 'Revoked', 'Expired'][Number(cert.status)],
      metadataURI: cert.metadataURI,
    };
  },
};
```

### 7.2 Certificate Service

```typescript
// src/services/certificate.ts
import { getDb } from '../db/connection';
import { blockchainService } from './blockchain';

export const certificateService = {
  async issue(params: {
    certificateHash: `0x${string}`;
    recipientAddress: `0x${string}`;
    certificateType: string;
    programName: string;
    expiryDate: number;
    metadataURI: string;
    issuerWallet: `0x${string}`;
  }) {
    const typeMap: Record<string, number> = {
      Diploma: 0, Certificate: 1, Badge: 2,
      Transcript: 3, Recognition: 4, Professional: 5,
    };

    const result = await blockchainService.issueCertificate(
      params.certificateHash,
      params.recipientAddress,
      typeMap[params.certificateType] ?? 0,
      params.programName,
      params.expiryDate,
      params.metadataURI,
    );

    return result;
  },

  async verify(certificateHash: `0x${string}`) {
    return blockchainService.verifyCertificate(certificateHash);
  },

  async revoke(params: {
    certificateHash: `0x${string}`;
    reason: string;
    revokerWallet: `0x${string}`;
  }) {
    // blockchainService.revokeCertificate(...)
    return { certificateId: 0, txHash: '0x...' };
  },

  async getById(id: number) {
    const db = getDb();
    return db.prepare('SELECT * FROM certificates WHERE token_id = ?').get(id);
  },

  async listByWallet(wallet: `0x${string}`) {
    const db = getDb();
    return db
      .prepare(
        'SELECT * FROM certificates WHERE issuer_wallet = ? OR recipient_wallet = ? ORDER BY issued_at DESC'
      )
      .all(wallet, wallet);
  },

  async getOnChain(id: number) {
    return blockchainService.getCertificate(id);
  },
};
```

---

## 8. Config

### 8.1 Chain Config

```typescript
// src/config/chain.ts
export const config = {
  rpcUrl: process.env.RPC_URL || 'http://localhost:8545',
  chainId: Number(process.env.CHAIN_ID || 31337),
  contractAddress: process.env.CONTRACT_ADDRESS as `0x${string}`,
  serverWallet: process.env.SERVER_WALLET as `0x${string}`,
  serverPrivateKey: process.env.SERVER_PRIVATE_KEY as `0x${string}`,
} as const;
```

### 8.2 Fee Config

```typescript
// src/config/fees.ts
export const config = {
  issueCertificateFeeWei: BigInt(process.env.FEE_ISSUE_WEI || '1000000000000000'),    // 0.001 ETH
  revokeCertificateFeeWei: BigInt(process.env.FEE_REVOKE_WEI || '500000000000000'),    // 0.0005 ETH
  batchIssueFeeWei: BigInt(process.env.FEE_BATCH_WEI || '5000000000000000'),          // 0.005 ETH
  reissueFeeWei: BigInt(process.env.FEE_REISSUE_WEI || '1500000000000000'),           // 0.0015 ETH
};
```

---

## 9. package.json

```json
{
  "name": "academic-certification-backend",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc",
    "start": "node dist/index.js",
    "migrate": "tsx src/db/migrate.ts",
    "lint": "tsc --noEmit"
  },
  "dependencies": {
    "express": "^4.21.0",
    "cors": "^2.8.5",
    "better-sqlite3": "^11.6.0",
    "viem": "^2.21.0",
    "siwe": "^2.3.0",
    "dotenv": "^16.4.0"
  },
  "devDependencies": {
    "typescript": "^5.6.0",
    "tsx": "^4.19.0",
    "@types/express": "^5.0.0",
    "@types/better-sqlite3": "^7.6.12",
    "@types/cors": "^2.8.17"
  }
}
```

---

## 10. tsconfig.json

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "outDir": "dist",
    "rootDir": "src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

---

## 11. Environment Variables

```bash
# backend/.env
RPC_URL=http://localhost:8545
CHAIN_ID=31337
CONTRACT_ADDRESS=0x...
SERVER_WALLET=0x70997970C51812dc3A010C7d01b50e0d17dc79C8
SERVER_PRIVATE_KEY=0x...

USDC_ADDRESS=0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512
ISSUANCE_FEE_WEI=1000000000000000
REVOKE_FEE_WEI=500000000000000

DB_PATH=./data/academic.db
INDEXER_POLL_MS=5000
INDEXER_CONFIRMATIONS=2
INDEXER_START_BLOCK=0

SIWE_SESSION_TTL_MS=86400000
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=100
```

---

## 12. Agent — Endpoint Mapping

| Agent | Role | SIWE Role | Endpoints | x402 |
|-------|------|-----------|-----------|------|
| **university-agent** | Issuer | `university` | `POST /issue`, `POST /revoke` | Yes (issue, revoke) |
| **client-agent** | Student/Employer | `client` | `GET /certificates?wallet=`, `POST /verify`, `POST /x402/init`, `POST /x402/confirm` | Payer |
| **validator-agent** | Verifier | `validator` | `POST /verify`, `GET /certificates/:id` | No (free reads) |
| **admin** | System Admin | `admin` | `POST /agents`, `DELETE /agents` | No |

The `/api/agents` GET endpoint returns all agent card entries from the DB, populated via the issuer registration events indexed by the `indexer/service.ts`. Each agent card JSON from `agents/*/agent-card.json` maps to a row in the `agents` table keyed by wallet address.
