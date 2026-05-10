# x402 Payment Protocol Integration — TFM4 Academic Certification

## 1. Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        TFM4 x402 Architecture                    │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  Student (ClientAgent)          University (ServerAgent)         │
│  ┌─────────────────────┐       ┌──────────────────────────┐      │
│  │ x402ClientExecutor  │──$──▶ │ x402ServerExecutor       │      │
│  │ - signs x402 tx     │USDC   │ - validates payment      │      │
│  │ - attaches pop      │       │ - emits certificate      │      │
│  └─────────┬───────────┘       └─────────────┬────────────┘      │
│            │                                 │                   │
│            │  POST /api/certificates/issue    │                   │
│            │  + x402 payment header           │                   │
│            └──────────────────────────────────┘                   │
│                                                                  │
│  Employer (ValidatorAgent)                                       │
│  ┌─────────────────────┐       ┌──────────────────────────┐      │
│  │ x402ClientExecutor  │──$──▶ │ x402ServerExecutor       │      │
│  │ - signs x402 tx     │USDC   │ - validates payment      │      │
│  │ - attaches pop      │       │ - returns verification    │      │
│  └─────────┬───────────┘       └─────────────┬────────────┘      │
│            │                                 │                   │
│            │  GET /api/certificates/verify    │                   │
│            │  + x402 payment header           │                   │
│            └──────────────────────────────────┘                   │
│                                                                  │
│                     ┌─────────────────────┐                      │
│                     │   Anvil Localhost    │                      │
│                     │   Chain ID: 31337    │                      │
│                     │                      │                      │
│                     │  ┌───────────────┐   │                      │
│                     │  │ USDC Mock      │   │                      │
│                     │  │ (ERC20 faucet) │   │                      │
│                     │  └───────┬───────┘   │                      │
│                     │          │           │                      │
│                     │  ┌───────┴───────┐   │                      │
│                     │  │ AcademicCert. │   │                      │
│                     │  │ (ERC-8004)    │   │                      │
│                     │  └───────────────┘   │                      │
│                     └─────────────────────┘                      │
│                              ▲                                    │
│                              │ ethers.js                          │
│                     ┌───────┴────────┐                            │
│                     │    Backend      │                            │
│                     │    Express      │                            │
│                     │  + x402 MW      │                            │
│                     │  + SQLite       │                            │
│                     └────────────────┘                            │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### Payment Flows

| Flow | Payer | Payee | Amount | Token | Trigger |
|------|-------|-------|--------|-------|---------|
| Certificate Issuance | Student (0x90F7...) | University (0x7099...) | 10 USDC | USDC Mock | POST /api/certificates/issue |
| Certificate Verification | Employer (0x3C44...) | Validator (0x3C44...) | 5 USDC | USDC Mock | GET /api/certificates/verify/:hash |

### Agent Roles & Anvil Addresses

| Role | Agent | Anvil Address | x402 Role |
|------|-------|--------------|-----------|
| Admin | — | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` | Deployer |
| University | university-agent | `0x70997970C51812dc3A010C7d01b50e0d17dc79C8` | Server (receives payment) |
| Validator | validator-agent | `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC` | Server (receives payment) |
| Student | client-agent | `0x90F79bf6EB2c4f870365E785982E1f101E93b906` | Client (sends payment) |

---

## 2. x402 Middleware for Express

```typescript
// backend/src/middleware/x402Middleware.ts
import { Request, Response, NextFunction } from 'express';
import { ethers } from 'ethers';

// ERC-20 USDC minimal ABI
const ERC20_ABI = [
  'function balanceOf(address owner) view returns (uint256)',
  'function transfer(address to, uint256 amount) returns (bool)',
  'event Transfer(address indexed from, address indexed to, uint256 value)',
];

interface ProofOfPayment {
  fromAddress: string;
  toAddress: string;
  chainId: string;
  txHash: string;
}

interface x402Config {
  serverAddress: string;
  expectedToken: string;
  expectedAmount: bigint;
  rpcUrl: string;
}

function validateProofOfPayment(pop: any): pop is ProofOfPayment {
  return (
    typeof pop.fromAddress === 'string' &&
    typeof pop.toAddress === 'string' &&
    typeof pop.chainId === 'string' &&
    typeof pop.txHash === 'string'
  );
}

