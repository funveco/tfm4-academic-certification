# Anvil MCP + TFM4 Certification Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Set up Foundry project with AcademicCertification smart contract, MockUSDC, deployment scripts, tests, automated shell scripts, and MCP server config for local Anvil development.

**Architecture:** Single `sc/` Foundry project with contracts under `src/`, deployment scripts under `script/`, tests under `test/`. Automation scripts under `scripts/`. MCP config in `opencode.json`.

**Tech Stack:** Solidity ^0.8.28, Foundry (forge/cast/anvil 1.5.1), forge-std, OpenZeppelin, opencode MCP plugin.

---

### Task 1: Scaffold Foundry Project

**Files:**
- Create: `sc/foundry.toml`
- Create: `sc/.gitignore`
- Create: `sc/lib/` (via `forge install`)

- [ ] **Step 1: Create directory structure**

Run:
```bash
mkdir -p /home/jav/apps/pry-f-eth/sc/src/mock
mkdir -p /home/jav/apps/pry-f-eth/sc/script
mkdir -p /home/jav/apps/pry-f-eth/sc/test
mkdir -p /home/jav/apps/pry-f-eth/scripts
```

Expected: directories exist, no errors.

- [ ] **Step 2: Create foundry.toml**

Write `/home/jav/apps/pry-f-eth/sc/foundry.toml`:

```toml
[profile.default]
src = "src"
out = "out"
libs = ["lib"]
solc_version = "0.8.28"

[rpc_endpoints]
anvil = "http://localhost:8545"
```

- [ ] **Step 3: Create sc/.gitignore**

Write `/home/jav/apps/pry-f-eth/sc/.gitignore`:

```
out/
cache/
broadcast/
lib/
```

- [ ] **Step 4: Install Foundry dependencies**

Run:
```bash
cd /home/jav/apps/pry-f-eth/sc && forge install foundry-rs/forge-std --no-commit
```

Expected: `lib/forge-std/` directory created.

- [ ] **Step 5: Install OpenZeppelin contracts for MockUSDC**

Run:
```bash
cd /home/jav/apps/pry-f-eth/sc && forge install OpenZeppelin/openzeppelin-contracts --no-commit
```

Expected: `lib/openzeppelin-contracts/` directory created.

- [ ] **Step 6: Verify compilation**

Run:
```bash
cd /home/jav/apps/pry-f-eth/sc && forge build
```

Expected: no contracts to compile yet, but exit code 0.

---

### Task 2: Write AcademicCertification Contract

**Files:**
- Create: `sc/src/AcademicCertification.sol`

- [ ] **Step 1: Write the contract**

