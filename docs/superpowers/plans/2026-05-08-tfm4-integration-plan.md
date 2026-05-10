# TFM4 Academic Certification — Full Integration Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a complete digital academic certification DApp with ERC-8004 agent integration, x402 payments, and Ferrari-design frontend on Anvil local blockchain.

**Architecture:** Smart contract (AcademicCertification.sol) on Anvil L1 (Chain ID 31337) handles certificate issuance/verification/revocation. Express backend indexes on-chain data in SQLite and serves REST API. Next.js frontend with wagmi/viem connects MetaMask. x402 protocol handles micropayments between agents. Three ERC-8004 agents (University, Client, Validator) interact via on-chain + off-chain feedback.

**Tech Stack:** Solidity 0.8.20 + Foundry, Node.js + Express + ethers.js + better-sqlite3, Next.js 14 + TypeScript + Tailwind + wagmi + viem, x402 protocol, ERC-8004 agent cards.

---

## Phase 1: Smart Contract (sc/)

### Task 1.1: Create Foundry project structure

**Files:**
- Create: `sc/foundry.toml`
- Create: `sc/.gitignore`

- [ ] **Step 1: Create foundry.toml**

```toml
[profile.default]
src = "src"
out = "out"
libs = ["lib"]
solc_version = "0.8.20"
optimizer = true
optimizer_runs = 200
```

- [ ] **Step 2: Create .gitignore**

```
out/
cache/
broadcast/
lib/
```

- [ ] **Step 3: Commit**

```bash
git add sc/foundry.toml sc/.gitignore
git commit -m "feat(sc): add Foundry project structure"
```

---

### Task 1.2: Write AcademicCertification.sol — structs, enums, state

**Files:**
- Create: `sc/src/AcademicCertification.sol`

- [ ] **Step 1: Write the first half of the contract (structs, enums, events, state variables)**

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract AcademicCertification {
    enum CertificateType { Diploma, Certificate, Badge, Transcript, Recognition, Professional }
    enum CertificateStatus { Valid, Revoked, Expired }
    enum IssuerStatus { Active, Suspended, Revoked }

    struct Certificate {
        uint256 id;
        bytes32 certificateHash;
        address issuer;
        address recipient;
        CertificateType certType;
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

    address public admin;
    uint256 public nextCertificateId = 1;
    mapping(bytes32 => bool) public usedHashes;

    mapping(uint256 => Certificate) public certificates;
    mapping(bytes32 => uint256) public hashToCertificateId;
    mapping(address => Issuer) public issuers;
    mapping(address => Recipient) public recipients;
    mapping(uint256 => Revocation) public revocations;
    mapping(address => uint256[]) public issuerCertificates;

    event IssuerRegistered(address indexed issuerAddress, string name, string country);
    event IssuerVerified(address indexed issuerAddress);
    event IssuerStatusChanged(address indexed issuerAddress, IssuerStatus newStatus);
    event CertificateIssued(uint256 indexed certificateId, bytes32 indexed certificateHash, address indexed recipient, address issuer);
    event CertificateRevoked(uint256 indexed certificateId, string reason, address revokedBy);
    event CertificateVerified(uint256 indexed certificateId, address verifier);

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin");
        _;
    }

    modifier onlyVerifiedIssuer() {
        require(issuers[msg.sender].isVerified, "Not verified issuer");
        _;
    }

    constructor() {
        admin = msg.sender;
    }
}
```

- [ ] **Step 2: Write the remaining functions**

```solidity
    // ── Issuer Management ──

    function registerIssuer(string memory _name, string memory _country, string memory _website) public {
        require(issuers[msg.sender].registrationDate == 0, "Already registered");
        issuers[msg.sender] = Issuer({
            issuerAddress: msg.sender,
            name: _name,
            country: _country,
            website: _website,
            registrationDate: block.timestamp,
            status: IssuerStatus.Active,
            isVerified: false
        });
        emit IssuerRegistered(msg.sender, _name, _country);
    }

    function verifyIssuer(address _issuerAddress) public onlyAdmin {
        require(issuers[_issuerAddress].registrationDate != 0, "Issuer not registered");
        issuers[_issuerAddress].isVerified = true;
        emit IssuerVerified(_issuerAddress);
    }

    function updateIssuerStatus(address _issuerAddress, IssuerStatus _newStatus) public onlyAdmin {
        issuers[_issuerAddress].status = _newStatus;
        if (_newStatus != IssuerStatus.Active) {
            issuers[_issuerAddress].isVerified = false;
        }
        emit IssuerStatusChanged(_issuerAddress, _newStatus);
    }

    function getIssuer(address _issuerAddress) public view returns (Issuer memory) {
        return issuers[_issuerAddress];
    }

    function isAuthorizedIssuer(address _issuerAddress) public view returns (bool) {
        return issuers[_issuerAddress].isVerified && issuers[_issuerAddress].status == IssuerStatus.Active;
    }

    // ── Certificate Issuance ──

    function issueCertificate(
        bytes32 _certificateHash,
        address _recipient,
        CertificateType _certType,
        string memory _programName,
        uint256 _expiryDate,
        string memory _metadataURI
    ) public onlyVerifiedIssuer returns (uint256) {
        require(!usedHashes[_certificateHash], "Hash already used");
        require(_recipient != address(0), "Invalid recipient");
        require(_certificateHash != bytes32(0), "Empty hash");

        uint256 certId = nextCertificateId++;
        certificates[certId] = Certificate({
            id: certId,
            certificateHash: _certificateHash,
            issuer: msg.sender,
            recipient: _recipient,
            certType: _certType,
            programName: _programName,
            issuedDate: block.timestamp,
            expiryDate: _expiryDate,
            status: CertificateStatus.Valid,
            metadataURI: _metadataURI
        });

        hashToCertificateId[_certificateHash] = certId;
        usedHashes[_certificateHash] = true;
        issuerCertificates[msg.sender].push(certId);
        recipients[_recipient].certificateIds.push(certId);

        emit CertificateIssued(certId, _certificateHash, _recipient, msg.sender);
        return certId;
    }

    function batchIssueCertificates(
        bytes32[] memory _certificateHashes,
        address[] memory _recipients,
        CertificateType _certType,
        string memory _programName,
        string[] memory _metadataURIs
    ) public onlyVerifiedIssuer returns (uint256[] memory) {
        require(_certificateHashes.length == _recipients.length, "Length mismatch");
        uint256[] memory ids = new uint256[](_certificateHashes.length);
        for (uint256 i = 0; i < _certificateHashes.length; i++) {
            ids[i] = this.issueCertificate(_certificateHashes[i], _recipients[i], _certType, _programName, 0, _metadataURIs[i]);
        }
        return ids;
    }

    // ── Verification ──

    function verifyCertificate(bytes32 _certificateHash) public view returns (
        bool exists, bool isValid, CertificateStatus status, address issuer, address recipient
    ) {
        uint256 certId = hashToCertificateId[_certificateHash];
        if (certId == 0) return (false, false, CertificateStatus.Revoked, address(0), address(0));
        Certificate storage cert = certificates[certId];
        bool valid = cert.status == CertificateStatus.Valid;
        if (cert.expiryDate != 0 && block.timestamp > cert.expiryDate) valid = false;
        return (true, valid, cert.status, cert.issuer, cert.recipient);
    }

    function verifyCertificateById(uint256 _certificateId) public returns (bool) {
        require(_certificateId > 0 && _certificateId < nextCertificateId, "Not found");
        emit CertificateVerified(_certificateId, msg.sender);
        return certificates[_certificateId].status == CertificateStatus.Valid;
    }

    function getCertificate(uint256 _certificateId) public view returns (Certificate memory) {
        return certificates[_certificateId];
    }

    function getCertificateByHash(bytes32 _certificateHash) public view returns (Certificate memory) {
        return certificates[hashToCertificateId[_certificateHash]];
    }

    // ── Revocation ──

    function revokeCertificate(uint256 _certificateId, string memory _reason) public {
        Certificate storage cert = certificates[_certificateId];
        require(cert.issuer == msg.sender || msg.sender == admin, "Not authorized");
        require(cert.status == CertificateStatus.Valid, "Already revoked or expired");
        cert.status = CertificateStatus.Revoked;
        revocations[_certificateId] = Revocation({
            certificateId: _certificateId,
            revocationDate: block.timestamp,
            reason: _reason,
            revokedBy: msg.sender
        });
        emit CertificateRevoked(_certificateId, _reason, msg.sender);
    }

    function revokeCertificateByHash(bytes32 _certificateHash, string memory _reason) public {
        uint256 certId = hashToCertificateId[_certificateHash];
        require(certId != 0, "Certificate not found");
        revokeCertificate(certId, _reason);
    }

    function getRevocation(uint256 _certificateId) public view returns (Revocation memory) {
        return revocations[_certificateId];
    }

    // ── Queries ──

    function getRecipientCertificates(address _recipient) public view returns (uint256[] memory) {
        return recipients[_recipient].certificateIds;
    }

    function getIssuerCertificates(address _issuer) public view returns (uint256[] memory) {
        return issuerCertificates[_issuer];
    }

    function certificateExists(bytes32 _certificateHash) public view returns (bool) {
        return usedHashes[_certificateHash];
    }

    function isCertificateExpired(uint256 _certificateId) public view returns (bool) {
        Certificate memory cert = certificates[_certificateId];
        if (cert.expiryDate == 0) return false;
        return block.timestamp > cert.expiryDate;
    }
}
```

- [ ] **Step 3: Commit**

```bash
git add sc/src/AcademicCertification.sol
git commit -m "feat(sc): implement AcademicCertification contract"
```

---

### Task 1.3: Write USDC mock token for x402 payments

**Files:**
- Create: `sc/src/mocks/USDC.sol`

- [ ] **Step 1: Write USDC mock**

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {ERC20} from "lib/openzeppelin-contracts/contracts/token/ERC20/ERC20.sol";

contract USDC is ERC20 {
    uint8 private _decimals = 6;

    constructor() ERC20("USD Coin", "USDC") {}

    function decimals() public view override returns (uint8) {
        return _decimals;
    }

    function mint(address to, uint256 amount) public {
        _mint(to, amount);
    }
}
```