async function verifyPayment(
  pop: ProofOfPayment,
  config: x402Config
): Promise<boolean> {
  if (pop.toAddress.toLowerCase() !== config.serverAddress.toLowerCase()) {
    return false;
  }
  const iface = new ethers.Interface(ERC20_ABI);
  const provider = new ethers.JsonRpcProvider(config.rpcUrl);
  const tx = await provider.getTransaction(pop.txHash);
  if (!tx) return false;

  const receipt = await provider.getTransactionReceipt(pop.txHash);
  if (!receipt || receipt.status !== 1) return false;

  const log = receipt.logs.find(
    (l) =>
      l.address.toLowerCase() === config.expectedToken.toLowerCase() &&
      iface.parseLog({ topics: l.topics as string[], data: l.data })?.name === 'Transfer'
  );
  if (!log) return false;

  const parsed = iface.parseLog({ topics: log.topics as string[], data: log.data });
  if (!parsed) return false;

  const from = parsed.args.from as string;
  const to = parsed.args.to as string;
  const value = parsed.args.value as bigint;

  return (
    from.toLowerCase() === pop.fromAddress.toLowerCase() &&
    to.toLowerCase() === pop.toAddress.toLowerCase() &&
    value >= config.expectedAmount
  );
}

export function x402Middleware(config: x402Config) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const popHeader = req.headers['x-proof-of-payment'];
      if (!popHeader) {
        return res.status(402).json({
          error: 'Payment Required',
          message: `Send ${ethers.formatUnits(config.expectedAmount, 6)} USDC to ${config.serverAddress}`,
          x402: {
            token: config.expectedToken,
            amount: config.expectedAmount.toString(),
            receiver: config.serverAddress,
            chainId: config.chainId,
          },
        });
      }

      let pop: ProofOfPayment;
      try {
        pop = JSON.parse(
          typeof popHeader === 'string' ? popHeader : popHeader[0]
        );
      } catch {
        return res.status(400).json({ error: 'Invalid x-proof-of-payment header' });
      }

      if (!validateProofOfPayment(pop)) {
        return res.status(400).json({ error: 'Malformed proofOfPayment' });
      }

      const valid = await verifyPayment(pop, config);
      if (!valid) {
        return res.status(402).json({ error: 'Payment verification failed' });
      }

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

### Usage Example

```typescript
// backend/src/routes/certificates.ts
import { Router } from 'express';
import { x402Middleware } from '../middleware/x402Middleware';

const router = Router();

// University: receives 10 USDC per issuance
router.post(
  '/issue',
  x402Middleware({
    serverAddress: '0x70997970C51812dc3A010C7d01b50e0d17dc79C8',
    expectedToken: '0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512', // USDC mock
    expectedAmount: BigInt(10_000_000), // 10 USDC (6 decimals)
    rpcUrl: process.env.RPC_URL || 'http://localhost:8545',
  }),
  async (req, res) => {
    const { recipient, certificateHash, programName, proofOfPayment } = req.body;
    // ... issue certificate logic ...
    res.json({ success: true, certificateId: 1, proofOfPayment });
  }
);

// Validator: receives 5 USDC per verification
router.get(
  '/verify/:hash',
  x402Middleware({
    serverAddress: '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC',
    expectedToken: '0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512',
    expectedAmount: BigInt(5_000_000), // 5 USDC
    rpcUrl: process.env.RPC_URL || 'http://localhost:8545',
  }),
  async (req, res) => {
    const { hash } = req.params;
    const { proofOfPayment } = req.body;
    // ... verify certificate logic ...
    res.json({ valid: true, issuer: '0x...', recipient: '0x...', proofOfPayment });
  }
);
```

---

## 3. USDC Mock Deployment (Forge Script)