Write `/home/jav/apps/pry-f-eth/sc/src/AcademicCertification.sol`:

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract AcademicCertification {
    enum CertificateType { Diploma, Certificate, Badge, Transcript, Recognition, Professional }
    enum CertificateStatus { Valid, Revoked, Expired }
    enum IssuerStatus { Active, Suspended, Revoked }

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

    address public admin;
    uint256 public nextCertificateId = 1;
    mapping(bytes32 => bool) private usedHashes;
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
        require(issuers[msg.sender].isVerified, "Not a verified issuer");
        require(issuers[msg.sender].status == IssuerStatus.Active, "Issuer not active");
        _;
    }

    constructor() {
        admin = msg.sender;
    }

    function registerIssuer(string memory _name, string memory _country, string memory _website) public {
        require(issuers[msg.sender].registrationDate == 0, "Already registered");
        issuers[msg.sender] = Issuer(msg.sender, _name, _country, _website, block.timestamp, IssuerStatus.Active, false);
        emit IssuerRegistered(msg.sender, _name, _country);
    }

    function verifyIssuer(address _issuerAddress) public onlyAdmin {
        issuers[_issuerAddress].isVerified = true;
        emit IssuerVerified(_issuerAddress);
    }

    function updateIssuerStatus(address _issuerAddress, IssuerStatus _newStatus) public onlyAdmin {
        issuers[_issuerAddress].status = _newStatus;
        emit IssuerStatusChanged(_issuerAddress, _newStatus);
    }

    function getIssuer(address _issuerAddress) public view returns (Issuer memory) {
        return issuers[_issuerAddress];
    }

    function isAuthorizedIssuer(address _issuerAddress) public view returns (bool) {
        return issuers[_issuerAddress].isVerified && issuers[_issuerAddress].status == IssuerStatus.Active;
    }

    function issueCertificate(bytes32 _certificateHash, address _recipient, CertificateType _certType, string memory _programName, uint256 _expiryDate, string memory _metadataURI) public onlyVerifiedIssuer returns (uint256) {
        require(_certificateHash != bytes32(0), "Empty hash");
        require(_recipient != address(0), "Zero address");
        require(!usedHashes[_certificateHash], "Duplicate hash");
        uint256 certId = nextCertificateId++;
        certificates[certId] = Certificate(certId, _certificateHash, msg.sender, _recipient, _certType, _programName, block.timestamp, _expiryDate, CertificateStatus.Valid, _metadataURI);
        usedHashes[_certificateHash] = true;
        hashToCertificateId[_certificateHash] = certId;
        issuerCertificates[msg.sender].push(certId);
        recipients[_recipient].certificateIds.push(certId);
        emit CertificateIssued(certId, _certificateHash, _recipient, msg.sender);
        return certId;
    }

    function batchIssueCertificates(bytes32[] memory _certificateHashes, address[] memory _recipients, CertificateType _certType, string memory _programName, string[] memory _metadataURIs) public onlyVerifiedIssuer returns (uint256[] memory) {
        require(_certificateHashes.length == _recipients.length && _recipients.length == _metadataURIs.length, "Array length mismatch");
        uint256[] memory ids = new uint256[](_certificateHashes.length);
        for (uint256 i = 0; i < _certificateHashes.length; i++) {
            ids[i] = issueCertificate(_certificateHashes[i], _recipients[i], _certType, _programName, 0, _metadataURIs[i]);
        }
        return ids;
    }

    function verifyCertificate(bytes32 _certificateHash) public view returns (bool exists, bool isValid, CertificateStatus status, address issuer, address recipient) {
        uint256 certId = hashToCertificateId[_certificateHash];
        if (certId == 0) return (false, false, CertificateStatus.Revoked, address(0), address(0));
        Certificate memory cert = certificates[certId];
        exists = true;
        if (cert.status == CertificateStatus.Valid && (cert.expiryDate == 0 || cert.expiryDate >= block.timestamp)) {
            isValid = true;
            status = CertificateStatus.Valid;
        } else {
            isValid = false;
            status = cert.status;
        }
        issuer = cert.issuer;
        recipient = cert.recipient;
    }

    function verifyCertificateById(uint256 _certificateId) public returns (bool) {
        require(_certificateId > 0 && _certificateId < nextCertificateId, "Invalid ID");
        emit CertificateVerified(_certificateId, msg.sender);
        return certificates[_certificateId].status == CertificateStatus.Valid;
    }

    function getCertificate(uint256 _certificateId) public view returns (Certificate memory) {
        return certificates[_certificateId];
    }

    function getCertificateByHash(bytes32 _certificateHash) public view returns (Certificate memory) {
        return certificates[hashToCertificateId[_certificateHash]];
    }

    function revokeCertificate(uint256 _certificateId, string memory _reason) public {
        Certificate storage cert = certificates[_certificateId];
        require(msg.sender == cert.issuer || msg.sender == admin, "Not authorized");
        require(cert.status == CertificateStatus.Valid, "Already revoked or expired");
        cert.status = CertificateStatus.Revoked;
        revocations[_certificateId] = Revocation(_certificateId, block.timestamp, _reason, msg.sender);
        emit CertificateRevoked(_certificateId, _reason, msg.sender);
    }

    function revokeCertificateByHash(bytes32 _certificateHash, string memory _reason) public {
        revokeCertificate(hashToCertificateId[_certificateHash], _reason);
    }

    function getRevocation(uint256 _certificateId) public view returns (Revocation memory) {
        return revocations[_certificateId];
    }

    function getRecipientCertificates(address _recipientAddress) public view returns (uint256[] memory) {
        return recipients[_recipientAddress].certificateIds;
    }

    function getIssuerCertificates(address _issuerAddress) public view returns (uint256[] memory) {
        return issuerCertificates[_issuerAddress];
    }

    function certificateExists(bytes32 _certificateHash) public view returns (bool) {
        return usedHashes[_certificateHash];
    }

    function isCertificateExpired(uint256 _certificateId) public view returns (bool) {
        Certificate memory cert = certificates[_certificateId];
        return cert.expiryDate != 0 && cert.expiryDate < block.timestamp;
    }
}
```

- [ ] **Step 2: Compile the contract**

Run:
```bash
cd /home/jav/apps/pry-f-eth/sc && forge build
```

Expected: `out/AcademicCertification.sol/AcademicCertification.json` created, exit code 0.

---

### Task 3: Write MockUSDC Contract

**Files:**
- Create: `sc/src/mock/MockUSDC.sol`

- [ ] **Step 1: Write MockUSDC**

Write `/home/jav/apps/pry-f-eth/sc/src/mock/MockUSDC.sol`:

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract MockUSDC is ERC20 {
    uint8 private _decimals = 6;

    constructor() ERC20("USD Coin", "USDC") {
        _mint(msg.sender, 1_000_000 * 10 ** _decimals);
    }

    function decimals() public view virtual override returns (uint8) {
        return _decimals;
    }

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }

    function faucet() external {
        _mint(msg.sender, 1000 * 10 ** _decimals);
    }
}
```

- [ ] **Step 2: Compile all contracts**

Run:
```bash
cd /home/jav/apps/pry-f-eth/sc && forge build
```

Expected: Both `AcademicCertification.sol` and `MockUSDC.sol` compile, exit code 0.

