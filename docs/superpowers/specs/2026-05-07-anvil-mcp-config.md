# Anvil-Local MCP Server Configuration — TFM4 Academic Certification

**Project:** TFM 4 — Certificación Académica Digital con Blockchain
**Date:** 2026-05-07
**Chain:** Anvil Local (Chain ID 31337, RPC http://localhost:8545)
**Anvil Accounts:**

| Role | Agent | Address | Private Key |
|------|-------|---------|-------------|
| Admin / Deployer | — | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` | `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80` |
| University | university-agent | `0x70997970C51812dc3A010C7d01b50e0d17dc79C8` | `0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d` |
| Validator | validator-agent | `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC` | `0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a` |
| Student/Client | client-agent | `0x90F79bf6EB2c4f870365E785982E1f101E93b906` | `0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6` |

---

## 1. Anvil MCP Server Entry

### opencode.json `mcpServers` Entry

Add the following to `/home/jav/apps/pry-f-eth/opencode.json` under `mcpServers`:

```json
{
  "mcpServers": {
    "anvil-local": {
      "command": "npx",
      "args": [
        "-y",
        "@pranesh.asp/foundry-mcp-server"
      ],
      "env": {
        "RPC_URL": "http://localhost:8545",
        "CHAIN_ID": "31337",
        "FOUNDRY_ANVIL_RPC": "http://localhost:8545",
        "FOUNDRY_FORGE_PATH": "/usr/local/bin/forge",
        "FOUNDRY_CAST_PATH": "/usr/local/bin/cast",
        "FOUNDRY_ANVIL_PATH": "/usr/local/bin/anvil",
        "MNEMONIC": "test test test test test test test test test test test junk",
        "DEFAULT_DERIVATION_PATH": "m/44'/60'/0'/0/",
        "DEFAULT_GAS_LIMIT": "30000000",
        "DEFAULT_GAS_PRICE": "1000000000"
      }
    },
    "academic-certification": {
      "command": "node",
      "args": ["mcp-servers/academic-certification/dist/index.js"],
      "env": {
        "RPC_URL": "http://localhost:8545",
        "CHAIN_ID": "31337",
        "CONTRACT_ADDRESS": "0x5FbDB2315678afecb367f032d93F642f64180aa3",
        "PRIVATE_KEY_ADMIN": "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80",
        "PRIVATE_KEY_ISSUER": "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d",
        "X402_ENABLED": "true",
        "X402_PRICE_ISSUE_WEI": "1000000000000000",
        "X402_PRICE_BATCH_WEI": "5000000000000000",
        "X402_PRICE_REVOKE_WEI": "500000000000000",
        "X402_TOKEN_ADDRESS": "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512",
        "USDC_ADDRESS": "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512",
        "ERC8004_REGISTRY_ADDRESS": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0",
        "AGENT_SERVER_ID": "22",
        "AGENT_VALIDATOR_ID": "23",
        "AGENT_CLIENT_ID": "24",
        "IPFS_GATEWAY": "http://localhost:5001",
        "LOG_LEVEL": "info"
      }
    },
    "blockscout-sepolia": {
      "command": "node",
      "args": ["mcp-servers/blockscout-mcp/dist/index.js"],
      "env": {
        "BLOCKSCOUT_API_URL": "https://eth-sepolia.blockscout.com/api/v1",
        "BLOCKSCOUT_API_KEY": "",
        "RATE_LIMIT_REQUESTS": "10",
        "RATE_LIMIT_WINDOW_MS": "1000",
        "ANVIL_RPC_URL": "http://localhost:8545",
        "CHAIN_ID": "31337",
        "VERIFICATION_ENABLED": "true",
        "VERIFIER_TYPE": "foundry",
        "FOUNDRY_FORGE_PATH": "/usr/local/bin/forge"
      }
    }
  }
}
```

### Resulting `opencode.json` (full file)

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": ["superpowers@git+https://github.com/obra/superpowers.git"],
  "mcpServers": {
    "anvil-local": {
      "command": "npx",
      "args": ["-y", "@pranesh.asp/foundry-mcp-server"],
      "env": {
        "RPC_URL": "http://localhost:8545",
        "CHAIN_ID": "31337",
        "FOUNDRY_ANVIL_RPC": "http://localhost:8545",
        "FOUNDRY_FORGE_PATH": "/usr/local/bin/forge",
        "FOUNDRY_CAST_PATH": "/usr/local/bin/cast",
        "FOUNDRY_ANVIL_PATH": "/usr/local/bin/anvil",
        "MNEMONIC": "test test test test test test test test test test test junk",
        "DEFAULT_DERIVATION_PATH": "m/44'/60'/0'/0/",
        "DEFAULT_GAS_LIMIT": "30000000",
        "DEFAULT_GAS_PRICE": "1000000000"
      }
    },
    "academic-certification": {
      "command": "node",
      "args": ["mcp-servers/academic-certification/dist/index.js"],
      "env": {
        "RPC_URL": "http://localhost:8545",
        "CHAIN_ID": "31337",
        "CONTRACT_ADDRESS": "0x5FbDB2315678afecb367f032d93F642f64180aa3",
        "PRIVATE_KEY_ADMIN": "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80",
        "PRIVATE_KEY_ISSUER": "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d",
        "X402_ENABLED": "true",
        "X402_PRICE_ISSUE_WEI": "1000000000000000",
        "X402_PRICE_BATCH_WEI": "5000000000000000",
        "X402_PRICE_REVOKE_WEI": "500000000000000",
        "X402_TOKEN_ADDRESS": "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512",
        "USDC_ADDRESS": "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512",
        "ERC8004_REGISTRY_ADDRESS": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0",
        "AGENT_SERVER_ID": "22",
        "AGENT_VALIDATOR_ID": "23",
        "AGENT_CLIENT_ID": "24",
        "IPFS_GATEWAY": "http://localhost:5001",
        "LOG_LEVEL": "info"
      }
    },
    "blockscout-sepolia": {
      "command": "node",
      "args": ["mcp-servers/blockscout-mcp/dist/index.js"],
      "env": {
        "BLOCKSCOUT_API_URL": "https://eth-sepolia.blockscout.com/api/v1",
        "BLOCKSCOUT_API_KEY": "",
        "RATE_LIMIT_REQUESTS": "10",
        "RATE_LIMIT_WINDOW_MS": "1000",
        "ANVIL_RPC_URL": "http://localhost:8545",
        "CHAIN_ID": "31337",
        "VERIFICATION_ENABLED": "true",
        "VERIFIER_TYPE": "foundry",
        "FOUNDRY_FORGE_PATH": "/usr/local/bin/forge"
      }
    }
  }
}
```

### Tools Exposed by `@pranesh.asp/foundry-mcp-server`

This package wraps Foundry CLI (forge, cast, anvil) as MCP tools:

| MCP Tool | Underlying CLI | Purpose |
|----------|---------------|---------|
| `anvil_start` | `anvil` | Start Anvil local node on port 8545 |
| `anvil_stop` | kill | Stop running Anvil node |
| `anvil_mine` | `cast rpc anvil_mine` | Mine blocks on demand |
| `anvil_setBalance` | `cast rpc anvil_setBalance` | Set ETH balance for address |
| `anvil_setNextBlockTimestamp` | `cast rpc anvil_setNextBlockTimestamp` | Control block time |
| `anvil_impersonateAccount` | `cast rpc anvil_impersonateAccount` | Impersonate any address |
| `forge_build` | `forge build` | Compile smart contracts |
| `forge_test` | `forge test` | Run Foundry tests |
| `forge_create` | `forge create` | Deploy a contract |
| `forge_script` | `forge script` | Run a deployment script |
| `forge_verify` | `forge verify-contract` | Verify contract on Blockscout |
| `cast_send` | `cast send` | Send a transaction |
| `cast_call` | `cast call` | Call a contract view function |
| `cast_balance` | `cast balance` | Get ETH balance |
| `cast_storage` | `cast storage` | Read contract storage |
| `cast_abi_encode` | `cast abi-encode` | ABI-encode function calls |
| `cast_abi_decode` | `cast abi-decode` | ABI-decode output data |
| `cast_4byte` | `cast 4byte` | Look up function selectors |
| `cast_upload_signature` | `cast upload-signature` | Upload function signature |

---

## 2. Blockscout MCP Integration

### Purpose

The Blockscout MCP server provides contract verification and explorer services for both the local Anvil chain and Sepolia testnet. It enables:

1. **Contract verification** via Blockscout's API after `forge create` or `forge script`
2. **Transaction/event lookup** during debugging
3. **ABI and source code retrieval** for verified contracts

### Blockscout MCP Server Architecture

```
opencode
  └── blockscout-sepolia (MCP client)
        └── blockscout-mcp server
              ├── /api/v1/smart-contracts   → verify contract
              ├── /api/v1/transactions      → tx lookup
              ├── /api/v1/addresses         → address info
              └── /api/v1/tokens            → token info
```

### Contract Verification Flow

After deploying a contract on Anvil, verify it on Blockscout Sepolia for cross-referencing:

```bash
# Step 1: Build contract (generates out/ directory with metadata)
cd sc && forge build

# Step 2: Deploy on Anvil (save address)
ANVIL_ADDR=$(forge create src/AcademicCertification.sol:AcademicCertification \
  --rpc-url http://localhost:8545 \
  --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 \
  --constructor-args "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266" \
  | grep "Deployed to:" | awk '{print $NF}')

# Step 3: Verify on Blockscout Sepolia
forge verify-contract $ANVIL_ADDR \
  src/AcademicCertification.sol:AcademicCertification \
  --verifier blockscout \
  --verifier-url https://eth-sepolia.blockscout.com/api/ \
  --constructor-args $(cast abi-encode "constructor(address)" "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266" | tail -c +3) \
  --chain-id 11155111

# Step 4: The MCP tool `forge_verify` wraps this as:
#   forge_verify({
#     address: "0x...",
#     contract: "src/AcademicCertification.sol:AcademicCertification",
#     verifier: "blockscout",
#     verifierUrl: "https://eth-sepolia.blockscout.com/api/"
#   })
```

### Rate Limiting Configuration

The Blockscout MCP server enforces per-agent rate limiting:

```json
{
  "rateLimit": {
    "university-agent": { "requestsPerMinute": 30, "burst": 5 },
    "validator-agent": { "requestsPerMinute": 60, "burst": 10 },
    "client-agent": { "requestsPerMinute": 20, "burst": 3 }
  }
}
```

### Multi-Chain Blockscout URLs

| Chain | Blockscout URL | Purpose |
|-------|---------------|---------|
| Anvil Local | `http://localhost:4000/api/v1` | Local Blockscout instance (optional) |
| Sepolia | `https://eth-sepolia.blockscout.com/api/v1` | Testnet verification |
| Ethereum Mainnet | `https://eth.blockscout.com/api/v1` | Production (future) |

---

## 3. ERC-8004 Agent Registry Deployment

### Overview

The ERC-8004 Agent Registry is a smart contract that registers agent cards on-chain. Each agent (university, validator, client) gets a unique `agentId` and a registration entry on the registry contract.

### Agent Registry Contract

```solidity
// sc/src/ERC8004Registry.sol
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title ERC8004Registry
 * @notice Minimal ERC-8004 Agent Registry for on-chain agent card registration
 * @dev Stores agent metadata URI, controller address, and active status
 */
contract ERC8004Registry {
    address public admin;

    struct Agent {
        uint256 agentId;
        address controller;
        string metadataURI;   // URL or IPFS URI to agent-card.json
        bool active;
        uint256 registeredAt;
    }

    uint256 public nextAgentId = 1;
    mapping(uint256 => Agent) public agents;
    mapping(address => uint256) public controllerToAgentId;

    event AgentRegistered(uint256 indexed agentId, address indexed controller, string metadataURI);
    event AgentStatusChanged(uint256 indexed agentId, bool active);
    event AgentTransferred(uint256 indexed agentId, address newController);

    modifier onlyAdmin() {
        require(msg.sender == admin, "not admin");
        _;
    }

    constructor() {
        admin = msg.sender;
    }

    function registerAgent(
        address _controller,
        string memory _metadataURI
    ) public onlyAdmin returns (uint256) {
        require(controllerToAgentId[_controller] == 0, "controller already registered");
        uint256 id = nextAgentId++;
        agents[id] = Agent({
            agentId: id,
            controller: _controller,
            metadataURI: _metadataURI,
            active: true,
            registeredAt: block.timestamp
        });
        controllerToAgentId[_controller] = id;
        emit AgentRegistered(id, _controller, _metadataURI);
        return id;
    }

    function updateAgentStatus(uint256 _agentId, bool _active) public onlyAdmin {
        require(agents[_agentId].agentId != 0, "agent not found");
        agents[_agentId].active = _active;
        emit AgentStatusChanged(_agentId, _active);
    }

    function transferAgent(uint256 _agentId, address _newController) public {
        require(
            msg.sender == agents[_agentId].controller || msg.sender == admin,
            "not controller or admin"
        );
        controllerToAgentId[agents[_agentId].controller] = 0;
        agents[_agentId].controller = _newController;
        controllerToAgentId[_newController] = _agentId;
        emit AgentTransferred(_agentId, _newController);
    }

    function getAgent(uint256 _agentId) public view returns (Agent memory) {
        return agents[_agentId];
    }

    function getAgentByController(address _controller) public view returns (Agent memory) {
        uint256 id = controllerToAgentId[_controller];
        require(id != 0, "controller not registered");
        return agents[id];
    }

    function isRegisteredAgent(uint256 _agentId) public view returns (bool) {
        return agents[_agentId].active;
    }
}
```

### Deployment Script

```solidity
// sc/script/DeployRegistry.s.sol
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "forge-std/Script.sol";
import "../src/ERC8004Registry.sol";

contract DeployRegistry is Script {
    // Predicted addresses (Anvil deterministic deployment):
    // ERC8004Registry → 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0
    // AcademicCertification → 0x5FbDB2315678afecb367f032d93F642f64180aa3
    // MockUSDC → 0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512

    function run() external {
        uint256 deployer = vm.envUint("PRIVATE_KEY");
        vm.startBroadcast(deployer);

        // Deploy registry
        ERC8004Registry registry = new ERC8004Registry();
        console.log("ERC8004Registry deployed at:", address(registry));

        vm.stopBroadcast();
    }
}
```

### Agent Registration Script

```solidity
// sc/script/RegisterAgents.s.sol
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "forge-std/Script.sol";
import "../src/ERC8004Registry.sol";

contract RegisterAgents is Script {
    // Anvil addresses
    address constant ADMIN       = 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266;
    address constant UNIVERSITY  = 0x70997970C51812dc3A010C7d01b50e0d17dc79C8;
    address constant VALIDATOR   = 0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC;
    address constant CLIENT      = 0x90F79bf6EB2c4f870365E785982E1f101E93b906;

    function run() external {
        uint256 deployer = vm.envUint("PRIVATE_KEY");
        address registryAddr = vm.envAddress("REGISTRY_ADDRESS");
        ERC8004Registry registry = ERC8004Registry(registryAddr);

        vm.startBroadcast(deployer);

        // Register University Agent (agentServerID = 1, used as agentServerID)
        string memory uniMetadata = string(
            abi.encodePacked(
                "data:application/json,",
                '{"type":"https://eips.ethereum.org/EIPS/eip-8004#registration-v1",',
                '"name":"University Agent - Academic Credential Issuer",',
                '"description":"Issues diplomas and certificates via AcademicCertification.sol",',
                '"services":[{"name":"MCP","endpoint":"academic://","skills":["issueCertificate","batchIssueCertificates","revokeCertificate"]}],',
                '"x402Support":true,"active":true}'
            )
        );
        uint256 agentServerID = registry.registerAgent(UNIVERSITY, uniMetadata);
        console.log("University Agent ID:", agentServerID);

        // Register Validator Agent (agentValidatorID = 2)
        string memory valMetadata = string(
            abi.encodePacked(
                "data:application/json,",
                '{"type":"https://eips.ethereum.org/EIPS/eip-8004#registration-v1",',
                '"name":"Validator Agent - Academic Credential Auditor",',
                '"description":"Validates certificates via AcademicCertification.sol verify functions",',
                '"services":[{"name":"MCP","endpoint":"academic://","skills":["verifyCertificate","verifyCertificateById","getRevocation"]}],',
                '"x402Support":true,"active":true}'
            )
        );
        uint256 agentValidatorID = registry.registerAgent(VALIDATOR, valMetadata);
        console.log("Validator Agent ID:", agentValidatorID);

        // Register Client Agent (agentClientID = 3)
        string memory cliMetadata = string(
            abi.encodePacked(
                "data:application/json,",
                '{"type":"https://eips.ethereum.org/EIPS/eip-8004#registration-v1",',
                '"name":"Client Agent - Student/Employer",',
                '"description":"Receives certificates and verifies credentials",',
                '"services":[{"name":"MCP","endpoint":"academic://","skills":["getRecipientCertificates","verifyCertificate","shareCertificate"]}],',
                '"x402Support":true,"active":true}'
            )
        );
        uint256 agentClientID = registry.registerAgent(CLIENT, cliMetadata);
        console.log("Client Agent ID:", agentClientID);

        console.log("--- Agent IDs ---");
        console.log("agentServerID (University):", agentServerID);
        console.log("agentValidatorID (Validator):", agentValidatorID);
        console.log("agentClientID (Client):", agentClientID);

        vm.stopBroadcast();
    }
}
```

### Broadcast Commands

```bash
# Terminal 1: Start Anvil
anvil

# Terminal 2: Deploy ERC-8004 Registry
cd sc
PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 \
forge script script/DeployRegistry.s.sol \
  --rpc-url http://localhost:8545 \
  --private-key $PRIVATE_KEY \
  --broadcast

# Expected output:
# ERC8004Registry deployed at: 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0

# Register agents
REGISTRY_ADDRESS=0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0 \
PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 \
forge script script/RegisterAgents.s.sol \
  --rpc-url http://localhost:8545 \
  --private-key $PRIVATE_KEY \
  --broadcast

# Expected output:
# University Agent ID: 1
# Validator Agent ID:  2
# Client Agent ID:     3
```

### Interactive Registration via `cast` (without agent-card.json files)

```bash
# Register University Agent (controller = 0x7099...)
cast send 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0 \
  "registerAgent(address,string)" \
  0x70997970C51812dc3A010C7d01b50e0d17dc79C8 \
  "https://raw.githubusercontent.com/your-org/pry-f-eth/main/agents/university-agent/agent-card.json" \
  --rpc-url http://localhost:8545 \
  --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80

# Register Validator Agent (controller = 0x3C44C...)
cast send 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0 \
  "registerAgent(address,string)" \
  0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC \
  "https://raw.githubusercontent.com/your-org/pry-f-eth/main/agents/validator-agent/agent-card.json" \
  --rpc-url http://localhost:8545 \
  --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80

# Register Client Agent (controller = 0x90F79...)
cast send 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0 \
  "registerAgent(address,string)" \
  0x90F79bf6EB2c4f870365E785982E1f101E93b906 \
  "https://raw.githubusercontent.com/your-org/pry-f-eth/main/agents/client-agent/agent-card.json" \
  --rpc-url http://localhost:8545 \
  --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80

# Verify registration
cast call 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0 \
  "getAgent(uint256)(uint256,address,string,bool,uint256)" 1 \
  --rpc-url http://localhost:8545
```

### Agent Card File Mapping

| Agent | File | agentId | Controller |
|-------|------|---------|------------|
| University | `agents/university-agent/agent-card.json` | 1 (predicted) | `0x70997970...` |
| Validator | `agents/validator-agent/agent-card.json` | 2 (predicted) | `0x3C44CdDd...` |
| Client | `agents/client-agent/agent-card.json` | 3 (predicted) | `0x90F79bf6...` |

---

## 4. AcademicCertification.sol Deployment

### Contract Source

Place the AcademicCertification.sol contract (as designed in `2026-05-07-academic-certification-mcp-design.md`) at `sc/src/AcademicCertification.sol`.

### Deployment Script

```solidity
// sc/script/DeployAcademic.s.sol
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "forge-std/Script.sol";
import "../src/AcademicCertification.sol";

contract DeployAcademic is Script {
    // After DeployRegistry.s.sol → registry at 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0
    // DeployAcademic with admin = deployer, registryAddr = registry address

    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address registryAddr = vm.envAddress("REGISTRY_ADDRESS");

        vm.startBroadcast(deployerPrivateKey);

        AcademicCertification cert = new AcademicCertification(
            vm.addr(deployerPrivateKey),  // admin
            registryAddr                    // ERC-8004 registry
        );

        console.log("AcademicCertification deployed at:", address(cert));
        console.log("Admin:", cert.admin());

        vm.stopBroadcast();
    }
}
```

### Deployment Commands

```bash
# Deploy AcademicCertification after ERC-8004 Registry
cd sc

REGISTRY_ADDRESS=0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0 \
PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 \
forge script script/DeployAcademic.s.sol \
  --rpc-url http://localhost:8545 \
  --private-key $PRIVATE_KEY \
  --broadcast

# Expected: AcademicCertification deployed at: 0x5FbDB2315678afecb367f032d93F642f64180aa3
```

### Alternative: Direct `forge create`

```bash
forge create src/AcademicCertification.sol:AcademicCertification \
  --rpc-url http://localhost:8545 \
  --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 \
  --constructor-args \
    "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266" \
    "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0" \
  --verify \
  --verifier blockscout \
  --verifier-url https://eth-sepolia.blockscout.com/api/
```

### Integration with ERC-8004 for Role-Based Access

The AcademicCertification contract references the ERC-8004 registry for role-based access:

```solidity
// Conceptual integration in AcademicCertification constructor:
constructor(address _admin, address _registryAddr) {
    admin = _admin;
    erc8004Registry = ERC8004Registry(_registryAddr);
}

modifier onlyVerifiedIssuer() {
    // Check ERC-8004 that msg.sender controls an active agent
    ERC8004Registry.Agent memory agent = erc8004Registry.getAgentByController(msg.sender);
    require(agent.active, "AcademicCertification: not a registered agent");
    _;
}
```

### Deployment Order

```
Anvil Start
    │
    ▼
Deploy ERC8004Registry.sol  →  0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0
    │
    ├── Register University Agent  →  agentServerID = 1
    ├── Register Validator Agent   →  agentValidatorID = 2
    └── Register Client Agent      →  agentClientID = 3
    │
    ▼
Deploy MockUSDC  →  0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512
    │
    ▼
Deploy AcademicCertification.sol  →  0x5FbDB2315678afecb367f032d93F642f64180aa3
    │
    ▼
Verify contracts on Blockscout Sepolia  →  forge verify-contract
```

### Batch Deployment Script

```solidity
// sc/script/DeployAll.s.sol
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "forge-std/Script.sol";
import "../src/ERC8004Registry.sol";
import "../src/AcademicCertification.sol";

// MockUSDC is defined inline in DeployMockUSDC.s.sol

contract DeployAll is Script {
    function run() external {
        uint256 deployer = vm.envUint("PRIVATE_KEY");
        address deployerAddr = vm.addr(deployer);

        vm.startBroadcast(deployer);

        // 1. Deploy ERC-8004 Registry
        ERC8004Registry registry = new ERC8004Registry();
        console.log("ERC8004Registry:", address(registry));

        // 2. Register agents
        address uniAddr  = 0x70997970C51812dc3A010C7d01b50e0d17dc79C8;
        address valAddr  = 0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC;
        address cliAddr  = 0x90F79bf6EB2c4f870365E785982E1f101E93b906;

        uint256 uid = registry.registerAgent(uniAddr, "https://raw.githubusercontent.com/.../agents/university-agent/agent-card.json");
        uint256 vid = registry.registerAgent(valAddr, "https://raw.githubusercontent.com/.../agents/validator-agent/agent-card.json");
        uint256 cid = registry.registerAgent(cliAddr, "https://raw.githubusercontent.com/.../agents/client-agent/agent-card.json");
        console.log("University Agent ID:", uid);
        console.log("Validator Agent ID:", vid);
        console.log("Client Agent ID:", cid);

        // 3. Deploy AcademicCertification (linked to registry)
        AcademicCertification cert = new AcademicCertification(deployerAddr, address(registry));
        console.log("AcademicCertification:", address(cert));
        console.log("Admin:", cert.admin());

        vm.stopBroadcast();
    }
}
```

---

## 5. Tool Integration Map

### anvil-local MCP Tools → Anvil RPC Methods

| MCP Tool | Anvil/JSON-RPC Method | Academic Certification Use |
|----------|----------------------|--------------------------|
| `anvil_start` | Launch `anvil` process | Start local chain for development session |
| `anvil_stop` | Kill `anvil` process | Teardown local chain |
| `anvil_mine` | `anvil_mine` | Fast-forward blocks after batch certificate issuance |
| `anvil_setBalance` | `anvil_setBalance` | Fund test accounts with ETH for gas |
| `anvil_setNextBlockTimestamp` | `anvil_setNextBlockTimestamp` | Test certificate expiry scenarios |
| `anvil_impersonateAccount` | `anvil_impersonateAccount` | Simulate university/validator/client actions |
| `anvil_setStorageAt` | `anvil_setStorageAt` | Direct state manipulation for test setup |
| `anvil_snapshot` | `anvil_snapshot` | Save state before test scenarios |
| `anvil_revert` | `anvil_revert` | Rollback state after test |
| `forge_build` | (forge CLI) | Compile AcademicCertification.sol |
| `forge_test` | (forge CLI) | Run `forge test -vvv` for contract tests |
| `forge_create` | (forge CLI) | Deploy AcademicCertification to Anvil |
| `forge_script` | (forge CLI) | Run DeployAll.s.sol for full deployment |
| `forge_verify` | (forge CLI) | Verify contracts on Blockscout Sepolia |
| `cast_send` | `eth_sendTransaction` | Call issueCertificate, revokeCertificate |
| `cast_call` | `eth_call` | Call verifyCertificate, getCertificate (free reads) |
| `cast_balance` | `eth_getBalance` | Check account ETH balance for gas |
| `cast_storage` | `eth_getStorageAt` | Read raw contract storage for debugging |
| `cast_abi_encode` | (local) | Encode constructor args for deployment |
| `cast_abi_decode` | (local) | Decode function return values |

### academic-certification MCP Tools → Contract Functions

| MCP Tool | Contract Function | Anvil RPC Method | Payment |
|----------|------------------|-----------------|---------|
| `issue_register_issuer` | `registerIssuer()` | `eth_sendTransaction` | Free (1x) |
| `issue_get_issuer_status` | `getIssuer()` | `eth_call` | Free |
| `issue_certificate` | `issueCertificate()` | `eth_sendTransaction` | 0.001 ETH |
| `issue_batch_certificates` | `batchIssueCertificates()` | `eth_sendTransaction` | 0.005 ETH |
| `issue_revoke` | `revokeCertificate()` | `eth_sendTransaction` | 0.0005 ETH |
| `issue_reissue` | revoke + issue | `eth_sendTransaction` ×2 | 0.0015 ETH |
| `verify_by_hash` | `verifyCertificate()` | `eth_call` | Free |
| `verify_by_id` | `verifyCertificateById()` | `eth_call` | Free |
| `verify_get_certificate` | `getCertificate()` | `eth_call` | Free |
| `verify_get_recipient_certs` | `getRecipientCertificates()` | `eth_call` | Free |
| `verify_check_expiry` | `isCertificateExpired()` | `eth_call` | Free |
| `admin_verify_issuer` | `verifyIssuer()` | `eth_sendTransaction` | Free |
| `admin_update_issuer_status` | `updateIssuerStatus()` | `eth_sendTransaction` | Free |
| `admin_get_issuer_certs` | `getIssuerCertificates()` | `eth_call` | Free |

### Execution Flow: Issue Certificate

```
Agent                                anvil-local Tools               Anvil Node
  │                                       │                             │
  │── issue_certificate() ───────────────>│                             │
  │                                       │── cast_send ──────────────>│
  │                                       │   (forward:                │
  │                                       │    issueCertificate())     │
  │                                       │                             │── check ERC-8004
  │                                       │                             │   registry
  │                                       │                             │── emit
  │                                       │                             │   CertificateIssued
  │                                       │<── tx receipt ─────────────│
  │<── { certId, txHash, status } ───────│                             │
```

### Execution Flow: Verify Certificate (Free)

```
Agent                                anvil-local Tools               Anvil Node
  │                                       │                             │
  │── verify_by_hash(hash) ─────────────>│                             │
  │                                       │── cast_call ──────────────>│
  │                                       │   (forward:                │
  │                                       │    verifyCertificate())    │
  │                                       │                             │── read storage
  │                                       │<── { exists, valid, ... } ─│
  │<── { exists, valid, issuer,          │                             │
  │      recipient, status } ────────────│                             │
```

### Anvil Snapshots for Test Scenarios

```bash
# Snapshot: clean state after deployment
SNAP_DEPLOY=$(cast rpc anvil_snapshot --rpc-url http://localhost:8545)

# Revert to clean state after a test
cast rpc anvil_revert $SNAP_DEPLOY --rpc-url http://localhost:8545
```

---

## 6. x402 Paymaster Deployment

### Deployment Order

The x402 paymaster and USDC mock must be deployed before AcademicCertification, since the MCP server references `X402_TOKEN_ADDRESS` at startup.

### MockUSDC Contract

Deploy the MockUSDC ERC-20 (6 decimals, matching USDC convention) as specified in `design/x402-payment-integration.md`.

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
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        vm.startBroadcast(deployerPrivateKey);

        ERC20Mock usdc = new ERC20Mock();

        // Fund test accounts with USDC (6 decimals: 100_000 = 0.10 USDC)
        address student   = 0x90F79bf6EB2c4f870365E785982E1f101E93b906;
        address employer  = 0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC;
        address university = 0x70997970C51812dc3A010C7d01b50e0d17dc79C8;
        address validator  = 0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC;

        usdc.faucet(student,   100_000_000_000);  // 100,000 USDC
        usdc.faucet(employer,  100_000_000_000);  // 100,000 USDC
        usdc.faucet(university, 50_000_000_000);   // 50,000 USDC
        usdc.faucet(validator,  50_000_000_000);   // 50,000 USDC

        console.log("Mock USDC deployed at:", address(usdc));
        console.log("Student USDC:", usdc.balanceOf(student));
        console.log("University USDC:", usdc.balanceOf(university));

        vm.stopBroadcast();
    }
}
```

### Deployment Command

```bash
cd sc
PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 \
forge script script/DeployMockUSDC.s.sol \
  --rpc-url http://localhost:8545 \
  --private-key $PRIVATE_KEY \
  --broadcast