```solidity
// sc/script/DeployMockUSDC.s.sol
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "forge-std/Script.sol";

contract ERC20Mock {
    string public name = "Mock USDC";
    string public symbol = "USDC";
    uint8 public decimals = 6;
    uint256 public totalSupply;

    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);

    constructor() {
        totalSupply = 1_000_000_000_000_000; // 1B USDC (6 decimals)
        balanceOf[msg.sender] = totalSupply;
        emit Transfer(address(0), msg.sender, totalSupply);
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        require(balanceOf[msg.sender] >= amount, "insufficient balance");
        balanceOf[msg.sender] -= amount;
        balanceOf[to] += amount;
        emit Transfer(msg.sender, to, amount);
        return true;
    }

    function approve(address spender, uint256 amount) external returns (bool) {
        allowance[msg.sender][spender] = amount;
        emit Approval(msg.sender, spender, amount);
        return true;
    }

    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        require(balanceOf[from] >= amount, "insufficient balance");
        require(allowance[from][msg.sender] >= amount, "insufficient allowance");
        balanceOf[from] -= amount;
        balanceOf[to] += amount;
        allowance[from][msg.sender] -= amount;
        emit Transfer(from, to, amount);
        return true;
    }

    function faucet(address to, uint256 amount) external {
        balanceOf[to] += amount;
        totalSupply += amount;
        emit Transfer(address(0), to, amount);
    }
}

contract DeployMockUSDC is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        vm.startBroadcast(deployerPrivateKey);

        ERC20Mock usdc = new ERC20Mock();

        // Fund the test accounts with USDC
        address student = 0x90F79bf6EB2c4f870365E785982E1f101E93b906;
        address employer = 0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC;

        usdc.faucet(student, 100_000_000_000);    // 100,000 USDC
        usdc.faucet(employer, 100_000_000_000);   // 100,000 USDC

        console.log("Mock USDC deployed at:", address(usdc));
        console.log("Student USDC balance:", usdc.balanceOf(student));
        console.log("Employer USDC balance:", usdc.balanceOf(employer));

        vm.stopBroadcast();
    }
}
```

### Deployment Commands

```bash
# Terminal 1: Start Anvil
anvil

# Terminal 2: Deploy USDC Mock
cd sc
PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 \
forge script script/DeployMockUSDC.s.sol \
  --rpc-url http://localhost:8545 \
  --private-key $PRIVATE_KEY \
  --broadcast

# Output: Mock USDC deployed at: 0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512
```

### USDC Fund Distribution

| Account | Address | USDC (6 dec) |
|---------|---------|--------------|
| Admin (deployer) | `0xf39Fd...` | 1,000,000,000,000 |
| Student | `0x90F79...` | 100,000 |
| Employer | `0x3C44C...` | 100,000 |

---

## 4. Complete Payment Flow

### Flow 1: Student Pays University for Certificate Issuance

```
┌────────────────────────────────────────────────────────────────────────┐
│ FLOW: Student requests diploma → pays 10 USDC → University issues it  │
└────────────────────────────────────────────────────────────────────────┘

Step 1: Student approves USDC spend (MetaMask)
  ┌──────────────────────────────────────┐
  │ tx = USDC.approve(universityAddr,   │
  │               10_000_000)           │
  └──────────────────────────────────────┘

Step 2: Student signs x402 payment (x402ClientExecutor)
  ┌──────────────────────────────────────┐
  │ tx = USDC.transfer(universityAddr,  │
  │               10_000_000)           │
  │ pop = {                              │
  │   fromAddress: "0x90F79...",        │
  │   toAddress:    "0x70997...",       │
  │   chainId: "31337",                 │
  │   txHash: "0xabc123..."             │
  │ }                                    │
  └──────────────────────────────────────┘

Step 3: Student calls API with proofOfPayment
  ┌──────────────────────────────────────┐
  │ POST /api/certificates/issue        │
  │ Headers:                             │
  │   x-proof-of-payment: {JSON pop}    │
  │ Body: {                              │
  │   recipient: "0x90F79...",          │
  │   certificateHash: "0xsha256...",   │
  │   programName: "Master in Blockchain"│
  │ }                                    │
  └──────────────────────────────────────┘

Step 4: Express middleware validates tx on-chain
  ┌──────────────────────────────────────┐
  │ x402Middleware:                      │
  │ 1. Parse pop from header             │
  │ 2. provider.getTransaction(txHash)   │
  │ 3. Check receipt.status === 1        │
  │ 4. Parse Transfer event log          │
  │ 5. Verify: from, to, amount >= 10 USDC│
  │ 6. req.body.proofOfPayment = pop     │
  └──────────────────────────────────────┘

Step 5: Controller issues certificate on-chain
  ┌──────────────────────────────────────┐
  │ contract.issueCertificate(           │
  │   certificateHash,                   │
  │   studentAddr,                       │
  │   CertificateType.Diploma,           │
  │   "Master in Blockchain",            │
  │   0,                                 │
  │   "ipfs://..."                       │
  │ )                                    │
  └──────────────────────────────────────┘

Step 6: ERC-8004 feedback includes proofOfPayment
  ┌──────────────────────────────────────┐
  │ feedback-template.json:              │
  │ {                                    │
  │   ...                                │
  │   proofOfPayment: {                  │
  │     fromAddress: "0x90F79...",       │
  │     toAddress: "0x70997...",         │
  │     chainId: "31337",                │
  │     txHash: "0xabc123..."            │
  │   }                                  │
  │ }                                    │
  └──────────────────────────────────────┘
```