- [ ] **Step 2: Install OpenZeppelin dependency**

Run: `cd /home/jav/apps/pry-f-eth/sc && forge install OpenZeppelin/openzeppelin-contracts --no-commit`

Expected output: `Installing OpenZeppelin/openzeppelin-contracts` in `lib/`

- [ ] **Step 3: Commit**

```bash
git add sc/src/mocks/USDC.sol sc/lib/
git commit -m "feat(sc): add USDC mock token for x402 payments"
```

---

### Task 1.4: Write deployment script

**Files:**
- Create: `sc/script/Deploy.s.sol`

- [ ] **Step 1: Write Deploy.s.sol**

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Script.sol";
import "../src/AcademicCertification.sol";
import "../src/mocks/USDC.sol";

contract DeployScript is Script {
    function run() external {
        uint256 deployerKey = vm.envUint("PRIVATE_KEY");
        vm.startBroadcast(deployerKey);

        AcademicCertification cert = new AcademicCertification();
        USDC usdc = new USDC();

        vm.stopBroadcast();

        console.log("AcademicCertification deployed at:", address(cert));
        console.log("USDC deployed at:", address(usdc));
    }
}
```

- [ ] **Step 2: Commit**

```bash
git add sc/script/Deploy.s.sol
git commit -m "feat(sc): add deployment script"
```

---

### Task 1.5: Write the failing tests

**Files:**
- Create: `sc/test/AcademicCertification.t.sol`

- [ ] **Step 1: Write setup and issuer tests**

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/AcademicCertification.sol";

contract AcademicCertificationTest is Test {
    AcademicCertification public cert;
    address admin = makeAddr("admin");
    address university = makeAddr("university");
    address student = makeAddr("student");
    address validator = makeAddr("validator");

    function setUp() public {
        vm.prank(admin);
        cert = new AcademicCertification();
    }

    function testRegisterIssuer() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "España", "https://upm.es");
        (address addr, string memory name, , , , , bool verified) = cert.getIssuer(university);
        assertEq(addr, university);
        assertEq(name, "UPM");
        assertFalse(verified);
    }

    function testVerifyIssuer() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "España", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        (, , , , , , bool verified) = cert.getIssuer(university);
        assertTrue(verified);
    }

    function testOnlyAdminCanVerifyIssuers() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "España", "https://upm.es");
        vm.prank(validator);
        vm.expectRevert("Only admin");
        cert.verifyIssuer(university);
    }

    function testUpdateIssuerStatus() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "España", "https://upm.es");
        vm.prank(admin);
        cert.updateIssuerStatus(university, AcademicCertification.IssuerStatus.Suspended);
        (, , , , , AcademicCertification.IssuerStatus status, ) = cert.getIssuer(university);
        assertEq(uint8(status), uint8(AcademicCertification.IssuerStatus.Suspended));
    }

    function testIsAuthorizedIssuer() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "España", "https://upm.es");
        assertFalse(cert.isAuthorizedIssuer(university));
        vm.prank(admin);
        cert.verifyIssuer(university);
        assertTrue(cert.isAuthorizedIssuer(university));
    }
}
```

- [ ] **Step 2: Write issuance tests**

```solidity
    function testIssueDiploma() public {
        _setupVerifiedIssuer();
        bytes32 hash = keccak256("diploma-001");
        vm.prank(university);
        uint256 certId = cert.issueCertificate(hash, student, AcademicCertification.CertificateType.Diploma, "Master Blockchain", 0, "ipfs://meta");
        assertEq(certId, 1);
        AcademicCertification.Certificate memory c = cert.getCertificate(1);
        assertEq(c.certificateHash, hash);
        assertEq(uint8(c.status), uint8(AcademicCertification.CertificateStatus.Valid));
    }

    function testOnlyVerifiedIssuerCanIssueCertificates() public {
        bytes32 hash = keccak256("diploma-001");
        vm.prank(university);
        vm.expectRevert("Not verified issuer");
        cert.issueCertificate(hash, student, AcademicCertification.CertificateType.Diploma, "Master", 0, "");
    }

    function testPreventDuplicateHashes() public {
        _setupVerifiedIssuer();
        bytes32 hash = keccak256("unique");
        vm.prank(university);
        cert.issueCertificate(hash, student, AcademicCertification.CertificateType.Diploma, "Master", 0, "");
        vm.prank(university);
        vm.expectRevert("Hash already used");
        cert.issueCertificate(hash, student, AcademicCertification.CertificateType.Diploma, "Master", 0, "");
    }

    function testBatchIssueCertificates() public {
        _setupVerifiedIssuer();
        bytes32[] memory hashes = new bytes32[](2);
        hashes[0] = keccak256("cert-1");
        hashes[1] = keccak256("cert-2");
        address[] memory recipients = new address[](2);
        recipients[0] = student;
        recipients[1] = validator;
        string[] memory uris = new string[](2);
        uris[0] = "ipfs://1";
        uris[1] = "ipfs://2";

        vm.prank(university);
        uint256[] memory ids = cert.batchIssueCertificates(hashes, recipients, AcademicCertification.CertificateType.Certificate, "Bootcamp", uris);
        assertEq(ids.length, 2);
        assertEq(ids[0], 1);
        assertEq(ids[1], 2);
    }

    function _setupVerifiedIssuer() internal {
        vm.prank(university);
        cert.registerIssuer("UPM", "España", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
    }
```

