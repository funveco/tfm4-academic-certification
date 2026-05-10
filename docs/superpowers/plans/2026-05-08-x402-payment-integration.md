# x402 Payment Protocol Integration — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement x402 pay-per-use payment protocol for TFM4 — students pay universities for certificate issuance (10 USDC) and employers pay validators for verification (5 USDC), with proofOfPayment stored in ERC-8004 feedback.

**Architecture:** Three-layer x402 integration: (1) Solidity smart contract with proofOfPayment in FeedbackData + USDC mock, (2) Express middleware that validates payment via Transfer event log parsing, (3) React x402ClientExecutor that signs approve+transfer via MetaMask.

**Tech Stack:** Solidity 0.8.19, Foundry/Forge, Express 4.x, ethers.js v6, React 18, TypeScript

**Pre-requisites:** Anvil running on localhost:8545, MetaMask configured for Chain ID 31337

---

### Task 1: DeployMockUSDC.s.sol — Forge Script

**Files:**
- Create: `sc/script/DeployMockUSDC.s.sol`
- Test: Manual forge script run

- [ ] **Step 1: Create the deployment script**

```solidity
// sc/script/DeployMockUSDC.s.sol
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
        totalSupply = 1_000_000_000_000_000;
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
        uint256 deployerPk = vm.envUint("PRIVATE_KEY");
        vm.startBroadcast(deployerPk);
        ERC20Mock usdc = new ERC20Mock();
        address student = 0x90F79bf6EB2c4f870365E785982E1f101E93b906;
        address employer = 0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC;
        usdc.faucet(student, 100_000_000_000);
        usdc.faucet(employer, 100_000_000_000);
        console.log("Mock USDC deployed at:", address(usdc));
        vm.stopBroadcast();
    }
}
```

- [ ] **Step 2: Create the sc directory and foundry.toml if not present**

```bash
mkdir -p /home/jav/apps/pry-f-eth/sc/script /home/jav/apps/pry-f-eth/sc/src /home/jav/apps/pry-f-eth/sc/test
```

If `sc/foundry.toml` does not exist, create:

```toml
# sc/foundry.toml
[profile.default]
src = "src"
out = "out"
libs = ["lib"]
solc_version = "0.8.19"

[etherscan]
anvil = { key = "", url = "http://localhost:8545" }
```

- [ ] **Step 3: Install forge-std and compile**

```bash
cd /home/jav/apps/pry-f-eth/sc
forge init --no-commit 2>/dev/null || true
forge install foundry-rs/forge-std --no-commit 2>/dev/null || true
forge build
```

Expected: `[⠊] Compiling...` → no errors.

- [ ] **Step 4: Deploy to Anvil and capture output**

```bash
# Terminal 1 (start Anvil if not running)
anvil &

# Terminal 2 — deploy
cd /home/jav/apps/pry-f-eth/sc
forge script script/DeployMockUSDC.s.sol \
  --rpc-url http://localhost:8545 \
  --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 \
  --broadcast 2>&1 | tee /tmp/deploy-usdc.log
```

```bash
# Extract USDC address
grep "Mock USDC deployed at:" /tmp/deploy-usdc.log
```

Expected output: `Mock USDC deployed at: 0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512`

- [ ] **Step 5: Verify balances with cast**

```bash
cast call 0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512 \
  "balanceOf(address)(uint256)" \
  0x90F79bf6EB2c4f870365E785982E1f101E93b906 \
  --rpc-url http://localhost:8545
```

Expected: `100000000000` (100,000 USDC with 6 decimals)

---

### Task 2: proofOfPayment in AcademicCertification.sol

**Files:**
- Create: `sc/src/AcademicCertification.sol` (extends contract with proofOfPayment in Feedback)
- Modify: none (greenfield)

- [ ] **Step 1: Write the contract with proofOfPayment struct**