### Flow 2: Employer Pays Validator for Certificate Verification

```
┌────────────────────────────────────────────────────────────────────────┐
│ FLOW: Employer requests verification → pays 5 USDC → gets result      │
└────────────────────────────────────────────────────────────────────────┘

Step 1: Employer approves USDC spend
  tx = USDC.approve(validatorAddr, 5_000_000)

Step 2: Employer signs x402 payment
  tx = USDC.transfer(validatorAddr, 5_000_000)
  pop = {
    fromAddress: "0x3C44C...",
    toAddress:   "0x3C44C...",  // validator = employer in this flow
    chainId: "31337",
    txHash: "0xdef456..."
  }

Step 3: Employer calls verify API
  GET /api/certificates/verify/0xsha256...
  Headers:
    x-proof-of-payment: {JSON pop}

Step 4: x402Middleware validates (same logic)
  
Step 5: Controller calls contract.verifyCertificateByHash(hash)
  
Step 6: Returns verification result + proofOfPayment
```

---

## 5. proofOfPayment Mapping in ERC-8004 FeedbackData

### ERC-8004 FeedbackData Extension

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

struct ProofOfPayment {
    address fromAddress;
    address toAddress;
    uint256 chainId;
    bytes32 txHash;
}

struct FeedbackData {
    uint256 agentId;
    address clientAddress;
    uint256 value;
    uint8 valueDecimals;
    string tag1;
    string tag2;
    string endpoint;
    string mcpTool;
    string a2aContextId;
    string a2aTaskId;
    string a2aSkills;
    string oasfSkills;
    string oasfDomains;
    ProofOfPayment proofOfPayment;  // ← ADDED for x402
}

// Integration into AcademicCertification.sol:
contract AcademicCertification {
    using Strings for uint256;

    // ... existing Certificate, Issuer, Recipient structs ...

    // ERC-8004 Feedback with proofOfPayment
    struct Feedback {
        uint256 feedbackId;
        uint256 agentId;
        address clientAddress;
        uint256 value;
        uint8 valueDecimals;
        string tag1;
        string tag2;
        string endpoint;
        ProofOfPayment proofOfPayment;
        uint256 timestamp;
    }

    mapping(uint256 => Feedback) public feedbacks;
    uint256 public nextFeedbackId = 1;

    event FeedbackSubmitted(
        uint256 indexed feedbackId,
        uint256 indexed agentId,
        address indexed clientAddress,
        bytes32 txHash
    );

    function submitFeedback(
        uint256 _agentId,
        address _clientAddress,
        uint256 _value,
        uint8 _valueDecimals,
        string memory _tag1,
        string memory _tag2,
        string memory _endpoint,
        ProofOfPayment memory _proofOfPayment
    ) public returns (uint256) {
        uint256 fid = nextFeedbackId++;
        feedbacks[fid] = Feedback({
            feedbackId: fid,
            agentId: _agentId,
            clientAddress: _clientAddress,
            value: _value,
            valueDecimals: _valueDecimals,
            tag1: _tag1,
            tag2: _tag2,
            endpoint: _endpoint,
            proofOfPayment: _proofOfPayment,
            timestamp: block.timestamp
        });
        emit FeedbackSubmitted(fid, _agentId, _clientAddress, _proofOfPayment.txHash);
        return fid;
    }
}
```

### feedback-template.json (final)

```json
{
  "agentRegistry": "eip155:31337:{identityRegistry}",
  "agentId": 22,
  "clientAddress": "eip155:31337:{clientAddress}",
  "createdAt": "2025-09-23T12:00:00Z",
  "value": 100,
  "valueDecimals": 0,
  "tag1": "certificate_issuance",
  "tag2": "master_blockchain",
  "endpoint": "http://localhost:3001/api/certificates/issue",
  "mcp": { "tool": "issueCertificate" },
  "a2a": {
    "skills": ["issueCertificate"],
    "contextId": "0x...",
    "taskId": "0x..."
  },
  "oasf": {
    "skills": ["diploma"],
    "domains": ["higher_education"]
  },
  "proofOfPayment": {
    "fromAddress": "0x90F79bf6EB2c4f870365E785982E1f101E93b906",
    "toAddress": "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
    "chainId": "31337",
    "txHash": "0xabc123def456..."
  }
}
```

---

## 6. x402ClientExecutor (Frontend Integration)

```typescript
// web/src/lib/x402ClientExecutor.ts
import { ethers } from 'ethers';