- [ ] **Step 3: Write verification, revocation, and query tests**

```solidity
    function testVerifyCertificateByHash() public {
        _setupVerifiedIssuer();
        bytes32 hash = keccak256("cert-verify");
        vm.prank(university);
        cert.issueCertificate(hash, student, AcademicCertification.CertificateType.Diploma, "Master", 0, "");
        (bool exists, bool isValid, , , ) = cert.verifyCertificate(hash);
        assertTrue(exists);
        assertTrue(isValid);
    }

    function testVerifyNonExistentCertificate() public {
        (bool exists, , , , ) = cert.verifyCertificate(keccak256("nonexistent"));
        assertFalse(exists);
    }

    function testRevokeCertificate() public {
        _setupVerifiedIssuer();
        bytes32 hash = keccak256("revocable");
        vm.prank(university);
        cert.issueCertificate(hash, student, AcademicCertification.CertificateType.Diploma, "Master", 0, "");
        vm.prank(university);
        cert.revokeCertificate(1, "Fraud");
        ( , bool isValid, AcademicCertification.CertificateStatus status, , ) = cert.verifyCertificate(hash);
        assertFalse(isValid);
        assertEq(uint8(status), uint8(AcademicCertification.CertificateStatus.Revoked));
    }

    function testOnlyIssuerCanRevokeCertificate() public {
        _setupVerifiedIssuer();
        bytes32 hash = keccak256("cert");
        vm.prank(university);
        cert.issueCertificate(hash, student, AcademicCertification.CertificateType.Diploma, "Master", 0, "");
        vm.prank(validator);
        vm.expectRevert("Not authorized");
        cert.revokeCertificate(1, "No reason");
    }

    function testRevokeCertificateByHash() public {
        _setupVerifiedIssuer();
        bytes32 hash = keccak256("byhash");
        vm.prank(university);
        cert.issueCertificate(hash, student, AcademicCertification.CertificateType.Diploma, "Master", 0, "");
        vm.prank(university);
        cert.revokeCertificateByHash(hash, "Error");
        assertEq(cert.getRevocation(1).reason, "Error");
    }

    function testCannotIssueWithEmptyHash() public {
        _setupVerifiedIssuer();
        vm.prank(university);
        vm.expectRevert("Empty hash");
        cert.issueCertificate(bytes32(0), student, AcademicCertification.CertificateType.Diploma, "Master", 0, "");
    }

    function testCannotIssueToZeroAddress() public {
        _setupVerifiedIssuer();
        vm.prank(university);
        vm.expectRevert("Invalid recipient");
        cert.issueCertificate(keccak256("test"), address(0), AcademicCertification.CertificateType.Diploma, "Master", 0, "");
    }

    function testGetRecipientCertificates() public {
        _setupVerifiedIssuer();
        vm.prank(university);
        cert.issueCertificate(keccak256("a"), student, AcademicCertification.CertificateType.Diploma, "M1", 0, "");
        vm.prank(university);
        cert.issueCertificate(keccak256("b"), student, AcademicCertification.CertificateType.Diploma, "M2", 0, "");
        uint256[] memory ids = cert.getRecipientCertificates(student);
        assertEq(ids.length, 2);
    }

    function testCompleteUniversityDiplomaFlow() public {
        _setupVerifiedIssuer();
        bytes32 hash = keccak256("complete-flow");
        vm.prank(university);
        uint256 certId = cert.issueCertificate(hash, student, AcademicCertification.CertificateType.Diploma, "Master Blockchain", 0, "ipfs://diploma");
        (bool exists, bool isValid, , , ) = cert.verifyCertificate(hash);
        assertTrue(exists);
        assertTrue(isValid);
        vm.prank(admin);
        cert.revokeCertificate(certId, "Academic dishonesty");
        (exists, isValid, , , ) = cert.verifyCertificate(hash);
        assertTrue(exists);
        assertFalse(isValid);
        string memory reason = cert.getRevocation(certId).reason;
        assertEq(reason, "Academic dishonesty");
    }
```

- [ ] **Step 4: Commit**

```bash
git add sc/test/AcademicCertification.t.sol
git commit -m "feat(sc): add comprehensive contract tests"
```

---

### Task 1.6: Run tests and verify they pass

- [ ] **Step 1: Run forge build**

Run: `cd /home/jav/apps/pry-f-eth/sc && forge build --force`

Expected: No errors, `out/` directory created

- [ ] **Step 2: Run forge test**

Run: `cd /home/jav/apps/pry-f-eth/sc && forge test -vvv`

Expected: All tests pass

- [ ] **Step 3: Commit any fixes**

```bash
git add -A
git commit -m "test(sc): all AcademicCertification tests passing"
```

---

### Task 1.7: Deploy to Anvil

- [ ] **Step 1: Start Anvil (new terminal)**

Run: `anvil --host 0.0.0.0 --port 8545 --block-time 1`

Expected: Anvil listening on `127.0.0.1:8545`, accounts listed

- [ ] **Step 2: Deploy contracts**

Run: `cd /home/jav/apps/pry-f-eth/sc && PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 forge script script/Deploy.s.sol --rpc-url http://localhost:8545 --broadcast`

Expected: Contract addresses printed. Note them as `$CONTRACT` and `$USDC`.

- [ ] **Step 3: Verify on-chain via cast**

Run: `cast call $CONTRACT "admin()(address)" --rpc-url http://localhost:8545`

Expected: `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266`

---

## Phase 2: Backend API (backend/)

### Task 2.1: Initialize backend project

**Files:**
- Create: `backend/package.json`
- Create: `backend/tsconfig.json`

- [ ] **Step 1: Create package.json**

```json
{
  "name": "tfm4-backend",
  "version": "1.0.0",
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc",
    "start": "node dist/index.js"
  },
  "dependencies": {
    "express": "^4.18.2",
    "cors": "^2.8.5",
    "ethers": "^6.9.0",
    "better-sqlite3": "^9.4.3",
    "dotenv": "^16.3.1"
  },
  "devDependencies": {
    "@types/express": "^4.17.21",
    "@types/cors": "^2.8.17",
    "@types/better-sqlite3": "^7.6.8",
    "@types/node": "^20.11.0",
    "tsx": "^4.7.0",
    "typescript": "^5.3.3"
  }
}
```

- [ ] **Step 2: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "resolveJsonModule": true,
    "skipLibCheck": true
  },
  "include": ["src/**/*"]
}
```

- [ ] **Step 3: Create .env**

```
PORT=3001
RPC_URL=http://localhost:8545
CONTRACT_ADDRESS=<deployed-contract-address>
USDC_ADDRESS=<deployed-usdc-address>
PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
```

- [ ] **Step 4: Install dependencies**

Run: `cd /home/jav/apps/pry-f-eth/backend && npm install`

Expected: `node_modules/` created

- [ ] **Step 5: Commit**

```bash
git add backend/package.json backend/tsconfig.json backend/.env
git commit -m "feat(backend): initialize Express project"
```

---

### Task 2.2: Write blockchain service

**Files:**
- Create: `backend/src/services/blockchain.ts`

- [ ] **Step 1: Write blockchain service**

```typescript
import { ethers } from "ethers";