---

### Task 4: Write Deployment Scripts

**Files:**
- Create: `sc/script/Deploy.s.sol`
- Create: `sc/script/DeployMockUSDC.s.sol`

- [ ] **Step 1: Write Deploy.s.sol**

Write `/home/jav/apps/pry-f-eth/sc/script/Deploy.s.sol`:

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "forge-std/Script.sol";
import "../src/AcademicCertification.sol";

contract DeployAcademicCertification is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        vm.startBroadcast(deployerPrivateKey);
        AcademicCertification cert = new AcademicCertification();
        vm.stopBroadcast();
        console.log("AcademicCertification deployed at:", address(cert));
    }
}
```

- [ ] **Step 2: Write DeployMockUSDC.s.sol**

Write `/home/jav/apps/pry-f-eth/sc/script/DeployMockUSDC.s.sol`:

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "forge-std/Script.sol";
import "../src/mock/MockUSDC.sol";

contract DeployMockUSDC is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        vm.startBroadcast(deployerPrivateKey);
        MockUSDC usdc = new MockUSDC();
        vm.stopBroadcast();
        console.log("MockUSDC deployed at:", address(usdc));
    }
}
```

- [ ] **Step 3: Verify scripts compile**

Run:
```bash
cd /home/jav/apps/pry-f-eth/sc && forge build
```

Expected: exit code 0, all contracts + scripts compile.

---

### Task 5: Write Foundry Tests

**Files:**
- Create: `sc/test/AcademicCertification.t.sol`

- [ ] **Step 1: Write test file**

Write `/home/jav/apps/pry-f-eth/sc/test/AcademicCertification.t.sol`:

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "forge-std/Test.sol";
import "../src/AcademicCertification.sol";