const USDC_ABI = [
  'function approve(address spender, uint256 amount) returns (bool)',
  'function transfer(address to, uint256 amount) returns (bool)',
  'function balanceOf(address owner) view returns (uint256)',
];

const USDC_ADDRESS = '0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512';

export interface ProofOfPayment {
  fromAddress: string;
  toAddress: string;
  chainId: string;
  txHash: string;
}

export class x402ClientExecutor {
  private signer: ethers.Signer;
  private provider: ethers.Provider;

  constructor(signer: ethers.Signer, provider: ethers.Provider) {
    this.signer = signer;
    this.provider = provider;
  }

  async sendPayment(
    toAddress: string,
    amount: bigint
  ): Promise<ProofOfPayment> {
    const usdc = new ethers.Contract(USDC_ADDRESS, USDC_ABI, this.signer);
    const fromAddress = await this.signer.getAddress();
    const network = await this.provider.getNetwork();

    // Step 1: Approve
    const approveTx = await usdc.approve(toAddress, amount);
    await approveTx.wait();

    // Step 2: Transfer
    const transferTx = await usdc.transfer(toAddress, amount);
    const receipt = await transferTx.wait();

    return {
      fromAddress: fromAddress.toLowerCase(),
      toAddress: toAddress.toLowerCase(),
      chainId: network.chainId.toString(),
      txHash: receipt!.hash,
    };
  }

  async getBalance(address: string): Promise<bigint> {
    const usdc = new ethers.Contract(USDC_ADDRESS, USDC_ABI, this.provider);
    return usdc.balanceOf(address);
  }
}
```

### React Component: PayButton

```tsx
// web/src/components/PayButton.tsx
import { useState } from 'react';
import { useWallet } from '../hooks/useWallet';
import { x402ClientExecutor } from '../lib/x402ClientExecutor';

interface PayButtonProps {
  toAddress: string;
  amount: bigint;
  label: string;
  onSuccess: (pop: { fromAddress: string; toAddress: string; chainId: string; txHash: string }) => void;
}