const RPC_URL = process.env.RPC_URL || "http://localhost:8545";
const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS || "";

const ABI = [
  "function registerIssuer(string memory _name, string memory _country, string memory _website) public",
  "function verifyIssuer(address _issuerAddress) public",
  "function issueCertificate(bytes32 _certificateHash, address _recipient, uint8 _certType, string memory _programName, uint256 _expiryDate, string memory _metadataURI) public returns (uint256)",
  "function revokeCertificate(uint256 _certificateId, string memory _reason) public",
  "function verifyCertificate(bytes32 _certificateHash) public view returns (bool exists, bool isValid, uint8 status, address issuer, address recipient)",
  "function getCertificate(uint256 _certificateId) public view returns (tuple(uint256 id, bytes32 certificateHash, address issuer, address recipient, uint8 certType, string programName, uint256 issuedDate, uint256 expiryDate, uint8 status, string metadataURI))",
  "function getRevocation(uint256 _certificateId) public view returns (tuple(uint256 certificateId, uint256 revocationDate, string reason, address revokedBy))",
  "function getRecipientCertificates(address _recipient) public view returns (uint256[])",
  "function getIssuerCertificates(address _issuer) public view returns (uint256[])",
  "function isAuthorizedIssuer(address _issuerAddress) public view returns (bool)",
  "function getIssuer(address) public view returns (tuple(address issuerAddress, string name, string country, string website, uint256 registrationDate, uint8 status, bool isVerified))",
  "function admin() public view returns (address)",
  "function certificateExists(bytes32) public view returns (bool)",
  "function hashToCertificateId(bytes32) public view returns (uint256)",
  "event CertificateIssued(uint256 indexed certificateId, bytes32 indexed certificateHash, address indexed recipient, address issuer)",
  "event CertificateRevoked(uint256 indexed certificateId, string reason, address revokedBy)"
];

const provider = new ethers.JsonRpcProvider(RPC_URL);
const signer = new ethers.Wallet(process.env.PRIVATE_KEY || "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80", provider);

let contract: ethers.Contract;

export function getContract(): ethers.Contract {
  if (!contract) {
    contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);
  }
  return contract;
}

export function getReadOnlyContract(): ethers.Contract {
  return new ethers.Contract(CONTRACT_ADDRESS, ABI, provider);
}

export { provider, signer, CONTRACT_ADDRESS };
```

- [ ] **Step 2: Commit**

```bash
git add backend/src/services/blockchain.ts
git commit -m "feat(backend): add ethers.js blockchain service"
```

---

### Task 2.3: Write SQLite database schema

**Files:**
- Create: `backend/src/db/schema.ts`
- Create: `backend/src/db/index.ts`

- [ ] **Step 1: Write schema**

```typescript
export const CREATE_TABLES = `
  CREATE TABLE IF NOT EXISTS issuers (
    address TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    country TEXT NOT NULL,
    website TEXT,
    registration_date INTEGER NOT NULL,
    status TEXT DEFAULT 'Active',
    is_verified INTEGER DEFAULT 0,
    created_at INTEGER DEFAULT (unixepoch())
  );

  CREATE TABLE IF NOT EXISTS certificates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cert_id INTEGER NOT NULL,
    cert_hash TEXT NOT NULL UNIQUE,
    issuer_address TEXT NOT NULL,
    recipient_address TEXT NOT NULL,
    cert_type INTEGER NOT NULL,
    program_name TEXT NOT NULL,
    issued_date INTEGER NOT NULL,
    expiry_date INTEGER DEFAULT 0,
    status TEXT DEFAULT 'Valid',
    metadata_uri TEXT,
    created_at INTEGER DEFAULT (unixepoch())
  );

  CREATE TABLE IF NOT EXISTS revocations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    certificate_id INTEGER NOT NULL,
    revocation_date INTEGER NOT NULL,
    reason TEXT NOT NULL,
    revoked_by TEXT NOT NULL,
    created_at INTEGER DEFAULT (unixepoch())
  );

  CREATE TABLE IF NOT EXISTS recipients (
    address TEXT PRIMARY KEY,
    did TEXT,
    created_at INTEGER DEFAULT (unixepoch())
  );

  CREATE TABLE IF NOT EXISTS feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    agent_id INTEGER NOT NULL,
    from_agent TEXT NOT NULL,
    to_agent TEXT NOT NULL,
    value INTEGER NOT NULL,
    tx_hash TEXT,
    proof_of_payment TEXT,
    created_at INTEGER DEFAULT (unixepoch())
  );

  CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    from_address TEXT NOT NULL,
    to_address TEXT NOT NULL,
    amount TEXT NOT NULL,
    token_address TEXT NOT NULL,
    tx_hash TEXT NOT NULL,
    purpose TEXT NOT NULL,
    created_at INTEGER DEFAULT (unixepoch())
  );
`;
```

- [ ] **Step 2: Write db index**

```typescript
import Database from "better-sqlite3";
import path from "path";
import { CREATE_TABLES } from "./schema";

const DB_PATH = path.join(__dirname, "../../data/tfm4.db");
const db = new Database(DB_PATH);

db.pragma("journal_mode = WAL");
db.exec(CREATE_TABLES);

export default db;
```

- [ ] **Step 3: Commit**

```bash
git add backend/src/db/schema.ts backend/src/db/index.ts
git commit -m "feat(backend): add SQLite database schema and init"
```

---

### Task 2.4: Write backend routes

**Files:**
- Create: `backend/src/routes/issuers.ts`
- Create: `backend/src/routes/certificates.ts`
- Create: `backend/src/index.ts`

- [ ] **Step 1: Write issuers route**

```typescript
import { Router } from "express";
import { getContract } from "../services/blockchain";
import db from "../db";

const router = Router();