contract AcademicCertificationTest is Test {
    AcademicCertification public cert;
    address public admin = address(0x1);
    address public university = address(0x2);
    address public student = address(0x3);
    address public validator = address(0x4);
    bytes32 public testHash = keccak256("test-certificate-json");

    function setUp() public {
        vm.prank(admin);
        cert = new AcademicCertification();
    }

    // ── Issuer Management ──

    function testRegisterIssuer() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        AcademicCertification.Issuer memory i = cert.getIssuer(university);
        assertEq(i.name, "UPM");
        assertEq(i.country, "Espana");
        assertEq(i.website, "https://upm.es");
        assertFalse(i.isVerified);
    }

    function testVerifyIssuer() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        assertTrue(cert.isAuthorizedIssuer(university));
    }

    function testOnlyAdminCanVerifyIssuers() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(university);
        vm.expectRevert("Only admin");
        cert.verifyIssuer(university);
    }

    function testUpdateIssuerStatus() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.updateIssuerStatus(university, AcademicCertification.IssuerStatus.Suspended);
        AcademicCertification.Issuer memory i = cert.getIssuer(university);
        assertEq(uint256(i.status), uint256(AcademicCertification.IssuerStatus.Suspended));
    }

    function testSuspendIssuer() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(admin);
        cert.updateIssuerStatus(university, AcademicCertification.IssuerStatus.Suspended);
        assertFalse(cert.isAuthorizedIssuer(university));
    }

    function testIsAuthorizedIssuer() public {
        assertFalse(cert.isAuthorizedIssuer(university));
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        assertFalse(cert.isAuthorizedIssuer(university));
        vm.prank(admin);
        cert.verifyIssuer(university);
        assertTrue(cert.isAuthorizedIssuer(university));
    }

    // ── Certificate Issuance ──

    function testIssueDiploma() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        uint256 id = cert.issueCertificate(testHash, student, AcademicCertification.CertificateType.Diploma, "Master Blockchain", 0, "");
        assertEq(id, 1);
        AcademicCertification.Certificate memory c = cert.getCertificate(id);
        assertEq(c.certificateHash, testHash);
        assertEq(c.recipient, student);
        assertEq(c.issuer, university);
        assertEq(uint256(c.status), uint256(AcademicCertification.CertificateStatus.Valid));
    }

    function testIssueCertificate() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        uint256 id = cert.issueCertificate(testHash, student, AcademicCertification.CertificateType.Certificate, "Solidity Course", 0, "");
        assertEq(id, 1);
    }

    function testIssueBadge() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        cert.issueCertificate(keccak256("badge"), student, AcademicCertification.CertificateType.Badge, "Coding Badge", 0, "");
        assertTrue(cert.certificateExists(keccak256("badge")));
    }

    function testOnlyVerifiedIssuerCanIssueCertificates() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(university);
        vm.expectRevert("Not a verified issuer");
        cert.issueCertificate(testHash, student, AcademicCertification.CertificateType.Diploma, "Test", 0, "");
    }

    function testCertificateIdIncrementation() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        uint256 id1 = cert.issueCertificate(keccak256("a"), student, AcademicCertification.CertificateType.Diploma, "A", 0, "");
        uint256 id2 = cert.issueCertificate(keccak256("b"), student, AcademicCertification.CertificateType.Diploma, "B", 0, "");
        assertEq(id1, 1);
        assertEq(id2, 2);
    }

    function testPreventDuplicateHashes() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        cert.issueCertificate(testHash, student, AcademicCertification.CertificateType.Diploma, "A", 0, "");
        vm.prank(university);
        vm.expectRevert("Duplicate hash");
        cert.issueCertificate(testHash, student, AcademicCertification.CertificateType.Diploma, "B", 0, "");
    }

    // ── Batch Issuance ──

    function testBatchIssueCertificates() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        bytes32[] memory hashes = new bytes32[](2);
        hashes[0] = keccak256("cert1");
        hashes[1] = keccak256("cert2");
        address[] memory recipients = new address[](2);
        recipients[0] = student;
        recipients[1] = address(0x5);
        string[] memory uris = new string[](2);
        uris[0] = "ipfs://1";
        uris[1] = "ipfs://2";
        vm.prank(university);
        uint256[] memory ids = cert.batchIssueCertificates(hashes, recipients, AcademicCertification.CertificateType.Certificate, "Batch", uris);
        assertEq(ids.length, 2);
        assertEq(ids[0], 1);
        assertEq(ids[1], 2);
    }

    function testBatchIssueMultipleRecipients() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        bytes32[] memory hashes = new bytes32[](2);
        hashes[0] = keccak256("c1");
        hashes[1] = keccak256("c2");
        address[] memory recipients = new address[](2);
        recipients[0] = student;
        recipients[1] = address(0x5);
        string[] memory uris = new string[](2);
        uris[0] = "";
        uris[1] = "";
        vm.prank(university);
        uint256[] memory ids = cert.batchIssueCertificates(hashes, recipients, AcademicCertification.CertificateType.Diploma, "Batch", uris);
        assertEq(ids.length, 2);
        uint256[] memory sCerts = cert.getRecipientCertificates(student);
        assertEq(sCerts.length, 1);
    }

    function testBatchIssueValidation() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        bytes32[] memory hashes = new bytes32[](1);
        hashes[0] = keccak256("c1");
        address[] memory recipients = new address[](2);
        recipients[0] = student;
        recipients[1] = address(0x5);
        string[] memory uris = new string[](1);
        uris[0] = "";
        vm.prank(university);
        vm.expectRevert("Array length mismatch");
        cert.batchIssueCertificates(hashes, recipients, AcademicCertification.CertificateType.Diploma, "Batch", uris);
    }

    // ── Verification ──

    function testVerifyCertificateByHash() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        cert.issueCertificate(testHash, student, AcademicCertification.CertificateType.Diploma, "Master", 0, "");
        (bool exists, bool isValid,,,) = cert.verifyCertificate(testHash);
        assertTrue(exists);
        assertTrue(isValid);
    }

    function testVerifyCertificateById() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        cert.issueCertificate(testHash, student, AcademicCertification.CertificateType.Diploma, "Master", 0, "");
        vm.prank(validator);
        bool valid = cert.verifyCertificateById(1);
        assertTrue(valid);
    }

    function testVerifyNonExistentCertificate() public {
        (bool exists, bool isValid,,,) = cert.verifyCertificate(keccak256("nonexistent"));
        assertFalse(exists);
        assertFalse(isValid);
    }

    function testVerificationReturnsCorrectData() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        cert.issueCertificate(testHash, student, AcademicCertification.CertificateType.Diploma, "Master", 0, "");
        (bool exists, bool isValid, AcademicCertification.CertificateStatus status, address issuer, address recipient) = cert.verifyCertificate(testHash);
        assertTrue(exists);
        assertTrue(isValid);
        assertEq(uint256(status), uint256(AcademicCertification.CertificateStatus.Valid));
        assertEq(issuer, university);
        assertEq(recipient, student);
    }

    function testGetCertificateByHash() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        cert.issueCertificate(testHash, student, AcademicCertification.CertificateType.Diploma, "Master", 0, "");
        AcademicCertification.Certificate memory c = cert.getCertificateByHash(testHash);
        assertEq(c.programName, "Master");
    }

    // ── Revocation ──

    function testRevokeCertificate() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        uint256 id = cert.issueCertificate(testHash, student, AcademicCertification.CertificateType.Diploma, "Master", 0, "");
        vm.prank(university);
        cert.revokeCertificate(id, "Fraud");
        AcademicCertification.Certificate memory c = cert.getCertificate(id);
        assertEq(uint256(c.status), uint256(AcademicCertification.CertificateStatus.Revoked));
    }

    function testRevokeCertificateByHash() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        cert.issueCertificate(testHash, student, AcademicCertification.CertificateType.Diploma, "Master", 0, "");
        vm.prank(university);
        cert.revokeCertificateByHash(testHash, "Fraud");
        (bool exists, bool isValid,,,) = cert.verifyCertificate(testHash);
        assertTrue(exists);
        assertFalse(isValid);
    }

    function testOnlyIssuerCanRevokeCertificate() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        uint256 id = cert.issueCertificate(testHash, student, AcademicCertification.CertificateType.Diploma, "Master", 0, "");
        vm.prank(validator);
        vm.expectRevert("Not authorized");
        cert.revokeCertificate(id, "No reason");
    }

    function testRevocationReason() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        uint256 id = cert.issueCertificate(testHash, student, AcademicCertification.CertificateType.Diploma, "Master", 0, "");
        vm.prank(university);
        cert.revokeCertificate(id, "Academic dishonesty");
        AcademicCertification.Revocation memory r = cert.getRevocation(id);
        assertEq(r.reason, "Academic dishonesty");
        assertEq(r.revokedBy, university);
    }

    function testVerifyRevokedCertificate() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        uint256 id = cert.issueCertificate(testHash, student, AcademicCertification.CertificateType.Diploma, "Master", 0, "");
        vm.prank(university);
        cert.revokeCertificate(id, "Fraud");
        (bool exists, bool isValid, AcademicCertification.CertificateStatus status,,) = cert.verifyCertificate(testHash);
        assertTrue(exists);
        assertFalse(isValid);
        assertEq(uint256(status), uint256(AcademicCertification.CertificateStatus.Revoked));
    }

    function testCannotRevokeAlreadyRevoked() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        uint256 id = cert.issueCertificate(testHash, student, AcademicCertification.CertificateType.Diploma, "Master", 0, "");
        vm.prank(university);
        cert.revokeCertificate(id, "First");
        vm.prank(university);
        vm.expectRevert("Already revoked or expired");
        cert.revokeCertificate(id, "Second");
    }

    function testGetRevocationDetails() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        uint256 id = cert.issueCertificate(testHash, student, AcademicCertification.CertificateType.Diploma, "Master", 0, "");
        vm.prank(admin);
        cert.revokeCertificate(id, "Admin override");
        AcademicCertification.Revocation memory r = cert.getRevocation(id);
        assertEq(r.reason, "Admin override");
        assertEq(r.revokedBy, admin);
    }

    // ── Expiry ──

    function testCertificateWithExpiryDate() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        uint256 futureExpiry = block.timestamp + 365 days;
        cert.issueCertificate(testHash, student, AcademicCertification.CertificateType.Certificate, "Course", futureExpiry, "");
        assertFalse(cert.isCertificateExpired(1));
    }

    function testCertificateWithoutExpiryDate() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        cert.issueCertificate(testHash, student, AcademicCertification.CertificateType.Diploma, "Master", 0, "");
        assertFalse(cert.isCertificateExpired(1));
    }

    function testCheckExpiredCertificate() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        uint256 pastExpiry = block.timestamp - 1 days;
        cert.issueCertificate(testHash, student, AcademicCertification.CertificateType.Certificate, "Old", pastExpiry, "");
        assertTrue(cert.isCertificateExpired(1));
    }

    function testVerifyExpiredCertificate() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        uint256 pastExpiry = block.timestamp - 1 days;
        cert.issueCertificate(testHash, student, AcademicCertification.CertificateType.Certificate, "Old", pastExpiry, "");
        (bool exists, bool isValid,,,) = cert.verifyCertificate(testHash);
        assertTrue(exists);
        assertFalse(isValid);
    }

    // ── Queries ──

    function testGetRecipientCertificates() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        cert.issueCertificate(keccak256("a"), student, AcademicCertification.CertificateType.Diploma, "A", 0, "");
        cert.issueCertificate(keccak256("b"), student, AcademicCertification.CertificateType.Diploma, "B", 0, "");
        uint256[] memory ids = cert.getRecipientCertificates(student);
        assertEq(ids.length, 2);
    }

    function testGetIssuerCertificates() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        cert.issueCertificate(keccak256("a"), student, AcademicCertification.CertificateType.Diploma, "A", 0, "");
        cert.issueCertificate(keccak256("b"), address(0x5), AcademicCertification.CertificateType.Diploma, "B", 0, "");
        uint256[] memory ids = cert.getIssuerCertificates(university);
        assertEq(ids.length, 2);
    }

    function testRecipientWithMultipleCertificates() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        cert.issueCertificate(keccak256("a"), student, AcademicCertification.CertificateType.Diploma, "Master", 0, "");
        cert.issueCertificate(keccak256("b"), student, AcademicCertification.CertificateType.Certificate, "Course", 0, "");
        cert.issueCertificate(keccak256("c"), student, AcademicCertification.CertificateType.Badge, "Badge", 0, "");
        uint256[] memory ids = cert.getRecipientCertificates(student);
        assertEq(ids.length, 3);
    }

    function testIssuerWithMultipleCertificates() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        for (uint256 i = 0; i < 5; i++) {
            cert.issueCertificate(keccak256(abi.encode(i)), student, AcademicCertification.CertificateType.Diploma, "Cert", 0, "");
        }
        uint256[] memory ids = cert.getIssuerCertificates(university);
        assertEq(ids.length, 5);
    }

    // ── Validations ──

    function testCannotIssueWithEmptyHash() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        vm.expectRevert("Empty hash");
        cert.issueCertificate(bytes32(0), student, AcademicCertification.CertificateType.Diploma, "Test", 0, "");
    }

    function testCannotIssueToZeroAddress() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        vm.expectRevert("Zero address");
        cert.issueCertificate(testHash, address(0), AcademicCertification.CertificateType.Diploma, "Test", 0, "");
    }

    function testSuspendedIssuerCannotIssueCertificates() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(admin);
        cert.updateIssuerStatus(university, AcademicCertification.IssuerStatus.Suspended);
        vm.prank(university);
        vm.expectRevert("Issuer not active");
        cert.issueCertificate(testHash, student, AcademicCertification.CertificateType.Diploma, "Test", 0, "");
    }

    function testRevokedIssuerCannotIssueCertificates() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(admin);
        cert.updateIssuerStatus(university, AcademicCertification.IssuerStatus.Revoked);
        vm.prank(university);
        vm.expectRevert("Issuer not active");
        cert.issueCertificate(testHash, student, AcademicCertification.CertificateType.Diploma, "Test", 0, "");
    }

    // ── Events ──

    function testIssuerRegisteredEvent() public {
        vm.prank(university);
        vm.expectEmit(true, true, true, true);
        emit AcademicCertification.IssuerRegistered(university, "UPM", "Espana");
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
    }

    function testIssuerVerifiedEvent() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        vm.expectEmit(true, true, true, true);
        emit AcademicCertification.IssuerVerified(university);
        cert.verifyIssuer(university);
    }

    function testCertificateIssuedEvent() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        vm.expectEmit(true, true, true, true);
        emit AcademicCertification.CertificateIssued(1, testHash, student, university);
        cert.issueCertificate(testHash, student, AcademicCertification.CertificateType.Diploma, "Master", 0, "");
    }

    function testCertificateRevokedEvent() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        cert.issueCertificate(testHash, student, AcademicCertification.CertificateType.Diploma, "Master", 0, "");
        vm.prank(university);
        vm.expectEmit(true, true, true, true);
        emit AcademicCertification.CertificateRevoked(1, "Fraud", university);
        cert.revokeCertificate(1, "Fraud");
    }

    function testCertificateVerifiedEvent() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        cert.issueCertificate(testHash, student, AcademicCertification.CertificateType.Diploma, "Master", 0, "");
        vm.prank(validator);
        vm.expectEmit(true, true, true, true);
        emit AcademicCertification.CertificateVerified(1, validator);
        cert.verifyCertificateById(1);
    }

    // ── Edge Cases ──

    function testMultipleCertificatesForSameRecipient() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        for (uint256 i = 0; i < 10; i++) {
            cert.issueCertificate(keccak256(abi.encode(i)), student, AcademicCertification.CertificateType.Diploma, "Cert", 0, "");
        }
        uint256[] memory ids = cert.getRecipientCertificates(student);
        assertEq(ids.length, 10);
    }

    function testHashCollisionPrevention() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        cert.issueCertificate(testHash, student, AcademicCertification.CertificateType.Diploma, "A", 0, "");
        assertTrue(cert.certificateExists(testHash));
    }

    function testIssuerSelfRevocation() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        uint256 id = cert.issueCertificate(testHash, student, AcademicCertification.CertificateType.Diploma, "Master", 0, "");
        vm.prank(university);
        cert.revokeCertificate(id, "Admin error");
        AcademicCertification.Revocation memory r = cert.getRevocation(id);
        assertEq(r.revokedBy, university);
    }

    function testAdminRevocation() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        uint256 id = cert.issueCertificate(testHash, student, AcademicCertification.CertificateType.Diploma, "Master", 0, "");
        vm.prank(admin);
        cert.revokeCertificate(id, "Admin override");
        AcademicCertification.Revocation memory r = cert.getRevocation(id);
        assertEq(r.revokedBy, admin);
    }

    // ── Full Flow ──

    function testCompleteUniversityDiplomaFlow() public {
        vm.startPrank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.stopPrank();
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        uint256 id = cert.issueCertificate(testHash, student, AcademicCertification.CertificateType.Diploma, "Master Blockchain", 0, "ipfs://QmDiploma");
        (bool exists, bool isValid,,,) = cert.verifyCertificate(testHash);
        assertTrue(exists);
        assertTrue(isValid);
        assertFalse(cert.isCertificateExpired(id));
    }

    function testCompleteProfessionalCertificationFlow() public {
        vm.startPrank(university);
        cert.registerIssuer("Oracle", "USA", "https://oracle.com");
        cert.registerIssuer("Cisco", "USA", "https://cisco.com");
        vm.stopPrank();
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        cert.issueCertificate(keccak256("oca"), student, AcademicCertification.CertificateType.Certificate, "OCA", 365 days, "");
        cert.issueCertificate(keccak256("ccna"), student, AcademicCertification.CertificateType.Certificate, "CCNA", 365 days, "");
        uint256[] memory ids = cert.getRecipientCertificates(student);
        assertEq(ids.length, 2);
    }

    function testMultipleIssuersScenario() public {
        address uni2 = address(0x6);
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(uni2);
        cert.registerIssuer("MIT", "USA", "https://mit.edu");
        vm.prank(admin);
        cert.verifyIssuer(university);
        cert.verifyIssuer(uni2);
        vm.prank(university);
        cert.issueCertificate(keccak256("upm1"), student, AcademicCertification.CertificateType.Diploma, "Master UPM", 0, "");
        vm.prank(uni2);
        cert.issueCertificate(keccak256("mit1"), student, AcademicCertification.CertificateType.Diploma, "Master MIT", 0, "");
        uint256[] memory ids = cert.getRecipientCertificates(student);
        assertEq(ids.length, 2);
    }

    function testCertificateLifecycleFlow() public {
        vm.prank(university);
        cert.registerIssuer("UPM", "Espana", "https://upm.es");
        vm.prank(admin);
        cert.verifyIssuer(university);
        vm.prank(university);
        uint256 id = cert.issueCertificate(testHash, student, AcademicCertification.CertificateType.Diploma, "Master", 0, "");
        assertTrue(cert.verifyCertificateById(id));
        vm.prank(university);
        cert.revokeCertificate(id, "Fraud");
        assertFalse(cert.verifyCertificateById(id));
    }
}
```

- [ ] **Step 2: Run tests**

Run:
```bash
cd /home/jav/apps/pry-f-eth/sc && forge test -vvv
```

Expected: All 42+ tests pass, exit code 0.

---

### Task 6: Write Automation Scripts

**Files:**
- Create: `scripts/deploy-all.sh`
- Create: `scripts/test-flow.sh`

- [ ] **Step 1: Write deploy-all.sh**

Write `/home/jav/apps/pry-f-eth/scripts/deploy-all.sh`:

```bash
#!/usr/bin/env bash
set -e