# Expected: Mock USDC deployed at: 0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512
```

### USDC Distribution

| Account | Address | USDC (6 dec) | Purpose |
|---------|---------|--------------|---------|
| Admin (deployer) | `0xf39Fd...` | 1,000,000,000,000 | Reserve |
| Student | `0x90F79...` | 100,000 | Pay for certificate issuance |
| Employer | `0x3C44C...` | 100,000 | Pay for certificate verification |
| University | `0x70997...` | 50,000 | Receives issuance fees |
| Validator | `0x3C44C...` | 50,000 | Receives verification fees |

### x402 Paymaster Configuration

For the paymaster pattern (gasless tx sponsorship), the Anvil-local setup uses the following approach:

```solidity
// sc/src/x402Paymaster.sol (minimal — Anvil-local testing only)
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title x402Paymaster
 * @notice Minimal paymaster for testing x402 payment flows on Anvil local
 * @dev In production, replace with ERC-4337 Paymaster or direct USDC transfer
 *
 * Flow:
 * 1. Sponsor deposits USDC + ETH into paymaster
 * 2. Student initiates certificate issuance
 * 3. Paymaster pays gas on behalf of student
 * 4. Paymaster transfers USDC from student to university (or collects from sponsor)
 *
 * For Anvil-local testing, direct USDC transfers (without paymaster) are simpler:
 * Student sends 10 USDC + pays own gas → University receives payment
 */