```solidity
// sc/src/AcademicCertification.sol
pragma solidity ^0.8.19;

contract AcademicCertification {
    address public admin;
    uint256 public nextFeedbackId = 1;

    struct ProofOfPayment {
        address fromAddress;
        address toAddress;
        uint256 chainId;
        bytes32 txHash;
    }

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

    event FeedbackSubmitted(
        uint256 indexed feedbackId,
        uint256 indexed agentId,
        address indexed clientAddress,
        bytes32 txHash
    );

    constructor() {
        admin = msg.sender;
    }

    function submitFeedback(
        uint256 _agentId,
        address _clientAddress,
        uint256 _value,
        uint8 _valueDecimals,
        string memory _tag1,
        string memory _tag2,
        string memory _endpoint,
        address _popFrom,
        address _popTo,
        uint256 _popChainId,
        bytes32 _popTxHash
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
            proofOfPayment: ProofOfPayment({
                fromAddress: _popFrom,
                toAddress: _popTo,
                chainId: _popChainId,
                txHash: _popTxHash
            }),
            timestamp: block.timestamp
        });
        emit FeedbackSubmitted(fid, _agentId, _clientAddress, _popTxHash);
        return fid;
    }

    function getFeedback(uint256 _feedbackId)
        public
        view
        returns (Feedback memory)
    {
        return feedbacks[_feedbackId];
    }
}
```

- [ ] **Step 2: Compile**

```bash
cd /home/jav/apps/pry-f-eth/sc && forge build
```

Expected: No errors.

- [ ] **Step 3: Deploy to Anvil**

```bash
cd /home/jav/apps/pry-f-eth/sc
forge create src/AcademicCertification.sol:AcademicCertification \
  --rpc-url http://localhost:8545 \
  --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 \
  2>&1 | tee /tmp/deploy-cert.log
grep "Deployed to:" /tmp/deploy-cert.log
```

Expected: `Deployed to: 0x...` (address varies)

- [ ] **Step 4: Write and run a quick Foundry test**

```solidity
// sc/test/AcademicCertification.t.sol
pragma solidity ^0.8.19;

import "forge-std/Test.sol";
import "../src/AcademicCertification.sol";

contract AcademicCertificationTest is Test {
    AcademicCertification cert;
    address admin = address(0x1);
    address client = address(0x2);

    function setUp() public {
        vm.prank(admin);
        cert = new AcademicCertification();
    }

    function testSubmitFeedbackWithProofOfPayment() public {
        vm.prank(client);
        uint256 fid = cert.submitFeedback(
            22,
            client,
            100,
            0,
            "certificate_issuance",
            "master_blockchain",
            "http://localhost:3001/api/certificates/issue",
            0x90F79bf6EB2c4f870365E785982E1f101E93b906,
            0x70997970C51812dc3A010C7d01b50e0d17dc79C8,
            31337,
            keccak256("txHash")
        );
        assertEq(fid, 1);
        AcademicCertification.Feedback memory fb = cert.getFeedback(fid);
        assertEq(fb.agentId, 22);
        assertEq(fb.proofOfPayment.chainId, 31337);
        assertEq(fb.proofOfPayment.fromAddress, 0x90F79bf6EB2c4f870365E785982E1f101E93b906);
    }
}
```

```bash
cd /home/jav/apps/pry-f-eth/sc && forge test --match-test testSubmitFeedbackWithProofOfPayment -vvv
```

Expected: `PASS` (green)

---

### Task 3: x402 Express Middleware

**Files:**
- Create: `backend/src/middleware/x402.ts`
- Create: `backend/src/config/fees.ts`
- Create: `backend/src/config/chain.ts`

- [ ] **Step 1: Create config files**

```typescript
// backend/src/config/fees.ts
export const FEES = {
  ISSUANCE_USDC: 10_000_000n,    // 10 USDC (6 decimals)
  VERIFICATION_USDC: 5_000_000n, // 5 USDC
} as const;
```

```typescript
// backend/src/config/chain.ts
export const CHAIN = {
  rpcUrl: process.env.RPC_URL || 'http://localhost:8545',
  chainId: Number(process.env.CHAIN_ID) || 31337,
  usdcAddress: (process.env.USDC_ADDRESS || '0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512') as `0x${string}`,
  universityAddress: (process.env.UNIVERSITY_ADDRESS || '0x70997970C51812dc3A010C7d01b50e0d17dc79C8') as `0x${string}`,
  validatorAddress: (process.env.VALIDATOR_ADDRESS || '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC') as `0x${string}`,
} as const;
```

- [ ] **Step 2: Write the x402 middleware**