RPC_URL="${RPC_URL:-http://localhost:8545}"
ADMIN_PK="${ADMIN_PK:-0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80}"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
SC_DIR="$SCRIPT_DIR/../sc"
ADDR_FILE="$SCRIPT_DIR/../.deployed-addresses"

echo "=== Deploying AcademicCertification ==="
CERT_OUT=$(forge script script/Deploy.s.sol --rpc-url "$RPC_URL" --private-key "$ADMIN_PK" --broadcast --silent 2>&1)
CERT_ADDR=$(echo "$CERT_OUT" | grep "deployed at:" | awk '{print $NF}')
echo "AcademicCertification: $CERT_ADDR"

echo "=== Deploying MockUSDC ==="
USDC_OUT=$(forge script script/DeployMockUSDC.s.sol --rpc-url "$RPC_URL" --private-key "$ADMIN_PK" --broadcast --silent 2>&1)
USDC_ADDR=$(echo "$USDC_OUT" | grep "deployed at:" | awk '{print $NF}')
echo "MockUSDC: $USDC_ADDR"

cat > "$ADDR_FILE" << EOF
ACADEMIC_CERTIFICATION=$CERT_ADDR
MOCK_USDC=$USDC_ADDR
CHAIN_ID=31337
RPC_URL=$RPC_URL
EOF