contract MockPaymaster {
    address public sponsor;
    address public usdcToken;

    event GasSponsored(address indexed user, uint256 gasUsed);

    constructor(address _usdcToken) {
        sponsor = msg.sender;
        usdcToken = _usdcToken;
    }

    // For Anvil: just track sponsorship events
    // Real implementation would use ERC-4337 validatePaymasterUserOp
    function recordSponsorship(address user) external {
        emit GasSponsored(user, gasleft());
    }
}
```

### x402 Payment Flow Test (End-to-End)

```bash
#!/bin/bash
# test-x402-flow.sh
set -e

echo "=== x402 Payment Flow Test ==="

# Deploy Mock USDC
echo ">>> Deploying Mock USDC..."
cd sc
USDC_ADDR=$(forge script script/DeployMockUSDC.s.sol \
  --rpc-url http://localhost:8545 \
  --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 \
  --broadcast 2>&1 | grep "Mock USDC deployed at:" | awk '{print $NF}')
echo "USDC at: $USDC_ADDR"

# Deploy AcademicCertification
echo ">>> Deploying AcademicCertification..."
CERT_ADDR=$(forge script script/DeployAcademic.s.sol \
  --rpc-url http://localhost:8545 \
  --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 \
  --broadcast 2>&1 | grep "AcademicCertification deployed at:" | awk '{print $NF}')
