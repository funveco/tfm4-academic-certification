# Academic Certification MCP Server — Design Spec

**Project:** TFM 4 — Certificación Académica Digital con Blockchain
**Date:** 2026-05-07
**Architecture:** Layered MCP + x402 Payment Gateway (Enfoque 3)

---

## 1. Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                      opencode (IDE/CLI)                         │
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────────────┐   │
│  │ university   │  │  validator   │  │  client              │   │
│  │ agent        │  │  agent       │  │  agent               │   │
│  └──────┬───────┘  └──────┬───────┘  └──────────┬───────────┘   │
│         │                 │                      │              │
└─────────┼─────────────────┼──────────────────────┼──────────────┘
          │                 │                      │
          ▼                 ▼                      ▼
┌─────────────────────────────────────────────────────────────────┐
│                  AcademicCertification MCP Server                 │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                 x402 Payment Middleware                    │   │
│  │  ┌─────────────┐  ┌──────────────┐  ┌────────────────┐  │   │
│  │  │ Pay-per-use │  │  MicroTx     │  │  Quote Engine  │  │   │
│  │  │  Guard      │  │  Aggregator  │  │  (estima costo) │  │   │
│  │  └─────────────┘  └──────────────┘  └────────────────┘  │   │
│  └──────────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  MCP Tool Layer                                           │   │
│  │  ┌────────────┐ ┌──────────────┐ ┌──────────────────┐   │   │
│  │  │ issue/*    │ │ verify/*     │ │ admin/*          │   │   │
│  │  │ (pagado)   │ │ (gratis)     │ │ (solo admin)     │   │   │
│  │  └────────────┘ └──────────────┘ └──────────────────┘   │   │
│  └──────────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  Blockchain Adapter (ethers.js / viem)                    │   │
│  │  ┌────────────────────────────────────────────────────┐  │   │
│  │  │  AcademicCertification.sol (ERC-8004) on Anvil     │  │   │
│  │  └────────────────────────────────────────────────────┘  │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

### Layer Responsibilities

| Layer | Responsibility |
|---|---|
| **x402 Middleware** | Intercepts paid tools, calculates quotes, verifies payments before forwarding |
| **MCP Tool Layer** | Routes to 3 families: issue/* (paid), verify/* (free), admin/* (admin-only) |
| **Blockchain Adapter** | ethers.js/viem connection to Anvil, contract ABI, tx management |

---

## 2. MCP Tools

### 2.1 Issue Tools (Agent: university — Requires Wallet Signature)

| Tool | x402 | Description |
|---|---|---|
| `issue_register_issuer` | Free (1x) | Register institution as issuer. Only unregistered addresses. |
| `issue_get_issuer_status` | Free | Check registration/verification status of an issuer address |
| `issue_certificate` | **Paid (0.001 ETH)** | Anchor SHA-256 hash of certificate JSON on-chain |
| `issue_batch_certificates` | **Paid (0.005 ETH)** | Batch issue up to 50 certificates in one tx |
| `issue_revoke` | Paid (0.0005 ETH) | Revoke a certificate by ID or hash. Validates caller is issuer or admin. |
| `issue_reissue` | **Paid (0.001 ETH)** | Revoke old + issue new certificate with updated hash |

#### `issue_certificate`

```json
{
  "name": "issue_certificate",
  "description": "Emits an academic certificate by anchoring its SHA-256 hash on-chain via ERC-8004. Requires x402 payment.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "certificateHash": { "type": "string", "description": "SHA-256 hash of certificate JSON (32 bytes, 0x-prefixed hex)" },
      "recipientAddress": { "type": "string", "description": "Ethereum address of the graduate" },
      "certificateType": { "type": "string", "enum": ["Diploma", "Certificate", "Badge", "Transcript", "Recognition", "Professional"] },
      "programName": { "type": "string", "description": "Program or degree name" },
      "expiryDate": { "type": "number", "description": "Unix timestamp of expiry (0 = never expires)" },
      "metadataURI": { "type": "string", "description": "IPFS/URL to full certificate JSON" }
    },
    "required": ["certificateHash", "recipientAddress", "certificateType", "programName"]
  }
}
```

#### `issue_batch_certificates`

```json
{
  "name": "issue_batch_certificates",
  "description": "Batch-issues multiple certificates in one transaction. Max 50 per batch. Requires x402 payment.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "certificateHashes": { "type": "array", "items": { "type": "string" }, "description": "Array of SHA-256 hashes" },
      "recipientAddresses": { "type": "array", "items": { "type": "string" }, "description": "Array of recipient addresses (same length)" },
      "certificateType": { "type": "string", "enum": ["Diploma", "Certificate", "Badge", "Transcript", "Recognition", "Professional"] },
      "programName": { "type": "string" },
      "metadataURIs": { "type": "array", "items": { "type": "string" }, "description": "Array of metadata URIs (same length)" }
    },
    "required": ["certificateHashes", "recipientAddresses", "certificateType", "programName"]
  }
}
```

#### `issue_revoke`

```json
{
  "name": "issue_revoke",
  "description": "Revokes a certificate by ID or hash. Only the original issuer or admin can revoke.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "certificateId": { "type": "number", "description": "On-chain certificate ID (mutually exclusive with certificateHash)" },
      "certificateHash": { "type": "string", "description": "Hash to revoke (mutually exclusive with certificateId)" },
      "reason": { "type": "string", "description": "Revocation reason (on-chain)" }
    }
  }
}
```

### 2.2 Verify Tools (Agents: validator, client — Free, No Auth)

| Tool | Description |
|---|---|
| `verify_by_hash` | Verify certificate by SHA-256 hash. Returns exists, isValid, status, issuer, recipient |
| `verify_by_id` | Verify certificate by on-chain ID |
| `verify_get_certificate` | Get full certificate struct by ID |
| `verify_get_recipient_certs` | Get all certificate IDs for a recipient address |
| `verify_check_expiry` | Check if a certificate has expired (current time vs expiryDate) |

#### `verify_by_hash`

```json
{
  "name": "verify_by_hash",
  "description": "Verifies a certificate by its SHA-256 hash. Returns status, issuer, and recipient. Free — no payment needed.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "certificateHash": { "type": "string", "description": "SHA-256 hash of the certificate JSON" }
    },
    "required": ["certificateHash"]
  }
}
```

### 2.3 Admin Tools (Agent: admin — onlyAdmin of Contract)

| Tool | Description |
|---|---|
| `admin_verify_issuer` | Approve an issuer registration (sets isVerified = true) |
| `admin_update_issuer_status` | Change issuer status (Active → Suspended → Revoked) |
| `admin_get_issuer_certs` | Get all certificates issued by a specific issuer |

---

## 3. MCP Resources

```json
[
  {
    "uri": "academic://issuer/{address}",
    "name": "Issuer Details",
    "description": "Full issuer info: name, country, website, registration date, status, verified flag"
  },
  {
    "uri": "academic://certificate/{id}",
    "name": "Certificate Details",
    "description": "On-chain certificate: hash, type, program, dates, status, metadataURI"
  },
  {
    "uri": "academic://certificate/by-hash/{hash}",
    "name": "Certificate by Hash",
    "description": "Resolve certificate by SHA-256 hash"
  },
  {
    "uri": "academic://recipient/{address}/certificates",
    "name": "Recipient's Certificates",
    "description": "Array of certificate IDs owned by the recipient"
  },
  {
    "uri": "academic://issuer/{address}/certificates",
    "name": "Issuer's Certificates",
    "description": "Array of certificate IDs issued by the institution"
  },
  {
    "uri": "academic://revocation/{certificateId}",
    "name": "Revocation Details",
    "description": "Revocation date, reason, and author for a revoked certificate"
  },
  {
    "uri": "academic://stats",
    "name": "System Statistics",
    "description": "Total certificates, issuers, revoked, active issuers"
  }
]
```

---

## 4. MCP Prompts

| Prompt ID | Input | Output |
|---|---|---|
| `generate-certificate-json` | student name, program, degree, date, issuer details | JSON-LD certificate ready for hashing |
| `verify-certificate-report` | certificate hash or JSON file | Human-readable verification report |
| `batch-issue-checklist` | recipient list (CSV) | Validation report before batch execution |
| `revocation-assessment` | certificate ID, reason | Policy compliance check for revocation |

---

## 5. Smart Contract: AcademicCertification.sol (ERC-8004)

### 5.1 Enums

```solidity
enum CertificateType { Diploma, Certificate, Badge, Transcript, Recognition, Professional }
enum CertificateStatus { Valid, Revoked, Expired }
enum IssuerStatus { Active, Suspended, Revoked }
```

### 5.2 Structs

```solidity
struct Certificate {
    uint256 id;
    bytes32 certificateHash;
    address issuer;
    address recipient;
    CertificateType certificateType;
    string programName;
    uint256 issuedDate;
    uint256 expiryDate;
    CertificateStatus status;
    string metadataURI;
}

struct Issuer {
    address issuerAddress;
    string name;
    string country;
    string website;
    uint256 registrationDate;
    IssuerStatus status;
    bool isVerified;
}

struct Recipient {
    address recipientAddress;
    string did;
    uint256[] certificateIds;
}

struct Revocation {
    uint256 certificateId;
    uint256 revocationDate;
    string reason;
    address revokedBy;
}
```

### 5.3 State Variables

```solidity
address public admin;
uint256 public nextCertificateId = 1;
mapping(bytes32 => bool) private usedHashes;

mapping(uint256 => Certificate) public certificates;
mapping(bytes32 => uint256) public hashToCertificateId;
mapping(address => Issuer) public issuers;
mapping(address => Recipient) public recipients;
mapping(uint256 => Revocation) public revocations;
mapping(address => uint256[]) public issuerCertificates;
```

### 5.4 Events

```solidity
event IssuerRegistered(address indexed issuerAddress, string name, string country);
event IssuerVerified(address indexed issuerAddress);
event IssuerStatusChanged(address indexed issuerAddress, IssuerStatus newStatus);
event CertificateIssued(uint256 indexed certificateId, bytes32 indexed certificateHash, address indexed recipient, address issuer, CertificateType certType);
event CertificateRevoked(uint256 indexed certificateId, string reason, address revokedBy);
event CertificateVerified(uint256 indexed certificateId, address verifier);
```

### 5.5 Functions

Full function list matching TFM4 specification:

- `registerIssuer(string _name, string _country, string _website)` — public, registers msg.sender as issuer
- `verifyIssuer(address _issuerAddress)` — onlyAdmin, sets isVerified = true
- `updateIssuerStatus(address _issuerAddress, IssuerStatus _newStatus)` — onlyAdmin
- `getIssuer(address _issuerAddress)` — view, returns Issuer struct
- `isAuthorizedIssuer(address _issuerAddress)` — view, returns bool

- `issueCertificate(bytes32 _certificateHash, address _recipient, CertificateType _certType, string _programName, uint256 _expiryDate, string _metadataURI)` — onlyVerifiedIssuer, returns uint256 certId
- `batchIssueCertificates(bytes32[] _hashes, address[] _recipients, CertificateType _certType, string _programName, string[] _metadataURIs)` — onlyVerifiedIssuer, returns uint256[] ids

- `verifyCertificate(bytes32 _certificateHash)` — view, returns (bool exists, bool isValid, CertificateStatus status, address issuer, address recipient)
- `verifyCertificateById(uint256 _certificateId)` — view, returns bool
- `getCertificate(uint256 _certificateId)` — view, returns Certificate
- `getCertificateByHash(bytes32 _certificateHash)` — view, returns Certificate

- `revokeCertificate(uint256 _certificateId, string _reason)` — only issuer or admin
- `revokeCertificateByHash(bytes32 _certificateHash, string _reason)` — only issuer or admin
- `getRevocation(uint256 _certificateId)` — view, returns Revocation

- `getRecipientCertificates(address _recipient)` — view, returns uint256[]
- `getIssuerCertificates(address _issuer)` — view, returns uint256[]
- `certificateExists(bytes32 _certificateHash)` — view, returns bool
- `isCertificateExpired(uint256 _certificateId)` — view, returns bool

### 5.6 Modifiers

```solidity
modifier onlyAdmin() {
    require(msg.sender == admin, "AcademicCertification: not admin");
    _;
}

modifier onlyVerifiedIssuer() {
    require(issuers[msg.sender].isVerified, "AcademicCertification: issuer not verified");
    require(issuers[msg.sender].status == IssuerStatus.Active, "AcademicCertification: issuer not active");
    _;
}

modifier onlyIssuerOrAdmin(uint256 _certificateId) {
    require(
        msg.sender == certificates[_certificateId].issuer || msg.sender == admin,
        "AcademicCertification: not issuer or admin"
    );
    _;
}
```

---

## 6. opencode.json Configuration

```json
{
  "mcpServers": {
    "academic-certification": {
      "command": "node",
      "args": ["mcp-servers/academic-certification/dist/index.js"],
      "env": {
        "RPC_URL": "http://localhost:8545",
        "CHAIN_ID": "31337",
        "CONTRACT_ADDRESS": "0x...",
        "PRIVATE_KEY_ISSUER": "",
        "X402_ENABLED": "true",
        "X402_PRICE_ISSUE_WEI": "1000000000000000",
        "X402_PRICE_BATCH_WEI": "5000000000000000",
        "X402_PRICE_REVOKE_WEI": "500000000000000",
        "X402_TOKEN_ADDRESS": "0x0000000000000000000000000000000000000000",
        "IPFS_GATEWAY": "http://localhost:5001",
        "LOG_LEVEL": "info"
      }
    },
    "foundry-mcp": {
      "command": "node",
      "args": ["mcp-servers/foundry-mcp/dist/index.js"],
      "env": {
        "FOUNDRY_ANVIL_RPC": "http://localhost:8545",
        "FOUNDRY_FORGE_PATH": "/usr/local/bin/forge",
        "FOUNDRY_CAST_PATH": "/usr/local/bin/cast",
        "FOUNDRY_ANVIL_PATH": "/usr/local/bin/anvil"
      }
    }
  }
}
```

### Required Dependencies

```
npm install @modelcontextprotocol/sdk ethers express cors body-parser
```

or (for viem-based):

```
npm install @modelcontextprotocol/sdk viem express cors body-parser
```

---

## 7. x402 Integration — Payment Flow

### Payment Lifecycle

```
Agent               MCP Server                  Blockchain
  │                     │                           │
  │── call tool ───────>│                           │
  │                     │── tool requires x402?     │
  │                     │   YES                     │
  │                     │── estimate gas + fee ────>│
  │                     │<── quote result ──────────│
  │<── 402 Payment     │                           │
  │     Required ──────│                           │
  │     { quote }      │                           │
  │                     │                           │
  │── send payment tx ────────────────────────────>│
  │                     │                           │
  │                     │<── tx confirmed ─────────│
  │                     │                           │
  │                     │── execute contract call ─>│
  │<── tool result ─────│                           │
```

### Response: Payment Required

```json
{
  "content": [
    {
      "type": "text",
      "text": "x402_payment_required",
      "x402": {
        "quote": "0.001",
        "quoteWei": "1000000000000000",
        "token": "ETH",
        "tokenAddress": "0x0000000000000000000000000000000000000000",
        "recipient": "<mcp-server-wallet-address>",
        "chainId": 31337,
        "estimatedGas": 85000,
        "deadline": 1715012345,
        "metadata": {
          "tool": "issue_certificate",
          "certificateHash": "0x..."
        }
      }
    }
  ],
  "isError": true
}
```

### Cost Table

| Operation | Cost (Anvil) | Cost (Polygon est.) | Type |
|---|---|---|---|
| issueCertificate | 0.001 ETH | ~0.50 MATIC | Write + service fee |
| batchIssueCertificates | 0.005 ETH | ~2.50 MATIC | Bulk write (≤50) |
| revokeCertificate | 0.0005 ETH | ~0.25 MATIC | Anti-spam write |
| reissueCertificate | 0.0015 ETH | ~0.75 MATIC | Revoke + issue |
| All verify/* | Free | Free | Read-only, no gas |

---

## 8. Agent Mapping

| Agent | Tools | Auth | x402 |
|---|---|---|---|
| **university** | `issue_register_issuer`, `issue_certificate`, `issue_batch`, `issue_revoke`, `issue_reissue` | Wallet signature | issue ops: paid |
| **validator** | `verify_by_hash`, `verify_by_id`, `verify_get_certificate`, `verify_check_expiry` | None | Free |
| **client** | `verify_by_hash`, `verify_get_certificate`, `verify_get_recipient_certs` | None | Free |
| **admin** | `admin_verify_issuer`, `admin_update_issuer_status`, `admin_get_issuer_certs` | onlyAdmin | Free |

---

## 9. Project Structure

```
pry-f-eth/
├── sc/                                  # Smart Contracts (Foundry)
│   ├── src/
│   │   └── AcademicCertification.sol    # ERC-8004 contract
│   ├── script/
│   │   └── DeployAcademic.s.sol         # Deployment script
│   ├── test/
│   │   └── AcademicCertification.t.sol  # Tests (44+ test functions)
│   └── foundry.toml
├── mcp-servers/
│   ├── academic-certification/          # MCP Server (Node.js)
│   │   ├── src/
│   │   │   ├── index.ts                # MCP server entry
│   │   │   ├── tools/                  # Tool handlers
│   │   │   │   ├── issue.ts
│   │   │   │   ├── verify.ts
│   │   │   │   └── admin.ts
│   │   │   ├── middleware/
│   │   │   │   └── x402.ts             # Payment guard
│   │   │   ├── blockchain/
│   │   │   │   └── adapter.ts          # ethers/viem wrapper
│   │   │   └── resources/
│   │   │       └── index.ts            # Resource handlers
│   │   ├── package.json
│   │   └── tsconfig.json
│   └── foundry-mcp/                     # Foundry CLI wrapper (from README req)
│       └── ...
├── web/                                 # Frontend (Next.js)
│   └── ...
├── docs/superpowers/specs/
│   └── 2026-05-07-academic-certification-mcp-design.md  # This file
└── opencode.json                         # MCP server registration
```

---

## 10. Verifier Web Integration

The MCP `verify_by_hash` tool directly supports the TFM4 verifier web requirements:

1. User drags JSON certificate file into verifier
2. Verifier computes SHA-256 hash client-side
3. Calls `verify_by_hash` via MCP resource `academic://certificate/by-hash/{hash}`
4. Returns: Certificate hash exists, status (Valid/Revoked/Expired), issuer, recipient
5. Verifier also calls `verify_check_expiry` if expiryDate != 0

---

## 11. Test Coverage

44 test functions from TFM4 document, organized into:

| Group | Tests | Key Scenarios |
|---|---|---|
| Issuer Management | 5 | register, verify, admin-only, status updates, suspend |
| Certificate Issuance | 7 | single, all 6 types, only verified issuer, duplicate hash prevention |
| Batch Issuance | 3 | multiple recipients, validation |
| Verification | 5 | by hash, by ID, non-existent, correct data, getCertificate |
| Revocation | 7 | by ID, by hash, only issuer, reason, re-revocation check, details |
| Expiry | 4 | with/without expiry, check expired, verify expired |
| Queries | 4 | recipient certs, issuer certs, multiple per entity |
| Validations | 4 | empty hash, zero address, suspended issuer, revoked issuer |
| Events | 4 | IssuerRegistered, IssuerVerified, CertificateIssued, CertificateRevoked |
| Edge Cases | 4 | duplicate recipient, hash collision, self-revoke, admin revoke |
| Full Flow | 4 | complete diploma flow, professional cert, multi-issuer, lifecycle |

---

## 12. Technical Recommendations

### Blockchain
- Use **Anvil** for local development (chain ID 31337)
- Deploy to **Polygon Mumbai** (or Amoy) for testnet
- In production: **Polygon PoS** for low-cost certificate anchoring

### MCP Server
- Build with **TypeScript + @modelcontextprotocol/sdk**
- Use **viem** (modern) over ethers.js (lighter, tree-shakeable)
- Implement retry logic with exponential backoff for tx confirmation
- Cache contract state (issuer list, stats) with 30s TTL

### x402
- For local Anvil: use native ETH (0x0 address as token)
- For Polygon: consider USDC for stable pricing
- Store payment receipts in a local SQLite DB for audit trail
- MicroTx Aggregator can batch multiple issue payments into one on-chain tx

### Security
- MCP server runs locally; private keys stored in environment (never in code)
- x402 payments verified via `eth_getTransactionReceipt` with 2-block confirmation
- Rate limit verify tools to 100 req/min (anti-abuse)
- Admin operations logged with timestamp + caller address

### OpenCode Integration
- Two MCP servers in opencode.json: `academic-certification` and `foundry-mcp`
- The `foundry-mcp` wraps `anvil`, `forge`, `cast` CLI as MCP tools (from README objective)
- Both servers auto-start when opencode launches