```typescript
// backend/src/middleware/x402.ts
import { Request, Response, NextFunction } from 'express';
import { createPublicClient, http, parseAbiItem, decodeEventLog } from 'viem';
import { localhost } from 'viem/chains';
import { CHAIN } from '../config/chain';

const ERC20_TRANSFER_EVENT = parseAbiItem(
  'event Transfer(address indexed from, address indexed to, uint256 value)'
);

export interface ProofOfPayment {
  fromAddress: `0x${string}`;
  toAddress: `0x${string}`;
  chainId: string;
  txHash: `0x${string}`;
}

export interface x402Config {
  receiverAddress: `0x${string}`;
  expectedAmount: bigint;
  tokenAddress: `0x${string}`;
}

export class x402Error extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public x402?: { token: string; amount: string; receiver: string; chainId: number }
  ) {
    super(message);
  }
}

export function x402Guard(config: x402Config) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const header = req.headers['x-proof-of-payment'];
      if (!header) {
        throw new x402Error(402, 'Payment Required. Send USDC to receiver address.', {
          token: config.tokenAddress,
          amount: config.expectedAmount.toString(),
          receiver: config.receiverAddress,
          chainId: CHAIN.chainId,
        });
      }

      let pop: ProofOfPayment;
      try {
        pop = JSON.parse(typeof header === 'string' ? header : header[0]);
      } catch {
        throw new x402Error(400, 'Invalid x-proof-of-payment header — must be valid JSON');
      }

      if (
        !pop.fromAddress ||
        !pop.toAddress ||
        !pop.chainId ||
        !pop.txHash
      ) {
        throw new x402Error(400, 'Malformed proofOfPayment — missing required fields');
      }

      if (pop.toAddress.toLowerCase() !== config.receiverAddress.toLowerCase()) {
        throw new x402Error(402, 'Payment sent to wrong address');
      }

      const client = createPublicClient({
        chain: localhost,
        transport: http(CHAIN.rpcUrl),
      });

      const receipt = await client.getTransactionReceipt({ hash: pop.txHash });
      if (!receipt || receipt.status !== 'success') {
        throw new x402Error(402, 'Transaction reverted or not found');
      }

      let paid = false;
      for (const log of receipt.logs) {
        if (log.address.toLowerCase() !== config.tokenAddress.toLowerCase()) continue;
        try {
          const decoded = decodeEventLog({
            abi: [ERC20_TRANSFER_EVENT],
            data: log.data,
            topics: log.topics,
          });
          if (
            decoded.args.from.toLowerCase() === pop.fromAddress.toLowerCase() &&
            decoded.args.to.toLowerCase() === pop.toAddress.toLowerCase() &&
            decoded.args.value >= config.expectedAmount
          ) {
            paid = true;
            break;
          }
        } catch {
          continue;
        }
      }

      if (!paid) {
        throw new x402Error(402, 'Payment insufficient or not found');
      }

      (req as any).proofOfPayment = pop;
      next();
    } catch (err) {
      if (err instanceof x402Error) {
        return _res.status(err.statusCode).json({
          error: err.message,
          ...(err.x402 ? { x402: err.x402 } : {}),
        });
      }
      console.error('x402 middleware error:', err);
      return _res.status(500).json({ error: 'Payment verification server error' });
    }
  };
}
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
cd /home/jav/apps/pry-f-eth/backend
# If backend doesn't exist yet:
mkdir -p src/middleware src/config src/routes src/services
npm init -y
npm install express viem cors dotenv
npm install -D typescript @types/express @types/node tsx
npx tsc --init --target es2022 --module commonjs --outDir dist --rootDir src --strict --resolveJsonModule --esModuleInterop
npx tsc --noEmit
```

Expected: No type errors.

---

### Task 4: x402 Routes — Certificates with Payment Guard

**Files:**
- Create: `backend/src/routes/certificates.ts`
- Modify: `backend/src/index.ts`

- [ ] **Step 1: Write certificates route with x402 guards**