echo "AcademicCertification at: $CERT_ADDR"

# Student checks USDC balance
echo ">>> Student USDC balance:"
STUDENT_BAL=$(cast call $USDC_ADDR "balanceOf(address)(uint256)" \
  0x90F79bf6EB2c4f870365E785982E1f101E93b906 \
  --rpc-url http://localhost:8545)
echo "Balance: $(echo "scale=2; $STUDENT_BAL / 1000000" | bc) USDC"

# Student approves 10 USDC for university
echo ">>> Student approves 10 USDC for university..."
cast send $USDC_ADDR \
  "approve(address,uint256)" \
  0x70997970C51812dc3A010C7d01b50e0d17dc79C8 \
  10000000 \
  --rpc-url http://localhost:8545 \
  --private-key 0xde9be858da4a475276426320d5e9262ecfc3ba460bfac56360bfa6c4c28b4ee0

# Student sends 10 USDC to university
echo ">>> Student pays 10 USDC to university..."
TX_HASH=$(cast send $USDC_ADDR \
  "transfer(address,uint256)" \
  0x70997970C51812dc3A010C7d01b50e0d17dc79C8 \
  10000000 \
  --rpc-url http://localhost:8545 \
  --private-key 0xde9be858da4a475276426320d5e9262ecfc3ba460bfac56360bfa6c4c28b4ee0 \
  | grep "transactionHash" | awk '{print $NF}')
echo "Payment tx: $TX_HASH"

# University checks receipt
echo ">>> University USDC balance after payment:"
UNI_BAL=$(cast call $USDC_ADDR "balanceOf(address)(uint256)" \
  0x70997970C51812dc3A010C7d01b50e0d17dc79C8 \
  --rpc-url http://localhost:8545)
echo "Balance: $(echo "scale=2; $UNI_BAL / 1000000" | bc) USDC"

echo ""
echo "=== x402 Payment Flow Complete ==="
echo "ProofOfPayment:"
echo "  fromAddress: 0x90F79bf6EB2c4f870365E785982E1f101E93b906"
echo "  toAddress:   0x70997970C51812dc3A010C7d01b50e0d17dc79C8"
echo "  chainId:     31337"
echo "  txHash:      $TX_HASH"
```

---

## Appendix A: Complete Deployment Cheatsheet

```bash
# === TERMINAL 1: Start Anvil ===
anvil --chain-id 31337 --block-time 2

# === TERMINAL 2: Full Deployment ===
cd /home/jav/apps/pry-f-eth/sc

# 1. Build
forge build

# 2. Run tests
forge test -vvv

# 3. Deploy All (registry + agents + academic cert)
PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 \
forge script script/DeployAll.s.sol \
  --rpc-url http://localhost:8545 \
  --private-key $PRIVATE_KEY \
  --broadcast

# 4. Deploy Mock USDC (separate if needed)
PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 \
forge script script/DeployMockUSDC.s.sol \
  --rpc-url http://localhost:8545 \
  --private-key $PRIVATE_KEY \
  --broadcast

# === VERIFY DEPLOYMENT ===
# Check ERC-8004 Registry
cast call 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0 \
  "getAgent(uint256)(uint256,address,string,bool,uint256)" 1 \
  --rpc-url http://localhost:8545

# Check AcademicCertification admin
cast call 0x5FbDB2315678afecb367f032d93F642f64180aa3 \
  "admin()(address)" \
  --rpc-url http://localhost:8545

# Check Mock USDC total supply
cast call 0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512 \
  "totalSupply()(uint256)" \
  --rpc-url http://localhost:8545

# === START OPencode ===
opencode

# The anvil-local MCP server auto-connects to running Anvil
# Use MCP tools: forge_build, forge_test, cast_send, cast_call
```

## Appendix B: Predicted Contract Addresses (Anvil Deterministic)

Anvil uses CREATE with deterministic nonces. Given deployment order, the addresses are:

| Contract | Nonce | Predicted Address |
|----------|-------|-------------------|
| ERC8004Registry | 1 | `0x5FbDB2315678afecb367f032d93F642f64180aa3` |
| MockUSDC | 2 | `0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512` |
| AcademicCertification (via DeployAll) | 3 | `0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0` |

If deploying separately (non-batched):
| Step | Nonce | Predicted Address |
|------|-------|-------------------|
| DeployRegistry | 1 | `0x5FbDB2315678afecb367f032d93F642f64180aa3` |
| RegisterAgents | 2 | (state change, no new contract) |
| DeployMockUSDC | 3 | `0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512` |
| DeployAcademic | 4 | `0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0` |

Update `opencode.json` and `.env` with actual deployed addresses after running the scripts.

## Appendix C: Environment File

```bash
# .env — Anvil Local Configuration
RPC_URL=http://localhost:8545
CHAIN_ID=31337

# Contract addresses (update after deployment)
REGISTRY_ADDRESS=0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0
CERTIFICATE_ADDRESS=0x5FbDB2315678afecb367f032d93F642f64180aa3
USDC_ADDRESS=0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512

# Agent IDs
AGENT_SERVER_ID=1
AGENT_VALIDATOR_ID=2
AGENT_CLIENT_ID=3

# x402 fees
ISSUANCE_FEE_WEI=1000000000000000
BATCH_FEE_WEI=5000000000000000
REVOKE_FEE_WEI=500000000000000

# Anvil accounts (test test test test test test test test test test test junk)
ADMIN_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
UNIVERSITY_KEY=0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d
VALIDATOR_KEY=0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a
CLIENT_KEY=0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6
```