export function PayButton({ toAddress, amount, label, onSuccess }: PayButtonProps) {
  const { signer, provider } = useWallet();
  const [loading, setLoading] = useState(false);

  const handlePay = async () => {
    if (!signer || !provider) return;
    setLoading(true);
    try {
      const executor = new x402ClientExecutor(signer, provider);
      const pop = await executor.sendPayment(toAddress, amount);
      onSuccess(pop);
    } catch (err) {
      console.error('Payment failed:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handlePay}
      disabled={loading}
      className="bg-[#DA291C] text-white px-6 py-3 rounded-[2px] font-bold 
                 hover:bg-[#B82215] transition-colors disabled:opacity-50"
    >
      {loading ? 'Processing payment...' : `Pay ${label} (${amount.toString()} USDC)`}
    </button>
  );
}
```

---

## 7. Backend Integration Points

### Updated package.json dependencies

```json
{
  "dependencies": {
    "express": "^4.18.0",
    "ethers": "^6.13.0",
    "better-sqlite3": "^11.0.0",
    "cors": "^2.8.5",
    "dotenv": "^16.4.0"
  }
}
```

### Environment (.env)

```bash
RPC_URL=http://localhost:8545
CHAIN_ID=31337
USDC_ADDRESS=0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512
UNIVERSITY_ADDRESS=0x70997970C51812dc3A010C7d01b50e0d17dc79C8
VALIDATOR_ADDRESS=0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC
ISSUANCE_FEE=10000000
VERIFICATION_FEE=5000000
```

---

## 8. Test Script (x402 payment flow)

```bash
#!/bin/bash
# test-x402-flow.sh — End-to-end x402 payment test for TFM4

set -e

echo "=== x402 Payment Flow Test ==="

# 1. Deploy USDC
echo ">>> Deploying Mock USDC..."
cd sc
USDC_ADDR=$(forge script script/DeployMockUSDC.s.sol \
  --rpc-url http://localhost:8545 \
  --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 \
  --broadcast 2>&1 | grep "Mock USDC deployed at:" | awk '{print $NF}')
echo "USDC at: $USDC_ADDR"

# 2. Deploy AcademicCertification
echo ">>> Deploying AcademicCertification..."
CERT_ADDR=$(forge script script/DeployAcademicCertification.s.sol \
  --rpc-url http://localhost:8545 \
  --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 \
  --broadcast 2>&1 | grep "Contract deployed at:" | awk '{print $NF}')
echo "AcademicCertification at: $CERT_ADDR"

# 3. Student checks USDC balance
echo ">>> Student USDC balance:"
STUDENT_BAL=$(cast call $USDC_ADDR "balanceOf(address)(uint256)" 0x90F79bf6EB2c4f870365E785982E1f101E93b906 \
  --rpc-url http://localhost:8545)
echo "Balance: $(echo $STUDENT_BAL | awk '{print $1/1000000}') USDC"

# 4. Student approves USDC for university
echo ">>> Student approves 10 USDC for university..."
cast send $USDC_ADDR \
  "approve(address,uint256)" \
  0x70997970C51812dc3A010C7d01b50e0d17dc79C8 \
  10000000 \
  --rpc-url http://localhost:8545 \
  --private-key 0xde9be858da4a475276426320d5e9262ecfc3ba460bfac56360bfa6c4c28b4ee0

# 5. Student sends 10 USDC to university
echo ">>> Student pays 10 USDC to university..."
TX_HASH=$(cast send $USDC_ADDR \
  "transfer(address,uint256)" \
  0x70997970C51812dc3A010C7d01b50e0d17dc79C8 \
  10000000 \
  --rpc-url http://localhost:8545 \
  --private-key 0xde9be858da4a475276426320d5e9262ecfc3ba460bfac56360bfa6c4c28b4ee0 \
  | grep "transactionHash" | awk '{print $NF}')
echo "Payment tx: $TX_HASH"

# 6. University checks receipt
echo ">>> University USDC balance after payment:"
UNI_BAL=$(cast call $USDC_ADDR "balanceOf(address)(uint256)" 0x70997970C51812dc3A010C7d01b50e0d17dc79C8 \
  --rpc-url http://localhost:8545)
echo "Balance: $(echo $UNI_BAL | awk '{print $1/1000000}') USDC"

echo ""
echo "=== x402 Payment Flow Test Complete ==="
echo "Student → University: 10 USDC transferred"
echo "ProofOfPayment:"
echo "  fromAddress: 0x90F79bf6EB2c4f870365E785982E1f101E93b906"
echo "  toAddress:   0x70997970C51812dc3A010C7d01b50e0d17dc79C8"
echo "  chainId:     31337"
echo "  txHash:      $TX_HASH"
```

---

## 9. Directory Structure

```
backend/
├── src/
│   ├── middleware/
│   │   └── x402Middleware.ts      ← x402 payment validation middleware
│   ├── routes/
│   │   └── certificates.ts         ← Issue/verify endpoints with x402
│   ├── services/
│   │   └── blockchain.ts           ← ethers.js Anvil connection
│   ├── models/
│   │   └── database.sqlite         ← SQLite schema
│   └── index.ts                    ← Express app entry

web/
├── src/
│   ├── lib/
│   │   └── x402ClientExecutor.ts   ← x402 client-side payment logic
│   ├── components/
│   │   └── PayButton.tsx           ← React payment button component
│   └── hooks/
│       └── useWallet.ts            ← MetaMask connection hook

sc/
├── script/
│   ├── DeployMockUSDC.s.sol        ← USDC mock deployment
│   └── DeployAcademicCertification.s.sol  ← Cert contract deployment
├── src/
│   └── AcademicCertification.sol   ← ERC-8004 + proofOfPayment
└── test/
    └── AcademicCertification.t.sol ← Tests
```