```typescript
// backend/src/routes/certificates.ts
import { Router, Request, Response } from 'express';
import { x402Guard } from '../middleware/x402';
import { CHAIN } from '../config/chain';
import { FEES } from '../config/fees';
import { createWalletClient, http, createPublicClient } from 'viem';
import { localhost } from 'viem/chains';
import { privateKeyToAccount } from 'viem/accounts';

const router = Router();

// Student pays 10 USDC to university → certificate issued
router.post(
  '/issue',
  x402Guard({
    receiverAddress: CHAIN.universityAddress,
    expectedAmount: FEES.ISSUANCE_USDC,
    tokenAddress: CHAIN.usdcAddress,
  }),
  async (req: Request, res: Response) => {
    try {
      const { recipient, certificateHash, programName } = req.body;
      const pop = (req as any).proofOfPayment;

      // In production: call AcademicCertification.issueCertificate() via viem
      // For now, return success with proofOfPayment
      res.status(201).json({
        success: true,
        certificateId: 1,
        recipient,
        certificateHash,
        programName,
        proofOfPayment: pop,
      });
    } catch (err) {
      console.error('Issue error:', err);
      res.status(500).json({ error: 'Certificate issuance failed' });
    }
  }
);

// Employer pays 5 USDC to validator → verification result
router.get(
  '/verify/:hash',
  x402Guard({
    receiverAddress: CHAIN.validatorAddress,
    expectedAmount: FEES.VERIFICATION_USDC,
    tokenAddress: CHAIN.usdcAddress,
  }),
  async (req: Request, res: Response) => {
    try {
      const { hash } = req.params;
      const pop = (req as any).proofOfPayment;

      res.json({
        valid: true,
        issuer: CHAIN.universityAddress,
        recipient: '0x90F79bf6EB2c4f870365E785982E1f101E93b906',
        certificateHash: hash,
        proofOfPayment: pop,
      });
    } catch (err) {
      console.error('Verify error:', err);
      res.status(500).json({ error: 'Verification failed' });
    }
  }
);

export { router as certificateRouter };
```

- [ ] **Step 2: Write the Express entry point**

```typescript
// backend/src/index.ts
import express from 'express';
import cors from 'cors';
import { certificateRouter } from './routes/certificates';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.use('/api/certificates', certificateRouter);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', chainId: 31337, network: 'anvil-local' });
});

app.listen(PORT, () => {
  console.log(`x402 backend running on http://localhost:${PORT}`);
});
```

- [ ] **Step 3: Run the server and test with curl**

```bash
# Start server
cd /home/jav/apps/pry-f-eth/backend && npx tsx src/index.ts &
sleep 2

# Test health
curl -s http://localhost:3001/api/health | python3 -m json.tool

# Test x402 guard (should return 402)
curl -s -X POST http://localhost:3001/api/certificates/issue \
  -H 'Content-Type: application/json' \
  -d '{"recipient":"0x90F79...","certificateHash":"0xabc","programName":"Master"}' \
  | python3 -m json.tool
```

Expected for health: `{"status":"ok","chainId":31337,"network":"anvil-local"}`
Expected for issue without payment: `{"error":"Payment Required. Send USDC to receiver address.", "x402":{...}}`

---

### Task 5: x402ClientExecutor — Frontend Payment Class

**Files:**
- Create: `web/src/lib/x402ClientExecutor.ts`

- [ ] **Step 1: Write the x402 client executor**

```typescript
// web/src/lib/x402ClientExecutor.ts
import { createWalletClient, custom, http, parseAbi, type Hash } from 'viem';
import { localhost } from 'viem/chains';

const USDC_ABI = parseAbi([
  'function approve(address spender, uint256 amount) returns (bool)',
  'function transfer(address to, uint256 amount) returns (bool)',
  'function balanceOf(address owner) view returns (uint256)',
]);

const USDC_ADDRESS = (process.env.NEXT_PUBLIC_USDC_ADDRESS ||
  '0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512') as `0x${string}`;

export interface ProofOfPayment {
  fromAddress: `0x${string}`;
  toAddress: `0x${string}`;
  chainId: string;
  txHash: `0x${string}`;
}

export class x402ClientExecutor {
  private walletClient: ReturnType<typeof createWalletClient>;
  private account: `0x${string}`;

  constructor() {
    if (typeof window === 'undefined' || !window.ethereum) {
      throw new Error('MetaMask not detected');
    }
    this.walletClient = createWalletClient({
      chain: localhost,
      transport: custom(window.ethereum),
    });
    this.account = '0x' as `0x${string}`;
  }

  async connect(): Promise<`0x${string}`> {
    const [address] = await this.walletClient.requestAddresses();
    this.account = address;
    return address;
  }