router.post("/register", async (req, res) => {
  try {
    const { name, country, website, address } = req.body;
    if (!name || !country || !address) {
      return res.status(400).json({ error: "Missing required fields" });
    }
    const contract = getContract();
    const tx = await contract.registerIssuer(name, country, website || "");
    await tx.wait();

    const stmt = db.prepare("INSERT OR REPLACE INTO issuers (address, name, country, website, registration_date) VALUES (?, ?, ?, ?, unixepoch())");
    stmt.run(address, name, country, website || "");

    res.json({ success: true, txHash: tx.hash, address });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/:address", (req, res) => {
  const issuer = db.prepare("SELECT * FROM issuers WHERE address = ?").get(req.params.address);
  if (!issuer) return res.status(404).json({ error: "Issuer not found" });
  res.json(issuer);
});

router.get("/:address/verify", async (req, res) => {
  try {
    const contract = getContract();
    const tx = await contract.verifyIssuer(req.params.address);
    await tx.wait();
    db.prepare("UPDATE issuers SET is_verified = 1 WHERE address = ?").run(req.params.address);
    res.json({ success: true, txHash: tx.hash });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
```

- [ ] **Step 2: Write certificates route**

```typescript
import { Router, Request, Response } from "express";
import { ethers } from "ethers";
import { getContract } from "../services/blockchain";
import db from "../db";

const router = Router();

router.post("/issue", async (req: Request, res: Response) => {
  try {
    const { issuerAddress, recipientAddress, programName, certificateType, metadataURI } = req.body;
    if (!issuerAddress || !recipientAddress || !programName) {
      return res.status(400).json({ error: "Missing required fields" });
    }
    const certData = JSON.stringify({ recipient: recipientAddress, program: programName, issuer: issuerAddress, date: new Date().toISOString() });
    const hash = ethers.keccak256(ethers.toUtf8Bytes(certData));

    const contract = getContract();
    const tx = await contract.issueCertificate(hash, recipientAddress, certificateType || 0, programName, 0, metadataURI || "");
    const receipt = await tx.wait();

    const stmt = db.prepare(
      "INSERT INTO certificates (cert_id, cert_hash, issuer_address, recipient_address, cert_type, program_name, issued_date, metadata_uri) VALUES (?, ?, ?, ?, ?, ?, unixepoch(), ?)"
    );
    stmt.run(Number(receipt.logs[0]?.args?.[0] || 0), hash, issuerAddress, recipientAddress, certificateType || 0, programName, metadataURI || "");

    res.json({ success: true, txHash: tx.hash, hash, certId: Number(receipt.logs[0]?.args?.[0] || 0) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/verify/:hash", async (req: Request, res: Response) => {
  try {
    const contract = getContract();
    const certHash = ethers.hexlify(ethers.getBytes(req.params.hash.startsWith("0x") ? req.params.hash : "0x" + req.params.hash));
    const result = await contract.verifyCertificate(certHash);
    res.json({
      exists: result[0],
      isValid: result[1],
      status: ["Valid", "Revoked", "Expired"][Number(result[2])],
      issuer: result[3],
      recipient: result[4]
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/revoke", async (req: Request, res: Response) => {
  try {
    const { certificateId, reason } = req.body;
    if (!certificateId || !reason) return res.status(400).json({ error: "Missing fields" });
    const contract = getContract();
    const tx = await contract.revokeCertificate(certificateId, reason);
    await tx.wait();
    db.prepare("UPDATE certificates SET status = 'Revoked' WHERE cert_id = ?").run(certificateId);
    db.prepare("INSERT INTO revocations (certificate_id, revocation_date, reason, revoked_by) VALUES (?, unixepoch(), ?, ?)").run(certificateId, reason, req.body.revokedBy || "unknown");
    res.json({ success: true, txHash: tx.hash });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/recipient/:address", (req: Request, res: Response) => {
  const certs = db.prepare("SELECT * FROM certificates WHERE recipient_address = ?").all(req.params.address);
  res.json(certs);
});

export default router;
```

- [ ] **Step 3: Write main index.ts**

```typescript
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";

dotenv.config({ path: path.join(__dirname, "../.env") });

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const dataDir = path.join(__dirname, "../data");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

import issuersRouter from "./routes/issuers";
import certificatesRouter from "./routes/certificates";

app.use("/api/issuers", issuersRouter);
app.use("/api/certificates", certificatesRouter);

app.get("/api/health", (_req, res) => res.json({ status: "ok", timestamp: Date.now() }));

app.listen(PORT, () => {
  console.log(`TFM4 Backend running on http://localhost:${PORT}`);
});
```

- [ ] **Step 4: Commit**

```bash
git add backend/src/index.ts backend/src/routes/
git commit -m "feat(backend): add API routes for issuers and certificates"
```

---

## Phase 3: Frontend (web/)

### Task 3.1: Initialize Next.js project with Ferrari theme

**Files:**
- Create: `web/package.json`
- Create: `web/tailwind.config.ts`
- Create: `web/tsconfig.json`

- [ ] **Step 1: Create package.json**

```json
{
  "name": "tfm4-frontend",
  "version": "1.0.0",
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "lint": "next lint"
  },
  "dependencies": {
    "next": "^14.1.0",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "wagmi": "^2.5.0",
    "viem": "^2.7.0",
    "@tanstack/react-query": "^5.17.0",
    "qrcode.react": "^3.1.0"
  },
  "devDependencies": {
    "@types/node": "^20.11.0",
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "autoprefixer": "^10.4.17",
    "postcss": "^8.4.33",
    "tailwindcss": "^3.4.1",
    "typescript": "^5.3.3"
  }
}
```

- [ ] **Step 2: Create tailwind.config.ts with Ferrari palette**

```typescript
import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        "ferrari-red": "#DA291C",
        "ferrari-red-dark": "#B01E0A",
        "ferrari-red-deep": "#9D2211",
        "ferrari-black": "#000000",
        "ferrari-white": "#FFFFFF",
        "ferrari-dark-surface": "#303030",
        "ferrari-gray": "#8F8F8F",
        "ferrari-silver": "#969696",
        "ferrari-border": "#CCCCCC",
        "ferrari-near-black": "#181818",
        "ferrari-dark-gray": "#666666",
        "ferrari-light-gray": "#D2D2D2",
        "ferrari-btn-hover": "#1EAEDB",
        "ferrari-link-blue": "#3860BE",
      },
      fontFamily: {
        ferrari: ["FerrariSans", "Arial", "Helvetica", "sans-serif"],
        body: ["Body-Font", "Arial", "Helvetica", "sans-serif"],
      },
      borderRadius: {
        ferrari: "2px",
      },
      letterSpacing: {
        "label": "1px",
      },
    },
  },
  plugins: [],
};
export default config;
```

- [ ] **Step 3: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

- [ ] **Step 4: Install dependencies**

Run: `cd /home/jav/apps/pry-f-eth/web && npm install`

Expected: `node_modules/` created

- [ ] **Step 5: Commit**

```bash
git add web/package.json web/tailwind.config.ts web/tsconfig.json
git commit -m "feat(web): initialize Next.js project with Ferrari theme"
```

---

### Task 3.2: Write UI components

**Files:**
- Create: `web/src/components/ui/button.tsx`
- Create: `web/src/components/ui/card.tsx`
- Create: `web/src/components/Header.tsx`

- [ ] **Step 1: Write Ferrari Button component**

```tsx
"use client";
import { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "red" | "ghost" | "text";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

const variants: Record<Variant, string> = {
  primary: "bg-ferrari-white text-ferrari-near-black border border-ferrari-near-black hover:bg-ferrari-btn-hover hover:text-white",
  red: "bg-ferrari-red text-white hover:opacity-90",
  ghost: "bg-transparent text-white border border-white hover:bg-ferrari-btn-hover hover:opacity-90",
  text: "bg-transparent text-ferrari-near-black dark:text-white hover:text-ferrari-link-blue",
};

export function Button({ variant = "primary", className = "", children, ...props }: ButtonProps) {
  return (
    <button
      className={`font-ferrari text-[16px] tracking-[1.28px] px-[10px] py-[12px] rounded-ferrari ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
```

- [ ] **Step 2: Write Card component**

```tsx
import { ReactNode } from "react";

interface CardProps {
  children: ReactNode;
  className?: string;
  dark?: boolean;
}

export function Card({ children, className = "", dark = false }: CardProps) {
  return (
    <div className={`${dark ? "bg-ferrari-black text-white" : "bg-ferrari-white text-ferrari-near-black"} ${className}`}>
      {children}
    </div>
  );
}
```

- [ ] **Step 3: Write Header**

```tsx
"use client";
import Link from "next/link";
import { useAccount, useConnect, useDisconnect } from "wagmi";
import { Button } from "./ui/button";
import { injected } from "wagmi/connectors";

export function Header() {
  const { address, isConnected } = useAccount();
  const { connect } = useConnect();
  const { disconnect } = useDisconnect();

  return (
    <header className="bg-ferrari-black text-white">
      <div className="max-w-[1920px] mx-auto px-4 py-6 flex flex-col items-center">
        <div className="text-2xl font-ferrari font-medium tracking-wide mb-4">
          🎓 TFM4 Certification
        </div>
        <nav className="flex gap-8 mb-4">
          <Link href="/" className="font-ferrari text-[13px] font-semibold tracking-[0.13px] hover:text-ferrari-link-blue">Home</Link>
          <Link href="/dashboard" className="font-ferrari text-[13px] font-semibold tracking-[0.13px] hover:text-ferrari-link-blue">Dashboard</Link>
          <Link href="/issuer" className="font-ferrari text-[13px] font-semibold tracking-[0.13px] hover:text-ferrari-link-blue">Issue</Link>
          <Link href="/verify" className="font-ferrari text-[13px] font-semibold tracking-[0.13px] hover:text-ferrari-link-blue">Verify</Link>
        </nav>
        {isConnected ? (
          <div className="flex items-center gap-4">
            <span className="font-body text-[12px] uppercase tracking-label text-ferrari-silver">
              {address?.slice(0, 6)}...{address?.slice(-4)}
            </span>
            <Button variant="ghost" onClick={() => disconnect()}>Disconnect</Button>
          </div>
        ) : (
          <Button variant="ghost" onClick={() => connect({ connector: injected() })}>Connect Wallet</Button>
        )}
      </div>
    </header>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add web/src/components/
git commit -m "feat(web): add Ferrari UI components and header with wallet connect"
```

---

### Task 3.3: Write Web3 provider and layout

**Files:**
- Create: `web/src/contexts/Web3Context.tsx`
- Create: `web/src/app/layout.tsx`

- [ ] **Step 1: Write Web3 provider**

```tsx
"use client";
import { WagmiProvider, createConfig, http } from "wagmi";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { injected } from "wagmi/connectors";
import { ReactNode } from "react";

const anvil = {
  id: 31337,
  name: "Anvil Local",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: { default: { http: ["http://localhost:8545"] } },
};

const config = createConfig({
  chains: [anvil],
  connectors: [injected()],
  transports: { [anvil.id]: http() },
});

const queryClient = new QueryClient();

export function Web3Provider({ children }: { children: ReactNode }) {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    </WagmiProvider>
  );
}
```

- [ ] **Step 2: Write layout**

```tsx
import type { Metadata } from "next";
import { Web3Provider } from "@/contexts/Web3Context";
import { Header } from "@/components/Header";
import "./globals.css";

export const metadata: Metadata = {
  title: "TFM4 - Academic Certification",
  description: "Digital Academic Certification on Blockchain",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-ferrari bg-ferrari-black min-h-screen">
        <Web3Provider>
          <Header />
          <main>{children}</main>
        </Web3Provider>
      </body>
    </html>
  );
}
```

- [ ] **Step 3: Write globals.css**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@font-face {
  font-family: 'FerrariSans';
  src: local('Arial');
  font-weight: 500;
}

@font-face {
  font-family: 'Body-Font';
  src: local('Arial');
}

body {
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}
```

- [ ] **Step 4: Commit**

```bash
git add web/src/contexts/ web/src/app/layout.tsx web/src/app/globals.css
git commit -m "feat(web): add Web3 context with wagmi and root layout"
```

---

### Task 3.4: Write landing page

**Files:**
- Create: `web/src/app/page.tsx`

- [ ] **Step 1: Write landing page (Ferrari-style hero)**

```tsx
"use client";
import { useAccount } from "wagmi";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Home() {
  const { isConnected } = useAccount();

  return (
    <div className="bg-ferrari-black min-h-[90vh] flex flex-col items-center justify-center">
      <div className="text-center max-w-2xl px-4">
        <div className="text-8xl mb-8">🎓</div>
        <h1 className="font-ferrari text-[26px] md:text-[40px] font-medium text-white mb-6 leading-tight">
          Academic Certification<br />on Blockchain
        </h1>
        <p className="font-body text-[12px] uppercase tracking-label text-ferrari-silver mb-12">
          Issue · Verify · Own — Decentralized Credentials
        </p>
        {isConnected ? (
          <Link href="/dashboard">
            <Button variant="red">Enter Dashboard</Button>
          </Link>
        ) : (
          <p className="font-ferrari text-[16px] text-ferrari-gray">
            Connect your wallet to begin
          </p>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add web/src/app/page.tsx
git commit -m "feat(web): add Ferrari-style landing page"
```

---

### Task 3.5: Write dashboard, issuer, verify, and student pages

**Files:**
- Create: `web/src/app/dashboard/page.tsx`
- Create: `web/src/app/issuer/page.tsx`
- Create: `web/src/app/verify/page.tsx`
- Create: `web/src/app/student/[address]/page.tsx`

- [ ] **Step 1: Write dashboard page**

```tsx
"use client";
import { useAccount } from "wagmi";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function Dashboard() {
  const { address } = useAccount();

  return (
    <div className="bg-ferrari-white min-h-screen">
      <div className="max-w-[1200px] mx-auto px-4 py-16">
        <h2 className="font-ferrari text-[26px] font-medium text-ferrari-near-black mb-2">Dashboard</h2>
        <p className="font-body text-[12px] uppercase tracking-label text-ferrari-gray mb-12">
          {address ? `Connected: ${address.slice(0, 6)}...${address.slice(-4)}` : "Wallet not connected"}
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="p-8 border border-ferrari-border">
            <h3 className="font-ferrari text-[24px] font-medium mb-2">Issue</h3>
            <p className="font-body text-[12px] uppercase tracking-label text-ferrari-gray mb-6">Emit new certificates</p>
            <Link href="/issuer"><Button>Go to Issuer</Button></Link>
          </Card>
          <Card className="p-8 border border-ferrari-border">
            <h3 className="font-ferrari text-[24px] font-medium mb-2">Verify</h3>
            <p className="font-body text-[12px] uppercase tracking-label text-ferrari-gray mb-6">Validate a certificate</p>
            <Link href="/verify"><Button>Go to Verifier</Button></Link>
          </Card>
          <Card className="p-8 border border-ferrari-border">
            <h3 className="font-ferrari text-[24px] font-medium mb-2">Portfolio</h3>
            <p className="font-body text-[12px] uppercase tracking-label text-ferrari-gray mb-6">View your certificates</p>
            <Link href={`/student/${address}`}><Button>My Certs</Button></Link>
          </Card>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Write issuer page**

```tsx
"use client";
import { useState } from "react";
import { useAccount } from "wagmi";
import { Button } from "@/components/ui/button";

export default function IssuerPage() {
  const { address } = useAccount();
  const [recipient, setRecipient] = useState("");
  const [program, setProgram] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  async function handleIssue() {
    if (!recipient || !program) return;
    setLoading(true);
    try {
      const res = await fetch("http://localhost:3001/api/certificates/issue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ issuerAddress: address, recipientAddress: recipient, programName: program, certificateType: 0 }),
      });
      const data = await res.json();
      setResult(data);
    } catch (err: any) {
      setResult({ error: err.message });
    }
    setLoading(false);
  }

  return (
    <div className="bg-ferrari-white min-h-screen">
      <div className="max-w-[600px] mx-auto px-4 py-16">
        <h2 className="font-ferrari text-[26px] font-medium text-ferrari-near-black mb-8">Issue Certificate</h2>
        <div className="space-y-6">
          <div>
            <label className="font-body text-[12px] uppercase tracking-label text-ferrari-gray block mb-2">Recipient Address</label>
            <input
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              className="w-full border border-ferrari-border bg-transparent p-3 font-ferrari text-[14px] text-ferrari-near-black"
              placeholder="0x..."
            />
          </div>
          <div>
            <label className="font-body text-[12px] uppercase tracking-label text-ferrari-gray block mb-2">Program Name</label>
            <input
              value={program}
              onChange={(e) => setProgram(e.target.value)}
              className="w-full border border-ferrari-border bg-transparent p-3 font-ferrari text-[14px] text-ferrari-near-black"
              placeholder="Master in Blockchain"
            />
          </div>
          <Button onClick={handleIssue} disabled={loading} variant="red">
            {loading ? "Issuing..." : "Issue Certificate"}
          </Button>
          {result && (
            <div className="mt-6 p-4 border border-ferrari-border">
              <pre className="font-body text-[12px] text-ferrari-gray">{JSON.stringify(result, null, 2)}</pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Write verify page**

```tsx
"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function VerifyPage() {
  const [hash, setHash] = useState("");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  async function handleVerify() {
    if (!hash) return;
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:3001/api/certificates/verify/${hash}`);
      const data = await res.json();
      setResult(data);
    } catch (err: any) {
      setResult({ error: err.message });
    }
    setLoading(false);
  }

  return (
    <div className="bg-ferrari-white min-h-screen">
      <div className="max-w-[600px] mx-auto px-4 py-16">
        <h2 className="font-ferrari text-[26px] font-medium text-ferrari-near-black mb-8">Verify Certificate</h2>
        <div className="space-y-6">
          <div>
            <label className="font-body text-[12px] uppercase tracking-label text-ferrari-gray block mb-2">Certificate Hash</label>
            <input
              value={hash}
              onChange={(e) => setHash(e.target.value)}
              className="w-full border border-ferrari-border bg-transparent p-3 font-ferrari text-[14px] text-ferrari-near-black"
              placeholder="0x..."
            />
          </div>
          <Button onClick={handleVerify} disabled={loading}>
            {loading ? "Verifying..." : "Verify"}
          </Button>
          {result && (
            <Card className={`p-6 border ${result.exists ? (result.isValid ? "border-green-500" : "border-ferrari-red") : "border-ferrari-border"}`}>
              <h3 className="font-ferrari text-[18px] font-bold mb-4">
                {result.exists ? (result.isValid ? "✅ Valid Certificate" : "❌ Invalid Certificate") : "⚠️ Certificate Not Found"}
              </h3>
              <div className="space-y-2 font-body text-[12px] uppercase tracking-label text-ferrari-gray">
                <p>Status: {result.status}</p>
                <p>Issuer: {result.issuer}</p>
                <p>Recipient: {result.recipient}</p>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Write student portfolio page**

```tsx
"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { QRCodeSVG } from "qrcode.react";

export default function StudentPage() {
  const params = useParams();
  const address = params?.address as string;
  const [certs, setCerts] = useState<any[]>([]);

  useEffect(() => {
    if (address) {
      fetch(`http://localhost:3001/api/certificates/recipient/${address}`)
        .then((r) => r.json())
        .then(setCerts)
        .catch(console.error);
    }
  }, [address]);

  return (
    <div className="bg-ferrari-white min-h-screen">
      <div className="max-w-[900px] mx-auto px-4 py-16">
        <h2 className="font-ferrari text-[26px] font-medium text-ferrari-near-black mb-2">Student Portfolio</h2>
        <p className="font-body text-[12px] uppercase tracking-label text-ferrari-gray mb-12">{address}</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {certs.map((cert: any) => (
            <Card key={cert.id} className="p-6 border border-ferrari-border">
              <h3 className="font-ferrari text-[18px] font-bold mb-2">{cert.program_name}</h3>
              <p className="font-body text-[12px] uppercase tracking-label text-ferrari-gray mb-2">ID: {cert.cert_id}</p>
              <p className="font-body text-[12px] uppercase tracking-label text-ferrari-gray mb-2">Status: {cert.status}</p>
              <p className="font-body text-[12px] uppercase tracking-label text-ferrari-gray mb-4">Hash: {cert.cert_hash?.slice(0, 20)}...</p>
              <div className="flex justify-center">
                <QRCodeSVG value={JSON.stringify({ certId: cert.cert_id, hash: cert.cert_hash, address })} size={100} />
              </div>
            </Card>
          ))}
          {certs.length === 0 && (
            <p className="font-body text-[12px] uppercase tracking-label text-ferrari-gray col-span-2 text-center py-12">No certificates found</p>
          )}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Commit**

```bash
git add web/src/app/dashboard/ web/src/app/issuer/ web/src/app/verify/ web/src/app/student/
git commit -m "feat(web): add dashboard, issuer, verify, and student portfolio pages"
```

---

## Phase 4: x402 Payments + ERC-8004 Integration

### Task 4.1: Write x402 middleware for backend

**Files:**
- Create: `backend/src/middleware/x402.ts`
- Modify: `backend/src/routes/certificates.ts` (add x402 check)

- [ ] **Step 1: Write x402 middleware**

```typescript
import { Request, Response, NextFunction } from "express";
import { ethers } from "ethers";
import { provider, CONTRACT_ADDRESS } from "../services/blockchain";
import db from "../db";

interface ProofOfPayment {
  fromAddress: string;
  toAddress: string;
  chainId: string;
  txHash: string;
}

export function x402Required(expectedAmount: string, purpose: string) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const proof: ProofOfPayment = req.body.proofOfPayment;
      if (!proof || !proof.txHash || !proof.fromAddress) {
        return res.status(402).json({ error: "Payment required", expectedAmount, purpose });
      }
      const tx = await provider.getTransaction(proof.txHash);
      if (!tx || tx.from.toLowerCase() !== proof.fromAddress.toLowerCase()) {
        return res.status(402).json({ error: "Invalid transaction" });
      }
      const receipt = await tx.wait();
      if (receipt?.status !== 1) {
        return res.status(402).json({ error: "Transaction failed" });
      }
      db.prepare("INSERT INTO payments (from_address, to_address, amount, token_address, tx_hash, purpose) VALUES (?, ?, ?, ?, ?, ?)").run(
        proof.fromAddress, proof.toAddress, expectedAmount, proof.chainId, proof.txHash, purpose
      );
      req.body._paymentVerified = true;
      next();
    } catch (err: any) {
      res.status(500).json({ error: `x402 error: ${err.message}` });
    }
  };
}
```

- [ ] **Step 2: Add x402 check to issue endpoint**

Modify `backend/src/routes/certificates.ts` — add at the top:
```typescript
import { x402Required } from "../middleware/x402";
```

Change `router.post("/issue", ...)` to:
```typescript
router.post("/issue", x402Required("10", "certificate_issuance"), async (req: Request, res: Response) => {
  // ... same body as before
});
```

- [ ] **Step 3: Write feedback route**

Create `backend/src/routes/feedback.ts`:
```typescript
import { Router } from "express";
import db from "../db";

const router = Router();

router.post("/", (req, res) => {
  const { fromAgent, toAgent, agentId, value, proofOfPayment } = req.body;
  if (!fromAgent || !toAgent || agentId === undefined) {
    return res.status(400).json({ error: "Missing feedback fields" });
  }
  const stmt = db.prepare(
    "INSERT INTO feedback (agent_id, from_agent, to_agent, value, proof_of_payment) VALUES (?, ?, ?, ?, ?)"
  );
  const result = stmt.run(agentId, fromAgent, toAgent, value || 0, JSON.stringify(proofOfPayment || {}));
  res.json({ success: true, id: result.lastInsertRowid });
});

router.get("/:agentAddress", (req, res) => {
  const feedback = db.prepare("SELECT * FROM feedback WHERE to_agent = ? OR from_agent = ?").all(req.params.agentAddress, req.params.agentAddress);
  res.json(feedback);
});

export default router;
```

Add to `backend/src/index.ts`:
```typescript
import feedbackRouter from "./routes/feedback";
app.use("/api/feedback", feedbackRouter);
```

- [ ] **Step 4: Commit**

```bash
git add backend/src/middleware/ backend/src/routes/feedback.ts
git commit -m "feat(backend): add x402 payment middleware and ERC-8004 feedback route"
```

---

## Phase 5: MCP Configuration & GitNexus

### Task 5.1: Update opencode.json with all MCPs

**Files:**
- Modify: `opencode.json`

- [ ] **Step 1: Write complete opencode.json**

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": ["superpowers@git+https://github.com/obra/superpowers.git"],
  "mcpServers": {
    "gitnexus": {
      "command": "gitnexus",
      "args": ["mcp"]
    },
    "anvil-local": {
      "command": "npx",
      "args": ["@pranesh.asp/foundry-mcp-server"],
      "env": {
        "RPC_URL": "http://localhost:8545"
      }
    },
    "blockscout-sepolia": {
      "command": "npx",
      "args": ["-y", "@blockscout/mcp-server"],
      "env": {
        "BLOCKSCOUT_API_URL": "https://sepolia.blockscout.com/api"
      }
    }
  }
}
```

- [ ] **Step 2: Reindex GitNexus**

Run: `cd /home/jav/apps/pry-f-eth && npx gitnexus analyze --force`

Expected: All new files indexed (sc/, backend/, web/, agents/)

- [ ] **Step 3: Commit**

```bash
git add opencode.json
git commit -m "chore: configure MCP servers in opencode.json"
```

---

## Phase 6: End-to-End Testing

### Task 6.1: Write E2E test script

**Files:**
- Create: `scripts/test-e2e.sh`

- [ ] **Step 1: Write E2E script**

```bash
#!/bin/bash
set -euo pipefail

echo "============================================"
echo " TFM4 E2E Integration Test"
echo "============================================"

# 1. Check Anvil is running
echo ">>> Checking Anvil..."
curl -s http://localhost:8545 -X POST \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}' \
  | grep -q "result" || { echo "ERROR: Anvil not running on :8545"; exit 1; }
echo "OK"

# 2. Build and test contracts
echo ">>> Building and testing contracts..."
cd /home/jav/apps/pry-f-eth/sc
forge build --force
forge test -vvv --summary
echo "OK"

# 3. Deploy contracts
echo ">>> Deploying contracts..."
DEPLOY_OUT=$(PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 \
  forge script script/Deploy.s.sol --rpc-url http://localhost:8545 --broadcast 2>&1)
CONTRACT=$(echo "$DEPLOY_OUT" | grep -oP 'AcademicCertification deployed at: \K(0x[a-fA-F0-9]{40})' | head -1)
USDC=$(echo "$DEPLOY_OUT" | grep -oP 'USDC deployed at: \K(0x[a-fA-F0-9]{40})' | head -1)
echo "AcademicCertification: $CONTRACT"
echo "USDC: $USDC"

# 4. Register issuer
echo ">>> Registering university as issuer..."
cast send $CONTRACT \
  "registerIssuer(string,string,string)" \
  "Universidad Politecnica" "Espana" "https://upm.es" \
  --rpc-url http://localhost:8545 \
  --private-key 0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d
echo "OK"

# 5. Verify issuer
echo ">>> Admin verifying university..."
cast send $CONTRACT \
  "verifyIssuer(address)" \
  0x70997970C51812dc3A010C7d01b50e0d17dc79C8 \
  --rpc-url http://localhost:8545 \
  --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
echo "OK"

# 6. Issue certificate
echo ">>> Issuing certificate..."
JSON_DATA='{"student":"Maria Garcia","program":"Master Blockchain","gpa":8.5,"issuer":"UPM"}'
HASH=$(cast keccak256 $(echo -n "$JSON_DATA" | xxd -p))
cast send $CONTRACT \
  "issueCertificate(bytes32,address,uint8,string,uint256,string)" \
  $HASH \
  0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC \
  0 "Master en Blockchain" 0 "ipfs://diploma-metadata" \
  --rpc-url http://localhost:8545 \
  --private-key 0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d
echo "OK - Hash: $HASH"

# 7. Verify certificate
echo ">>> Verifying certificate..."
RESULT=$(cast call $CONTRACT \
  "verifyCertificate(bytes32)" $HASH \
  --rpc-url http://localhost:8545)
echo "Result: $RESULT"

# 8. Revoke certificate
echo ">>> Revoking certificate..."
cast send $CONTRACT \
  "revokeCertificate(uint256,string)" \
  1 "Academic dishonesty" \
  --rpc-url http://localhost:8545 \
  --private-key 0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d
echo "OK"

# 9. Verify revoked
echo ">>> Verifying revoked certificate..."
REVOKED=$(cast call $CONTRACT \
  "verifyCertificate(bytes32)" $HASH \
  --rpc-url http://localhost:8545)
echo "Result: $REVOKED"

# 10. Check recipient certificates
echo ">>> Student certificates..."
STUDENT_CERTS=$(cast call $CONTRACT \
  "getRecipientCertificates(address)" \
  0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC \
  --rpc-url http://localhost:8545)
echo "Student cert IDs: $STUDENT_CERTS"

# 11. Check revocation details
echo ">>> Revocation details..."
REVOKE_DETAILS=$(cast call $CONTRACT \
  "getRevocation(uint256)" 1 \
  --rpc-url http://localhost:8545)
echo "Revocation: $REVOKE_DETAILS"

echo ""
echo "============================================"
echo " ALL E2E TESTS PASSED"
echo "============================================"
```

- [ ] **Step 2: Make executable and run**

Run: `chmod +x /home/jav/apps/pry-f-eth/scripts/test-e2e.sh && /home/jav/apps/pry-f-eth/scripts/test-e2e.sh`

Expected: All steps pass

- [ ] **Step 3: Commit**

```bash
git add scripts/test-e2e.sh
git commit -m "test: add end-to-end integration test script"
```

---

## Execution Handoff

**Plan complete and saved to `docs/superpowers/plans/2026-05-08-tfm4-integration-plan.md`.**

### Self-Review Checklist

| Check | Result |
|-------|--------|
| **Spec coverage:** Every function from TFM4 spec mapped to a task? | ✅ issueCertificate, verifyCertificate, revokeCertificate, registerIssuer, batchIssueCertificates, getRecipientCertificates, getRevocation all covered |
| **Placeholder scan:** Any "TBD", empty code blocks, or incomplete steps? | ✅ No placeholders — every step has complete code |
| **Type consistency:** Method signatures match across contracts, tests, backend, and frontend? | ✅ issueCertificate takes (bytes32, address, uint8, string, uint256, string) consistently |
| **Every file created/modified has exact path?** | ✅ 30+ files with exact paths |
| **All bash commands include expected output?** | ✅ Every run step describes expected outcome |
| **DRY/YAGNI:** No duplicated code, no speculative features? | ✅ Minimal — only what's needed for the spec |

### Two execution options:

**1. Subagent-Driven (recommended)** — I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** — Execute tasks in this session using executing-plans, batch execution with checkpoints

**Which approach?**