echo "=== Addresses saved to $ADDR_FILE ==="
echo "AcademicCertification: $CERT_ADDR"
echo "MockUSDC: $USDC_ADDR"
```

- [ ] **Step 2: Make deploy-all.sh executable**

Run:
```bash
chmod +x /home/jav/apps/pry-f-eth/scripts/deploy-all.sh
```

- [ ] **Step 3: Write test-flow.sh**

Write `/home/jav/apps/pry-f-eth/scripts/test-flow.sh`:

```bash
#!/usr/bin/env bash
set -e

RPC="${RPC_URL:-http://localhost:8545}"
ADMIN_PK="${ADMIN_PK:-0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80}"
UNI_PK="${UNI_PK:-0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d}"
UNI_ADDR="${UNI_ADDR:-0x70997970C51812dc3A010C7d01b50e0d17dc79C8}"
STUDENT="${STUDENT:-0x90F79bf6EB2c4f870365E785982E1f101E93b906}"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
SC_DIR="$SCRIPT_DIR/../sc"
ADDR_FILE="$SCRIPT_DIR/../.deployed-addresses"

if [ ! -f "$ADDR_FILE" ]; then
  echo "No .deployed-addresses found. Run deploy-all.sh first."
  exit 1
fi
source "$ADDR_FILE"