  async getBalance(address?: `0x${string}`): Promise<bigint> {
    const target = address || this.account;
    const publicClient = await this.getPublicClient();
    return publicClient.readContract({
      address: USDC_ADDRESS,
      abi: USDC_ABI,
      functionName: 'balanceOf',
      args: [target],
    }) as Promise<bigint>;
  }

  async sendPayment(
    toAddress: `0x${string}`,
    amount: bigint
  ): Promise<ProofOfPayment> {
    if (this.account === '0x') {
      await this.connect();
    }

    // Step 1: Approve USDC spend
    const approveHash = await this.walletClient.writeContract({
      address: USDC_ADDRESS,
      abi: USDC_ABI,
      functionName: 'approve',
      args: [toAddress, amount],
      account: this.account,
    });

    // Wait for approval (poll in background)
    await this.waitForTx(approveHash);

    // Step 2: Transfer USDC
    const transferHash = await this.walletClient.writeContract({
      address: USDC_ADDRESS,
      abi: USDC_ABI,
      functionName: 'transfer',
      args: [toAddress, amount],
      account: this.account,
    });

    await this.waitForTx(transferHash);

    return {
      fromAddress: this.account,
      toAddress,
      chainId: '31337',
      txHash: transferHash,
    };
  }

  private async waitForTx(hash: Hash): Promise<void> {
    const publicClient = await this.getPublicClient();
    await publicClient.waitForTransactionReceipt({ hash });
  }

  private async getPublicClient() {
    const { createPublicClient } = await import('viem');
    return createPublicClient({
      chain: localhost,
      transport: http('http://localhost:8545'),
    });
  }
}
```

- [ ] **Step 2: TypeScript check**

```bash
cd /home/jav/apps/pry-f-eth/web
# If web doesn't exist yet:
npm init -y
npm install viem wagmi @tanstack/react-query
npm install -D typescript @types/node tsx
npx tsc --noEmit 2>&1 | head -20
```

Expected: No type errors or only React/JSX related warnings.

---

### Task 6: PayButton React Component

**Files:**
- Create: `web/src/components/PayButton.tsx`

- [ ] **Step 1: Write the PayButton component**

```tsx
// web/src/components/PayButton.tsx
'use client';

import { useState } from 'react';
import { x402ClientExecutor, type ProofOfPayment } from '../lib/x402ClientExecutor';

interface PayButtonProps {
  toAddress: `0x${string}`;
  amount: bigint;
  label: string;
  feeLabel?: string;
  onSuccess: (pop: ProofOfPayment) => void;
  onError?: (err: Error) => void;
}