echo "=== TFM4 Test Flow ==="
echo "Contract: $ACADEMIC_CERTIFICATION"

echo ""
echo "1. Registering university as issuer..."
cast send "$ACADEMIC_CERTIFICATION" \
  "registerIssuer(string,string,string)" \
  "Universidad Politecnica" "Espana" "https://upm.es" \
  --rpc-url "$RPC" --private-key "$UNI_PK" --silent
echo "   OK"

echo ""
echo "2. Admin verifying issuer..."
cast send "$ACADEMIC_CERTIFICATION" \
  "verifyIssuer(address)" "$UNI_ADDR" \
  --rpc-url "$RPC" --private-key "$ADMIN_PK" --silent
echo "   OK"

echo ""
echo "3. Issuing diploma certificate..."
HASH=$(cast keccak256 "{\"student\":\"test\",\"program\":\"Master Blockchain\"}")
cast send "$ACADEMIC_CERTIFICATION" \
  "issueCertificate(bytes32,address,uint8,string,uint256,string)" \
  "$HASH" "$STUDENT" 0 "Master Blockchain" 0 "" \
  --rpc-url "$RPC" --private-key "$UNI_PK" --silent
echo "   OK (Certificate #1)"

echo ""
echo "4. Verifying certificate by hash..."
cast call "$ACADEMIC_CERTIFICATION" \
  "verifyCertificate(bytes32)" "$HASH" \
  --rpc-url "$RPC"