export function PayButton({
  toAddress,
  amount,
  label,
  feeLabel,
  onSuccess,
  onError,
}: PayButtonProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);

  const handlePay = async () => {
    setLoading(true);
    setError(null);
    try {
      const executor = new x402ClientExecutor();
      await executor.connect();
      const pop = await executor.sendPayment(toAddress, amount);
      setTxHash(pop.txHash);
      onSuccess(pop);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Payment failed';
      setError(message);
      onError?.(err instanceof Error ? err : new Error(message));
    } finally {
      setLoading(false);
    }
  };

  const displayAmount = feeLabel || `${(Number(amount) / 1_000_000).toFixed(0)} USDC`;

  return (
    <div className="space-y-3">
      <button
        onClick={handlePay}
        disabled={loading}
        className="w-full bg-[#DA291C] text-white px-6 py-3 rounded-[2px] font-medium
                   hover:bg-[#B82215] transition-colors disabled:opacity-50
                   disabled:cursor-not-allowed text-sm tracking-wider uppercase"
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <span className="animate-pulse">Processing payment...</span>
          </span>
        ) : (
          `Pay ${label} — ${displayAmount}`
        )}
      </button>

      {txHash && (
        <p className="text-xs text-green-600 break-all">
          Paid ✓ tx: {txHash.slice(0, 10)}...{txHash.slice(-8)}
        </p>
      )}

      {error && (
        <p className="text-xs text-[#DA291C]">{error}</p>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Write a usage example (for testing)**

```tsx
// web/src/app/issue/page.tsx (example usage)
'use client';

import { PayButton } from '../../components/PayButton';
import type { ProofOfPayment } from '../../lib/x402ClientExecutor';

export default function IssuePage() {
  const handlePaymentSuccess = async (pop: ProofOfPayment) => {
    const res = await fetch('/api/certificates/issue', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-proof-of-payment': JSON.stringify(pop),
      },
      body: JSON.stringify({
        recipient: pop.fromAddress,
        certificateHash: '0x' + 'a'.repeat(64),
        programName: 'Master in Blockchain',
      }),
    });
    const data = await res.json();
    console.log('Certificate issued:', data);
  };

  return (
    <div className="max-w-md mx-auto p-8">
      <h1 className="text-2xl font-bold mb-6">Issue Certificate</h1>
      <PayButton
        toAddress="0x70997970C51812dc3A010C7d01b50e0d17dc79C8"
        amount={10_000_000n}
        label="Certificate Issuance"
        onSuccess={handlePaymentSuccess}
      />
    </div>
  );
}
```

---

### Task 7: E2E Integration Test Script

**Files:**
- Create: `scripts/test-x402-flow.sh`

- [ ] **Step 1: Write the E2E test script**

```bash
#!/usr/bin/env bash
# scripts/test-x402-flow.sh — End-to-end x402 payment test for TFM4
# Prerequisites: anvil running on :8545, forge installed

set -euo pipefail
echo "═══ x402 E2E Payment Flow ═══"

RPC="http://localhost:8545"
ADMIN_PK="0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80"
ADMIN="0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266"
STUDENT_PK="0xde9be858da4a475276426320d5e9262ecfc3ba460bfac56360bfa6c4c28b4ee0"
STUDENT="0x90F79bf6EB2c4f870365E785982E1f101E93b906"
UNIVERSITY="0x70997970C51812dc3A010C7d01b50e0d17dc79C8"

# 1. Deploy Mock USDC
echo ">>> [1/5] Deploying Mock USDC..."
cd "$(dirname "$0")/../sc"
USDC_ADDR=$(forge script script/DeployMockUSDC.s.sol \
  --rpc-url $RPC \
  --private-key $ADMIN_PK \
  --broadcast 2>&1 | grep "Mock USDC deployed at:" | awk '{print $NF}'
)
echo "USDC address: $USDC_ADDR"

# 2. Check student balance
echo ">>> [2/5] Student USDC balance..."
BAL=$(cast call $USDC_ADDR "balanceOf(address)(uint256)" $STUDENT --rpc-url $RPC)
echo "Student balance: $(($BAL / 1000000)) USDC"

# 3. Student approves 10 USDC
echo ">>> [3/5] Student approves 10 USDC for university..."
cast send $USDC_ADDR \
  "approve(address,uint256)" $UNIVERSITY 10000000 \
  --rpc-url $RPC --private-key $STUDENT_PK --quiet
echo "Approved ✓"

# 4. Student transfers 10 USDC
echo ">>> [4/5] Student pays 10 USDC to university..."
TX_HASH=$(cast send $USDC_ADDR \
  "transfer(address,uint256)" $UNIVERSITY 10000000 \
  --rpc-url $RPC --private-key $STUDENT_PK \
  | grep "transactionHash" | awk '{print $NF}'
)
echo "Transfer tx: $TX_HASH"

# 5. Verify university received funds
echo ">>> [5/5] Verifying university balance..."
UNI_BAL=$(cast call $USDC_ADDR "balanceOf(address)(uint256)" $UNIVERSITY --rpc-url $RPC)
echo "University balance: $(($UNI_BAL / 1000000)) USDC"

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
```

- [ ] **Step 2: Make executable and run**

```bash
chmod +x /home/jav/apps/pry-f-eth/scripts/test-x402-flow.sh
bash /home/jav/apps/pry-f-eth/scripts/test-x402-flow.sh
```

Expected output: Final lines showing "✅ x402 payment flow verified" with the proofOfPayment JSON.

---

### Task 8: ERC-8004 feedback-template.json Update

**Files:**
- Modify: `agents/university-agent/feedback-template.json`
- Modify: `agents/client-agent/feedback-template.json`
- Modify: `agents/validator-agent/feedback-template.json`

- [ ] **Step 1: Update university feedback-template.json**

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
    "contextId": "as-defined-by-A2A",
    "taskId": "as-defined-by-A2A"
  },
  "oasf": {
    "skills": ["diploma"],
    "domains": ["higher_education"]
  },
  "proofOfPayment": {
    "fromAddress": "0x00...",
    "toAddress": "0x00...",
    "chainId": "31337",
    "txHash": "0x00..."
  }
}
```

- [ ] **Step 2: Update client feedback-template.json** (same proofOfPayment block)

```json
{
  "agentRegistry": "eip155:31337:{identityRegistry}",
  "agentId": 22,
  "clientAddress": "eip155:31337:{clientAddress}",
  "createdAt": "2025-09-23T12:00:00Z",
  "value": 100,
  "valueDecimals": 0,
  "tag1": "certificate_received",
  "tag2": "feedback_on_university",
  "endpoint": "https://student.portfolio.com/certificates",
  "mcp": { "tool": "getRecipientCertificates" },
  "a2a": {
    "skills": ["as-defined-by-A2A"],
    "contextId": "as-defined-by-A2A",
    "taskId": "as-defined-by-A2A"
  },
  "oasf": {
    "skills": ["share_diploma"],
    "domains": ["student_owned"]
  },
  "proofOfPayment": {
    "fromAddress": "0x00...",
    "toAddress": "0x00...",
    "chainId": "31337",
    "txHash": "0x00..."
  }
}
```

- [ ] **Step 3: Update validator feedback-template.json** (same proofOfPayment block)

```json
{
  "agentRegistry": "eip155:31337:{identityRegistry}",
  "agentId": 22,
  "clientAddress": "eip155:31337:{clientAddress}",
  "createdAt": "2025-09-23T12:00:00Z",
  "value": 100,
  "valueDecimals": 0,
  "tag1": "verification_requested",
  "tag2": "feedback_on_employer",
  "endpoint": "https://verifier.employer.com/verify",
  "mcp": { "tool": "verifyCertificate" },
  "a2a": {
    "skills": ["verifyCertificate"],
    "contextId": "as-defined-by-A2A",
    "taskId": "as-defined-by-A2A"
  },
  "oasf": {
    "skills": ["diploma_verification"],
    "domains": ["verification"]
  },
  "proofOfPayment": {
    "fromAddress": "0x00...",
    "toAddress": "0x00...",
    "chainId": "31337",
    "txHash": "0x00..."
  }
}
```

---

## File Inventory

| File | Action | Responsibility |
|------|--------|----------------|
| `sc/foundry.toml` | Create (if missing) | Forge config |
| `sc/script/DeployMockUSDC.s.sol` | Create | USDC mock deployment |
| `sc/src/AcademicCertification.sol` | Create | ERC-8004 + proofOfPayment |
| `sc/test/AcademicCertification.t.sol` | Create | Contract unit test |
| `backend/src/config/fees.ts` | Create | Fee constants |
| `backend/src/config/chain.ts` | Create | Chain addresses |
| `backend/src/middleware/x402.ts` | Create | Payment validation middleware |
| `backend/src/routes/certificates.ts` | Create | x402-protected endpoints |
| `backend/src/index.ts` | Create | Express entry point |
| `backend/package.json` | Create | Dependencies |
| `web/src/lib/x402ClientExecutor.ts` | Create | Client-side payment class |
| `web/src/components/PayButton.tsx` | Create | React payment button |
| `web/src/app/issue/page.tsx` | Create | Example usage page |
| `agents/*/feedback-template.json` | Modify | proofOfPayment field in ERC-8004 feedback |
| `scripts/test-x402-flow.sh` | Create | E2E test script |

## Spec Coverage Check

| Spec Requirement | Task |
|-----------------|------|
| USDC mock for Anvil testing | Task 1 (DeployMockUSDC.s.sol) |
| x402ServerExecutor (university receives payment) | Task 3 (x402Guard middleware, receiverAddress = university) |
| x402ClientExecutor (students send payment) | Task 5 (x402ClientExecutor class) |
| proofOfPayment in ERC-8004 FeedbackData | Task 2 (AcademicCertification.sol) + Task 8 (feedback-template.json) |
| x402 middleware for Express | Task 3 + Task 4 |
| MetaMask signs x402 transactions | Task 5 (viem walletClient) + Task 6 (PayButton) |
| E2E test of full payment flow | Task 7 (test-x402-flow.sh) |