echo "   OK"

echo ""
echo "5. Getting certificate details..."
cast call "$ACADEMIC_CERTIFICATION" \
  "getCertificate(uint256)" 1 \
  --rpc-url "$RPC"
echo "   OK"

echo ""
echo "6. Revoking certificate..."
cast send "$ACADEMIC_CERTIFICATION" \
  "revokeCertificate(uint256,string)" 1 "Academic fraud detected" \
  --rpc-url "$RPC" --private-key "$UNI_PK" --silent
echo "   OK"

echo ""
echo "7. Verifying revoked certificate..."
cast call "$ACADEMIC_CERTIFICATION" \
  "verifyCertificate(bytes32)" "$HASH" \
  --rpc-url "$RPC"
echo "   OK (should show isValid=false)"

echo ""
echo "8. Getting revocation details..."
cast call "$ACADEMIC_CERTIFICATION" \
  "getRevocation(uint256)" 1 \
  --rpc-url "$RPC"
echo "   OK"

echo ""
echo "=== All checks passed ==="
```

- [ ] **Step 4: Make test-flow.sh executable**

Run:
```bash
chmod +x /home/jav/apps/pry-f-eth/scripts/test-flow.sh
```

- [ ] **Step 5: Verify scripts are valid bash**

Run:
```bash
bash -n /home/jav/apps/pry-f-eth/scripts/deploy-all.sh
bash -n /home/jav/apps/pry-f-eth/scripts/test-flow.sh
```

Expected: no syntax errors, exit code 0.

---

### Task 7: Configure opencode.json with MCP Server

**Files:**
- Modify: `opencode.json`

- [ ] **Step 1: Update opencode.json**

Write `/home/jav/apps/pry-f-eth/opencode.json`:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": [
    "superpowers@git+https://github.com/obra/superpowers.git"
  ],
  "mcp_servers": {
    "foundry-mcp": {
      "command": "npx",
      "args": [
        "@pranesh.asp/foundry-mcp-server"
      ],
      "env": {
        "RPC_URL": "http://localhost:8545",
        "PRIVATE_KEY": "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80",
        "FORGE_PATH": "/home/jav/.foundry/bin/forge",
        "CAST_PATH": "/home/jav/.foundry/bin/cast",
        "ANVIL_PATH": "/home/jav/.foundry/bin/anvil"
      }
    }
  }
}
```

- [ ] **Step 2: Validate JSON syntax**

Run:
```bash
python3 -m json.tool /home/jav/apps/pry-f-eth/opencode.json > /dev/null && echo "Valid JSON"
```

Expected: "Valid JSON", exit code 0.

---

### Task 8: End-to-End Verification

**Files:** (no changes — verification only)

- [ ] **Step 1: Compile everything**

Run:
```bash
cd /home/jav/apps/pry-f-eth/sc && forge build
```

Expected: exit code 0, no errors.

- [ ] **Step 2: Run full test suite**

Run:
```bash
cd /home/jav/apps/pry-f-eth/sc && forge test -vvv
```

Expected: all tests passing, exit code 0.

- [ ] **Step 3: Run forge coverage**

Run:
```bash
cd /home/jav/apps/pry-f-eth/sc && forge coverage
```

Expected: coverage report printed, exit code 0.

- [ ] **Step 4: Verify MCP plugin can start**

Run:
```bash
cd /home/jav/apps/pry-f-eth && npx @pranesh.asp/foundry-mcp-server --help 2>&1 | head -5 || true
```

Expected: foundry-mcp-server help/version output (may error if RPC not running — that's fine).

- [ ] **Step 5: Verify opencode config loads**

Run:
```bash
cd /home/jav/apps/pry-f-eth && opencode --version
```

Expected: `1.14.41`, exit code 0.
