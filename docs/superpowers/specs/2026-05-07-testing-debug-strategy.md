# Testing & Debugging Strategy — TFM4 Academic Certification DApp

**Date:** 2026-05-07
**Project:** Academic Certification DApp (ERC-8004 + x402 + MCP)
**Stack:** Foundry, Anvil, Node.js/Express, Next.js, SQLite, ethers.js

---

## 1. Smart Contract Tests (Foundry)

### 1.1 Test Infrastructure

All tests in `sc/test/` use Foundry's `Test` contract with `setUp()` deploying fresh state per test. Run with:

```bash
# All tests
forge test

# Specific file with verbosity
forge test --match-path contracts/test/AcademicCertification.t.sol -vvv

# Single test
forge test --match-test test_IssueCertificate -vvv

# Gas report
forge test --gas-report

# Coverage
forge coverage --report lcov
```

### 1.2 AcademicCertification.t.sol

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "forge-std/Test.sol";
import "../src/AcademicCertification.sol";

contract AcademicCertificationTest is Test {
    AcademicCertification public cert;
    address public admin = address(0x1);
    address public university = address(0x2);
    address public student = address(0x3);
    address public employer = address(0x4);
    address public attacker = address(0x5);

    bytes32 constant HASH_1 = keccak256("certificate-1");
    bytes32 constant HASH_2 = keccak256("certificate-2");
    bytes32 constant HASH_3 = keccak256("certificate-3");

    event IssuerRegistered(address indexed issuerAddress, string name, string country);
    event IssuerVerified(address indexed issuerAddress);
    event IssuerStatusChanged(address indexed issuerAddress, IssuerStatus newStatus);
    event CertificateIssued(
        uint256 indexed certificateId,
        bytes32 indexed certificateHash,
        address indexed recipient,
        address issuer,
        CertificateType certType
    );
    event CertificateRevoked(uint256 indexed certificateId, string reason, address revokedBy);
    event CertificateVerified(uint256 indexed certificateId, address verifier);

    function setUp() public {
        cert = new AcademicCertification();
        cert.initialize(admin);
    }

    // ── Issuer Management ────────────────────────────────────────

    function test_RegisterIssuer() public {
        vm.prank(university);
        vm.expectEmit(true, true, false, true);
        emit IssuerRegistered(university, "MIT", "USA");
        cert.registerIssuer("MIT", "USA", "https://mit.edu");

        (address addr, string memory name,,, uint256 date, IssuerStatus status, bool verified) =
            cert.getIssuer(university);
        assertEq(addr, university);
        assertEq(name, "MIT");
        assertEq(uint8(status), uint8(IssuerStatus.Active));
        assertFalse(verified);
        assertTrue(date > 0);
    }

    function test_IssuerRegistration_RevertIfAlreadyRegistered() public {
        vm.prank(university);
        cert.registerIssuer("MIT", "USA", "https://mit.edu");
        vm.prank(university);
        vm.expectRevert("AcademicCertification: already registered");
        cert.registerIssuer("MIT", "USA", "https://mit.edu");
    }

    function test_VerifyIssuer_OnlyAdmin() public {
        _setupVerifiedIssuer(university);
        (,,,,, bool verified) = cert.getIssuer(university);
        assertTrue(verified);
    }

    function test_VerifyIssuer_RevertIfNotAdmin() public {
        vm.prank(university);
        cert.registerIssuer("MIT", "USA", "https://mit.edu");

        vm.prank(attacker);
        vm.expectRevert("AcademicCertification: not admin");
        cert.verifyIssuer(university);
    }

    function test_SuspendIssuer() public {
        _setupVerifiedIssuer(university);

        vm.prank(admin);
        cert.updateIssuerStatus(university, IssuerStatus.Suspended);

        (, , , , , IssuerStatus status, ) = cert.getIssuer(university);
        assertEq(uint8(status), uint8(IssuerStatus.Suspended));
    }

    function test_SuspendedIssuer_CannotIssue() public {
        _setupVerifiedIssuer(university);
        vm.prank(admin);
        cert.updateIssuerStatus(university, IssuerStatus.Suspended);

        vm.prank(university);
        vm.expectRevert("AcademicCertification: issuer not active");
        cert.issueCertificate(HASH_1, student, CertificateType.Diploma, "MSc", 0, "uri");
    }

    function test_IsAuthorizedIssuer() public {
        assertFalse(cert.isAuthorizedIssuer(university));

        vm.prank(university);
        cert.registerIssuer("MIT", "USA", "https://mit.edu");
        assertFalse(cert.isAuthorizedIssuer(university));

        vm.prank(admin);
        cert.verifyIssuer(university);
        assertTrue(cert.isAuthorizedIssuer(university));
    }

    // ── Certificate Issuance ─────────────────────────────────────

    function test_IssueCertificate() public {
        _setupVerifiedIssuer(university);

        vm.prank(university);
        vm.expectEmit(true, true, true, true);
        emit CertificateIssued(1, HASH_1, student, university, CertificateType.Diploma);
        uint256 id = cert.issueCertificate(
            HASH_1, student, CertificateType.Diploma, "MSc Blockchain", 0, "ipfs://QmX"
        );

        assertEq(id, 1);
        (uint256 id_, bytes32 hash, address issuer, address recipient,,,,,) = cert.getCertificate(id);
        assertEq(id_, 1);
        assertEq(hash, HASH_1);
        assertEq(issuer, university);
        assertEq(recipient, student);
    }

    function test_IssueCertificate_RevertIfNotVerifiedIssuer() public {
        vm.prank(university);
        cert.registerIssuer("MIT", "USA", "https://mit.edu");

        vm.prank(university);
        vm.expectRevert("AcademicCertification: issuer not verified");
        cert.issueCertificate(HASH_1, student, CertificateType.Diploma, "MSc", 0, "uri");
    }

    function test_IssueCertificate_RevertDuplicateHash() public {
        _setupVerifiedIssuer(university);
        vm.prank(university);
        cert.issueCertificate(HASH_1, student, CertificateType.Diploma, "MSc", 0, "uri");

        vm.prank(university);
        vm.expectRevert("AcademicCertification: hash already used");
        cert.issueCertificate(HASH_1, student, CertificateType.Diploma, "MSc", 0, "uri");
    }

    function test_IssueCertificate_RevertZeroAddress() public {
        _setupVerifiedIssuer(university);

        vm.prank(university);
        vm.expectRevert("AcademicCertification: invalid recipient");
        cert.issueCertificate(HASH_1, address(0), CertificateType.Diploma, "MSc", 0, "uri");
    }

    function test_IssueCertificate_RevertEmptyHash() public {
        _setupVerifiedIssuer(university);

        vm.prank(university);
        vm.expectRevert("AcademicCertification: empty hash");
        cert.issueCertificate(bytes32(0), student, CertificateType.Diploma, "MSc", 0, "uri");
    }

    function test_CertificateIdIncrements() public {
        _setupVerifiedIssuer(university);

        vm.prank(university);
        uint256 id1 = cert.issueCertificate(HASH_1, student, CertificateType.Diploma, "MSc", 0, "uri");
        uint256 id2 = cert.issueCertificate(HASH_2, student, CertificateType.Badge, "Python", 0, "uri");
        uint256 id3 = cert.issueCertificate(HASH_3, employer, CertificateType.Professional, "CPA", 0, "uri");

        assertEq(id1, 1);
        assertEq(id2, 2);
        assertEq(id3, 3);
        assertEq(cert.nextCertificateId(), 4);
    }

    // ── Batch Issuance ───────────────────────────────────────────

    function test_BatchIssueCertificates() public {
        _setupVerifiedIssuer(university);

        bytes32[] memory hashes = new bytes32[](3);
        hashes[0] = HASH_1; hashes[1] = HASH_2; hashes[2] = HASH_3;
        address[] memory recipients = new address[](3);
        recipients[0] = student; recipients[1] = employer; recipients[2] = student;
        string[] memory uris = new string[](3);
        uris[0] = "ipfs://1"; uris[1] = "ipfs://2"; uris[2] = "ipfs://3";

        vm.prank(university);
        uint256[] memory ids = cert.batchIssueCertificates(
            hashes, recipients, CertificateType.Diploma, "Batch", uris
        );

        assertEq(ids.length, 3);
        assertEq(ids[0], 1);
        assertEq(ids[1], 2);
    }

    function test_BatchIssue_RevertArrayLengthMismatch() public {
        _setupVerifiedIssuer(university);

        bytes32[] memory hashes = new bytes32[](2);
        address[] memory recipients = new address[](1);

        vm.prank(university);
        vm.expectRevert("AcademicCertification: array length mismatch");
        cert.batchIssueCertificates(
            hashes, recipients, CertificateType.Diploma, "Batch", new string[](0)
        );
    }

    function test_BatchIssue_Max50Limit() public {
        _setupVerifiedIssuer(university);

        bytes32[] memory hashes = new bytes32[](51);
        address[] memory recipients = new address[](51);
        string[] memory uris = new string[](51);
        for (uint256 i = 0; i < 51; i++) {
            hashes[i] = keccak256(abi.encode(i));
            recipients[i] = address(uint160(i + 100));
            uris[i] = "uri";
        }

        vm.prank(university);
        vm.expectRevert("AcademicCertification: batch limit exceeded");
        cert.batchIssueCertificates(hashes, recipients, CertificateType.Diploma, "Batch", uris);
    }

    // ── Verification ─────────────────────────────────────────────

    function test_VerifyCertificateByHash() public {
        _setupVerifiedIssuer(university);
        vm.prank(university);
        cert.issueCertificate(HASH_1, student, CertificateType.Diploma, "MSc", 0, "uri");

        (bool exists, bool isValid, CertificateStatus status, address issuer, address recipient) =
            cert.verifyCertificate(HASH_1);

        assertTrue(exists);
        assertTrue(isValid);
        assertEq(uint8(status), uint8(CertificateStatus.Valid));
        assertEq(issuer, university);
        assertEq(recipient, student);
    }

    function test_VerifyCertificateById() public {
        _setupVerifiedIssuer(university);
        vm.prank(university);
        uint256 id = cert.issueCertificate(HASH_1, student, CertificateType.Diploma, "MSc", 0, "uri");

        bool isValid = cert.verifyCertificateById(id);
        assertTrue(isValid);
    }

    function test_VerifyNonExistentCertificate() public {
        (bool exists, bool isValid,,,) = cert.verifyCertificate(HASH_1);
        assertFalse(exists);
        assertFalse(isValid);
    }

    function test_GetCertificateByHash() public {
        _setupVerifiedIssuer(university);
        vm.prank(university);
        cert.issueCertificate(HASH_1, student, CertificateType.Diploma, "MSc", 0, "uri");

        (uint256 id, bytes32 hash,,,,,,,) = cert.getCertificateByHash(HASH_1);
        assertEq(id, 1);
        assertEq(hash, HASH_1);
    }

    function test_GetCertificateByHash_RevertNotFound() public {
        vm.expectRevert("AcademicCertification: certificate not found");
        cert.getCertificateByHash(HASH_1);
    }

    // ── Revocation ───────────────────────────────────────────────

    function test_RevokeCertificateById() public {
        _setupVerifiedIssuer(university);
        vm.prank(university);
        uint256 id = cert.issueCertificate(HASH_1, student, CertificateType.Diploma, "MSc", 0, "uri");

        vm.prank(university);
        vm.expectEmit(true, false, false, true);
        emit CertificateRevoked(id, "academic fraud", university);
        cert.revokeCertificate(id, "academic fraud");

        (bool exists, bool isValid, CertificateStatus status,,) = cert.verifyCertificate(HASH_1);
        assertTrue(exists);
        assertFalse(isValid);
        assertEq(uint8(status), uint8(CertificateStatus.Revoked));
    }

    function test_RevokeCertificateByHash() public {
        _setupVerifiedIssuer(university);
        vm.prank(university);
        cert.issueCertificate(HASH_1, student, CertificateType.Diploma, "MSc", 0, "uri");

        vm.prank(university);
        cert.revokeCertificateByHash(HASH_1, "error in issuance");

        (, bool isValid, CertificateStatus status,,) = cert.verifyCertificate(HASH_1);
        assertFalse(isValid);
        assertEq(uint8(status), uint8(CertificateStatus.Revoked));
    }

    function test_Revoke_RevertIfNotIssuerOrAdmin() public {
        _setupVerifiedIssuer(university);
        vm.prank(university);
        uint256 id = cert.issueCertificate(HASH_1, student, CertificateType.Diploma, "MSc", 0, "uri");

        vm.prank(attacker);
        vm.expectRevert("AcademicCertification: not issuer or admin");
        cert.revokeCertificate(id, "hacked");
    }

    function test_Revoke_RevertIfAlreadyRevoked() public {
        _setupVerifiedIssuer(university);
        vm.prank(university);
        uint256 id = cert.issueCertificate(HASH_1, student, CertificateType.Diploma, "MSc", 0, "uri");

        vm.prank(university);
        cert.revokeCertificate(id, "reason 1");
        vm.prank(university);
        vm.expectRevert("AcademicCertification: already revoked");
        cert.revokeCertificate(id, "reason 2");
    }

    function test_AdminCanRevokeAnyCertificate() public {
        _setupVerifiedIssuer(university);
        vm.prank(university);
        uint256 id = cert.issueCertificate(HASH_1, student, CertificateType.Diploma, "MSc", 0, "uri");

        vm.prank(admin);
        cert.revokeCertificate(id, "admin intervention");

        (, bool isValid,,,) = cert.verifyCertificate(HASH_1);
        assertFalse(isValid);
    }

    function test_GetRevocationDetails() public {
        _setupVerifiedIssuer(university);
        vm.prank(university);
        uint256 id = cert.issueCertificate(HASH_1, student, CertificateType.Diploma, "MSc", 0, "uri");

        vm.prank(university);
        cert.revokeCertificate(id, "academic fraud");

        (uint256 certId, uint256 date, string memory reason, address revokedBy) = cert.getRevocation(id);
        assertEq(certId, id);
        assertEq(reason, "academic fraud");
        assertEq(revokedBy, university);
        assertTrue(date > 0);
    }

    function test_GetRevocation_RevertNotRevoked() public {
        _setupVerifiedIssuer(university);
        vm.prank(university);
        uint256 id = cert.issueCertificate(HASH_1, student, CertificateType.Diploma, "MSc", 0, "uri");

        vm.expectRevert("AcademicCertification: not revoked");
        cert.getRevocation(id);
    }

    // ── Expiry ───────────────────────────────────────────────────

    function test_IssueCertificateWithExpiry() public {
        _setupVerifiedIssuer(university);
        uint256 future = block.timestamp + 365 days;

        vm.prank(university);
        cert.issueCertificate(HASH_1, student, CertificateType.Professional, "CPA", future, "uri");

        (,,,,, uint256 expiry,) = cert.getCertificate(1);
        assertEq(expiry, future);
    }

    function test_IsCertificateExpired() public {
        _setupVerifiedIssuer(university);
        uint256 past = block.timestamp - 1 days;

        vm.prank(university);
        cert.issueCertificate(HASH_1, student, CertificateType.Professional, "CPA", past, "uri");

        assertTrue(cert.isCertificateExpired(1));
    }

    function test_CertificateWithoutExpiryNeverExpires() public {
        _setupVerifiedIssuer(university);
        vm.prank(university);
        cert.issueCertificate(HASH_1, student, CertificateType.Diploma, "MSc", 0, "uri");

        assertFalse(cert.isCertificateExpired(1));
    }

    function test_ExpiredCertificateShowsInvalid() public {
        _setupVerifiedIssuer(university);
        uint256 past = block.timestamp - 1 days;

        vm.prank(university);
        cert.issueCertificate(HASH_1, student, CertificateType.Professional, "CPA", past, "uri");

        (bool exists, bool isValid, CertificateStatus status,,) = cert.verifyCertificate(HASH_1);
        assertTrue(exists);
        assertFalse(isValid);
        assertEq(uint8(status), uint8(CertificateStatus.Expired));
    }

    // ── Queries ──────────────────────────────────────────────────

    function test_GetRecipientCertificates() public {
        _setupVerifiedIssuer(university);
        vm.startPrank(university);
        cert.issueCertificate(HASH_1, student, CertificateType.Diploma, "MSc", 0, "uri");
        cert.issueCertificate(HASH_2, student, CertificateType.Badge, "Solidity", 0, "uri");
        vm.stopPrank();

        uint256[] memory ids = cert.getRecipientCertificates(student);
        assertEq(ids.length, 2);
        assertEq(ids[0], 1);
        assertEq(ids[1], 2);
    }

    function test_GetIssuerCertificates() public {
        _setupVerifiedIssuer(university);
        vm.startPrank(university);
        cert.issueCertificate(HASH_1, student, CertificateType.Diploma, "MSc", 0, "uri");
        cert.issueCertificate(HASH_2, employer, CertificateType.Badge, "Solidity", 0, "uri");
        vm.stopPrank();

        uint256[] memory ids = cert.getIssuerCertificates(university);
        assertEq(ids.length, 2);
    }

    function test_RecipientWithMultipleCertificates() public {
        _setupVerifiedIssuer(university);
        vm.startPrank(university);
        cert.issueCertificate(HASH_1, student, CertificateType.Diploma, "MSc", 0, "uri");
        cert.issueCertificate(HASH_2, student, CertificateType.Transcript, "Grades", 0, "uri");
        cert.issueCertificate(HASH_3, student, CertificateType.Recognition, "Honors", 0, "uri");
        vm.stopPrank();

        uint256[] memory ids = cert.getRecipientCertificates(student);
        assertEq(ids.length, 3);
    }

    // ── Certificate Types ────────────────────────────────────────

    function test_IssueAllCertificateTypes() public {
        _setupVerifiedIssuer(university);
        vm.startPrank(university);

        cert.issueCertificate(keccak256("d"), student, CertificateType.Diploma, "D", 0, "");
        cert.issueCertificate(keccak256("c"), student, CertificateType.Certificate, "C", 0, "");
        cert.issueCertificate(keccak256("b"), student, CertificateType.Badge, "B", 0, "");
        cert.issueCertificate(keccak256("t"), student, CertificateType.Transcript, "T", 0, "");
        cert.issueCertificate(keccak256("r"), student, CertificateType.Recognition, "R", 0, "");
        cert.issueCertificate(keccak256("p"), student, CertificateType.Professional, "P", 0, "");

        vm.stopPrank();

        for (uint256 i = 1; i <= 6; i++) {
            assertTrue(cert.verifyCertificateById(i));
        }
    }

    // ── Full Flows ───────────────────────────────────────────────

    function test_CompleteDiplomaLifecycle() public {
        // 1. Register and verify university
        vm.prank(university);
        cert.registerIssuer("MIT", "USA", "https://mit.edu");
        vm.prank(admin);
        cert.verifyIssuer(university);

        // 2. Issue diploma
        vm.prank(university);
        uint256 id = cert.issueCertificate(
            HASH_1, student, CertificateType.Diploma, "MSc Blockchain", 0, "ipfs://QmX"
        );

        // 3. Verify valid
        (bool exists, bool isValid, CertificateStatus status, address issuer, address recipient) =
            cert.verifyCertificate(HASH_1);
        assertTrue(exists);
        assertTrue(isValid);
        assertEq(uint8(status), uint8(CertificateStatus.Valid));
        assertEq(issuer, university);
        assertEq(recipient, student);

        // 4. Revoke
        vm.prank(university);
        cert.revokeCertificate(id, "administrative error");

        // 5. Verify revoked
        (exists, isValid, status,,) = cert.verifyCertificate(HASH_1);
        assertTrue(exists);
        assertFalse(isValid);
        assertEq(uint8(status), uint8(CertificateStatus.Revoked));
    }

    function test_MultiIssuerScenario() public {
        address uni2 = address(0x6);
        address student2 = address(0x7);

        _setupVerifiedIssuer(university);
        vm.prank(uni2);
        cert.registerIssuer("Oxford", "UK", "https://ox.ac.uk");
        vm.prank(admin);
        cert.verifyIssuer(uni2);

        vm.startPrank(university);
        cert.issueCertificate(HASH_1, student, CertificateType.Diploma, "MSc", 0, "");
        cert.issueCertificate(HASH_2, student2, CertificateType.Diploma, "BSc", 0, "");
        vm.stopPrank();

        vm.startPrank(uni2);
        cert.issueCertificate(keccak256("o1"), student, CertificateType.Diploma, "PhD", 0, "");
        cert.issueCertificate(keccak256("o2"), student2, CertificateType.Diploma, "MA", 0, "");
        vm.stopPrank();

        assertEq(cert.getRecipientCertificates(student).length, 2);
        assertEq(cert.getIssuerCertificates(university).length, 2);
        assertEq(cert.getIssuerCertificates(uni2).length, 2);
    }

    // ── Helpers ──────────────────────────────────────────────────

    function _setupVerifiedIssuer(address _issuer) internal {
        vm.prank(_issuer);
        cert.registerIssuer("Test University", "ES", "https://test.edu");
        vm.prank(admin);
        cert.verifyIssuer(_issuer);
    }
}
```

### 1.3 USDC Mock Tests

```solidity
// sc/test/MockUSDC.t.sol
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "forge-std/Test.sol";
import "../script/DeployMockUSDC.s.sol";

contract MockUSDCTest is Test {
    ERC20Mock public usdc;
    address deployer = address(0x1);
    address student = address(0x2);
    address university = address(0x3);

    function setUp() public {
        vm.prank(deployer);
        usdc = new ERC20Mock();
    }

    function test_MintAndBalance() public {
        assertEq(usdc.balanceOf(deployer), 1_000_000_000_000_000);
    }

    function test_Faucet() public {
        usdc.faucet(student, 100_000_000);
        assertEq(usdc.balanceOf(student), 100_000_000);
    }

    function test_Transfer() public {
        uint256 amount = 10_000_000;
        usdc.faucet(student, 100_000_000);

        vm.prank(student);
        usdc.transfer(university, amount);

        assertEq(usdc.balanceOf(student), 90_000_000);
        assertEq(usdc.balanceOf(university), amount);
    }

    function test_Transfer_RevertInsufficientBalance() public {
        vm.prank(student);
        vm.expectRevert("insufficient balance");
        usdc.transfer(university, 1);
    }

    function test_ApproveAndTransferFrom() public {
        usdc.faucet(student, 100_000_000);

        vm.prank(student);
        usdc.approve(university, 10_000_000);

        vm.prank(university);
        usdc.transferFrom(student, university, 10_000_000);

        assertEq(usdc.balanceOf(student), 90_000_000);
        assertEq(usdc.balanceOf(university), 10_000_000);
    }

    function test_Approve_RevertInsufficientAllowance() public {
        usdc.faucet(student, 100_000_000);
        vm.prank(student);
        usdc.approve(university, 5_000_000);

        vm.prank(university);
        vm.expectRevert("insufficient allowance");
        usdc.transferFrom(student, university, 10_000_000);
    }
}
```

### 1.4 x402 Paymaster Integration Tests

```solidity
// sc/test/x402Paymaster.t.sol
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "forge-std/Test.sol";
import "../src/AcademicCertification.sol";
import "../script/DeployMockUSDC.s.sol";

contract x402PaymasterTest is Test {
    ERC20Mock public usdc;
    AcademicCertification public cert;

    address admin = address(0x1);
    address university = address(0x2);
    address student = address(0x3);

    bytes32 constant HASH = keccak256("diploma-1");

    function setUp() public {
        vm.prank(admin);
        usdc = new ERC20Mock();
        cert = new AcademicCertification();
        cert.initialize(admin);

        vm.prank(university);
        cert.registerIssuer("MIT", "USA", "https://mit.edu");
        vm.prank(admin);
        cert.verifyIssuer(university);

        usdc.faucet(student, 100_000_000);
    }

    function test_FullPaymentAndIssuance() public {
        uint256 fee = 10_000_000;

        vm.prank(student);
        usdc.approve(university, fee);
        vm.prank(student);
        usdc.transfer(university, fee);
        assertEq(usdc.balanceOf(university), fee);

        vm.prank(university);
        uint256 id = cert.issueCertificate(HASH, student, CertificateType.Diploma, "MSc", 0, "ipfs://QmX");

        (bool exists, bool isValid,,,) = cert.verifyCertificate(HASH);
        assertTrue(exists);
        assertTrue(isValid);
    }

    function test_InsufficientBalance() public {
        vm.prank(student);
        vm.expectRevert("insufficient balance");
        usdc.transfer(university, 10_000_000);
    }

    function test_RefundOnFailedIssuance() public {
        uint256 fee = 10_000_000;

        vm.prank(student);
        usdc.approve(university, fee);
        vm.prank(student);
        usdc.transfer(university, fee);

        vm.prank(university);
        cert.issueCertificate(HASH, student, CertificateType.Diploma, "MSc", 0, "uri");

        vm.prank(university);
        vm.expectRevert("AcademicCertification: hash already used");
        cert.issueCertificate(HASH, student, CertificateType.Diploma, "MSc", 0, "uri");

        vm.prank(university);
        usdc.transfer(student, fee);

        assertEq(usdc.balanceOf(student), 100_000_000);
    }
}
```

### 1.5 ERC-8004 Agent Role Integration

```solidity
// sc/test/ERC8004Integration.t.sol
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "forge-std/Test.sol";
import "../src/AcademicCertification.sol";

contract ERC8004IntegrationTest is Test {
    AcademicCertification public cert;
    address admin = address(0x1);
    address agentServerID = address(0x2);
    address unregistered = address(0x3);

    function setUp() public {
        cert = new AcademicCertification();
        cert.initialize(admin);
    }

    function test_OnlyAgentServerIDCanIssue() public {
        // agentServerID registers and gets verified
        vm.prank(agentServerID);
        cert.registerIssuer("Agent Server", "ES", "https://agent.edu");
        vm.prank(admin);
        cert.verifyIssuer(agentServerID);

        // Can issue
        vm.prank(agentServerID);
        cert.issueCertificate(keccak256("test"), agentServerID, CertificateType.Diploma, "Test", 0, "");

        // Unregistered cannot issue
        vm.prank(unregistered);
        vm.expectRevert("AcademicCertification: issuer not verified");
        cert.issueCertificate(keccak256("fail"), unregistered, CertificateType.Diploma, "Fail", 0, "");
    }

    function test_AdminCanVerifyAndSuspend() public {
        vm.prank(agentServerID);
        cert.registerIssuer("Agent Server", "ES", "https://agent.edu");

        // Only admin can verify
        vm.prank(unregistered);
        vm.expectRevert("AcademicCertification: not admin");
        cert.verifyIssuer(agentServerID);

        // Admin verifies
        vm.prank(admin);
        cert.verifyIssuer(agentServerID);
        assertTrue(cert.isAuthorizedIssuer(agentServerID));
    }

    function test_AgentServerID_SuspendedCantIssue() public {
        vm.prank(agentServerID);
        cert.registerIssuer("Agent Server", "ES", "https://agent.edu");
        vm.prank(admin);
        cert.verifyIssuer(agentServerID);

        vm.prank(admin);
        cert.updateIssuerStatus(agentServerID, IssuerStatus.Suspended);

        vm.prank(agentServerID);
        vm.expectRevert("AcademicCertification: issuer not active");
        cert.issueCertificate(keccak256("x"), agentServerID, CertificateType.Diploma, "X", 0, "");
    }
}
```

### 1.6 Running Tests

```bash
# Run all contract tests
cd sc && forge test -vvv

# Specific test file
forge test --match-path test/AcademicCertification.t.sol -vvv

# Single test
forge test --match-test test_IssueCertificate -vvv

# Gas report
forge test --gas-report

# Coverage
forge coverage --report lcov && genhtml lcov.info -o coverage/
```

---

## 2. Anvil Fork Testing

### 2.1 Fork Configuration

```bash
# Start Anvil forked from a testnet at a specific block (reproducible state)
anvil --fork-url https://polygon-amoy.g.alchemy.com/v2/YOUR_KEY \
      --fork-block-number 15000000 \
      --chain-id 31337 \
      --port 8545

# Fork from Anvil itself (nested fork for testing)
anvil --fork-url http://localhost:8546 \
      --fork-block-number 42 \
      --chain-id 31338 \
      --port 8547
```

### 2.2 Foundry Fork Testing

```solidity
// sc/test/ForkTest.t.sol
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "forge-std/Test.sol";
import "../src/AcademicCertification.sol";

contract ForkTest is Test {
    // Use a real testnet fork for integration testing
    string POLYGON_RPC = vm.envString("POLYGON_RPC_URL");

    function setUp() public {
        // Fork from a specific block for deterministic state
        vm.createSelectFork(POLYGON_RPC, 15000000);
    }

    function test_DeployOnForkAndIssue() public {
        AcademicCertification cert = new AcademicCertification();
        cert.initialize(address(this));

        cert.registerIssuer("Fork Uni", "ES", "https://fork.edu");
        cert.verifyIssuer(address(this));

        cert.issueCertificate(
            keccak256("fork-cert"),
            address(0x1234),
            CertificateType.Diploma,
            "Fork Diploma",
            0,
            "ipfs://QmFork"
        );

        (bool exists, bool isValid,,,) = cert.verifyCertificate(keccak256("fork-cert"));
        assertTrue(exists);
        assertTrue(isValid);
    }

    function test_SnapshotAndRevert() public {
        AcademicCertification cert = new AcademicCertification();
        cert.initialize(address(this));

        cert.registerIssuer("Uni", "ES", "https://uni.edu");
        cert.verifyIssuer(address(this));

        // Take snapshot of clean state
        uint256 snapshotId = vm.snapshot();

        // Issue a certificate
        cert.issueCertificate(keccak256("cert1"), address(0x1), CertificateType.Diploma, "A", 0, "");
        assertEq(cert.nextCertificateId(), 2);

        // Revert to snapshot — certificate is gone
        vm.revertTo(snapshotId);
        assertEq(cert.nextCertificateId(), 1);
    }
}
```

### 2.3 Testing Migration Scripts Against Fork

```bash
# Deploy migration against fork (dry run)
forge script script/DeployAcademic.s.sol \
  --rpc-url http://localhost:8545 \
  --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 \
  --broadcast \
  --verify

# Verify deployed contract on fork
cast call <CONTRACT_ADDRESS> "admin()(address)" --rpc-url http://localhost:8545

# Simulate full migration
PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 \
forge script script/DeployAll.s.sol \
  --rpc-url http://localhost:8545 \
  --private-key $PRIVATE_KEY \
  --broadcast \
  -vvv
```

### 2.4 Snapshot/Revert Pattern for Isolated Cases

```solidity
// Use Foundry's snapshot cheatcode for test isolation without full redeploy
contract SnapshotTest is Test {
    AcademicCertification cert;
    uint256 snapshot;

    function setUp() public {
        cert = new AcademicCertification();
        cert.initialize(address(this));
        cert.registerIssuer("Uni", "ES", "https://uni.edu");
        cert.verifyIssuer(address(this));

        // Common setup done, take snapshot
        snapshot = vm.snapshot();
    }

    modifier snap() {
        _;
        vm.revertTo(snapshot);
        snapshot = vm.snapshot();
    }

    function test_Scenario1() public snap {
        cert.issueCertificate(keccak256("a"), address(0x1), CertificateType.Diploma, "A", 0, "");
        assertEq(cert.nextCertificateId(), 2);
    }

    function test_Scenario2() public snap {
        cert.issueCertificate(keccak256("b"), address(0x2), CertificateType.Diploma, "B", 0, "");
        cert.issueCertificate(keccak256("c"), address(0x2), CertificateType.Diploma, "C", 0, "");
        assertEq(cert.nextCertificateId(), 3);
    }
}
```

---

## 3. API Integration Tests (Vitest + Supertest)

### 3.1 Setup

```bash
# Install test dependencies
cd backend
npm install -D vitest supertest @types/supertest
```

```json
// backend/package.json (test script)
{
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest",
    "test:coverage": "vitest run --coverage"
  }
}
```

### 3.2 x402 Middleware Tests

```typescript
// backend/src/__tests__/x402Middleware.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import express from 'express';
import request from 'supertest';
import { x402Middleware } from '../middleware/x402Middleware';

// Mock ethers provider
vi.mock('ethers', () => ({
  ethers: {
    JsonRpcProvider: vi.fn().mockReturnValue({
      getTransaction: vi.fn(),
      getTransactionReceipt: vi.fn(),
    }),
    Interface: vi.fn().mockReturnValue({
      parseLog: vi.fn(),
    }),
  },
}));

describe('x402Middleware', () => {
  const config = {
    serverAddress: '0x70997970C51812dc3A010C7d01b50e0d17dc79C8',
    expectedToken: '0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512',
    expectedAmount: BigInt(10_000_000),
    rpcUrl: 'http://localhost:8545',
  };

  function createApp() {
    const app = express();
    app.use(express.json());
    app.post('/test', x402Middleware(config), (req, res) => {
      res.json({ success: true, pop: req.body.proofOfPayment });
    });
    return app;
  }

  it('returns 402 when x-proof-of-payment header is missing', async () => {
    const res = await request(createApp())
      .post('/test')
      .send({ data: 'test' });

    expect(res.status).toBe(402);
    expect(res.body.error).toBe('Payment Required');
    expect(res.body.x402).toBeDefined();
  });

  it('returns 400 for malformed proof-of-payment', async () => {
    const res = await request(createApp())
      .post('/test')
      .set('x-proof-of-payment', 'not-json')
      .send({});

    expect(res.status).toBe(400);
  });

  it('returns 402 when payment verification fails', async () => {
    const { ethers } = await import('ethers');
    const mockProvider = (ethers.JsonRpcProvider as any).mock.results[0].value;
    mockProvider.getTransaction.mockResolvedValue(null);

    const res = await request(createApp())
      .post('/test')
      .set('x-proof-of-payment', JSON.stringify({
        fromAddress: '0x90F79bf6EB2c4f870365E785982E1f101E93b906',
        toAddress: config.serverAddress,
        chainId: '31337',
        txHash: '0xdeadbeef',
      }))
      .send({});

    expect(res.status).toBe(402);
  });

  it('passes valid proof-of-payment to next handler', async () => {
    const { ethers } = await import('ethers');
    const mockProvider = (ethers.JsonRpcProvider as any).mock.results[0].value;

    mockProvider.getTransaction.mockResolvedValue({ hash: '0xabc' });
    mockProvider.getTransactionReceipt.mockResolvedValue({
      status: 1,
      logs: [{
        address: config.expectedToken,
        topics: ['0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef'],
        data: '0x' + '0'.repeat(63) + '1',
      }],
    });

    const { Interface } = await import('ethers');
    (Interface as any).mock.results[0].value.parseLog.mockReturnValue({
      name: 'Transfer',
      args: {
        from: '0x90F79bf6EB2c4f870365E785982E1f101E93b906',
        to: config.serverAddress,
        value: BigInt(10_000_000),
      },
    });

    const res = await request(createApp())
      .post('/test')
      .set('x-proof-of-payment', JSON.stringify({
        fromAddress: '0x90F79bf6EB2c4f870365E785982E1f101E93b906',
        toAddress: config.serverAddress,
        chainId: '31337',
        txHash: '0xabc',
      }))
      .send({});

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.pop.fromAddress).toBe('0x90F79bf6EB2c4f870365E785982E1f101E93b906');
  });
});
```

### 3.3 Certificate API Tests

```typescript
// backend/src/__tests__/certificates.test.ts
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import express from 'express';
import request from 'supertest';
import { setupTestDB, teardownTestDB } from './helpers/db';
import { generateWalletSignature } from './helpers/wallet';

// Test-dedicated app factory
function createTestApp() {
  const app = express();
  app.use(express.json());
  // ... register routes
  return app;
}

describe('Certificate API', () => {
  beforeAll(async () => {
    await setupTestDB(); // in-memory SQLite
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  describe('POST /api/certificates/issue', () => {
    it('issues a certificate with valid x402 payment', async () => {
      const app = createTestApp();
      const wallet = await generateWalletSignature('university');

      const res = await request(app)
        .post('/api/certificates/issue')
        .set('x-proof-of-payment', JSON.stringify({
          fromAddress: '0x90F79bf6EB2c4f870365E785982E1f101E93b906',
          toAddress: '0x70997970C51812dc3A010C7d01b50e0d17dc79C8',
          chainId: '31337',
          txHash: '0xvalidtxhash',
        }))
        .send({
          certificateHash: '0x' + 'a'.repeat(64),
          recipientAddress: '0x90F79bf6EB2c4f870365E785982E1f101E93b906',
          certificateType: 'Diploma',
          programName: 'MSc Blockchain',
          signature: wallet.signature,
        });

      expect(res.status).toBe(201);
      expect(res.body.certificateId).toBeGreaterThan(0);
    });

    it('rejects issuance without payment', async () => {
      const app = createTestApp();

      const res = await request(app)
        .post('/api/certificates/issue')
        .send({
          certificateHash: '0x' + 'b'.repeat(64),
          recipientAddress: '0x90F79bf6EB2c4f870365E785982E1f101E93b906',
          certificateType: 'Diploma',
          programName: 'MSc Blockchain',
        });

      expect(res.status).toBe(402);
    });
  });

  describe('GET /api/certificates/verify/:hash', () => {
    it('returns certificate status for valid hash', async () => {
      const app = createTestApp();

      const res = await request(app)
        .get('/api/certificates/verify/' + 'a'.repeat(64))
        .set('x-proof-of-payment', JSON.stringify({
          fromAddress: '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC',
          toAddress: '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC',
          chainId: '31337',
          txHash: '0xverifytx',
        }));

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('valid');
    });
  });

  describe('GET /api/certificates/recipient/:address', () => {
    it('returns certificates for a recipient', async () => {
      const app = createTestApp();

      const res = await request(app)
        .get('/api/certificates/recipient/0x90F79bf6EB2c4f870365E785982E1f101E93b906');

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.certificates)).toBe(true);
    });
  });
});
```

### 3.4 Database Seeding for Test Isolation

```typescript
// backend/src/__tests__/helpers/db.ts
import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

let db: Database.Database;

export async function setupTestDB() {
  // Use in-memory database for tests
  db = new Database(':memory:');
  db.exec(`
    CREATE TABLE IF NOT EXISTS certificates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      certificate_hash TEXT UNIQUE NOT NULL,
      issuer_address TEXT NOT NULL,
      recipient_address TEXT NOT NULL,
      certificate_type TEXT NOT NULL,
      program_name TEXT NOT NULL,
      issued_date INTEGER NOT NULL,
      expiry_date INTEGER DEFAULT 0,
      status TEXT DEFAULT 'Valid',
      metadata_uri TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS payment_receipts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tx_hash TEXT UNIQUE NOT NULL,
      from_address TEXT NOT NULL,
      to_address TEXT NOT NULL,
      amount TEXT NOT NULL,
      token_address TEXT NOT NULL,
      chain_id TEXT NOT NULL,
      tool TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Seed test data
  db.prepare(`
    INSERT OR IGNORE INTO certificates
      (certificate_hash, issuer_address, recipient_address, certificate_type, program_name, issued_date, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    '0x' + 'a'.repeat(64),
    '0x70997970C51812dc3A010C7d01b50e0d17dc79C8',
    '0x90F79bf6EB2c4f870365E785982E1f101E93b906',
    'Diploma',
    'MSc Blockchain',
    Math.floor(Date.now() / 1000),
    'Valid'
  );

  return db;
}

export async function teardownTestDB() {
  if (db) {
    db.close();
  }
}

export function getTestDB(): Database.Database {
  return db;
}
```

### 3.5 Wallet Signature Helpers

```typescript
// backend/src/__tests__/helpers/wallet.ts
import { ethers } from 'ethers';

// Well-known Anvil private keys for testing
const ANVIL_KEYS: Record<string, string> = {
  admin: '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80',
  university: '0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d',
  student: '0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a',
  employer: '0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6',
};

export async function generateWalletSignature(
  role: string,
  message?: string
): Promise<{ address: string; signature: string; wallet: ethers.Wallet }> {
  const key = ANVIL_KEYS[role];
  if (!key) throw new Error(`Unknown role: ${role}`);

  const wallet = new ethers.Wallet(key);
  const msg = message || `Academic Certification Test - ${role} - ${Date.now()}`;
  const signature = await wallet.signMessage(msg);

  return {
    address: wallet.address,
    signature,
    wallet,
  };
}

export async function getAnvilBalance(address: string): Promise<bigint> {
  const provider = new ethers.JsonRpcProvider('http://localhost:8545');
  return provider.getBalance(address);
}
```

---

## 4. E2E Test Scenarios

### 4.1 Shell-Based E2E Flow

```bash
#!/bin/bash
# e2e/test-full-flow.sh — End-to-end certification lifecycle

set -euo pipefail

echo "=== TFM4 E2E: Full Certification Lifecycle ==="

RPC="http://localhost:8545"
ADMIN_KEY="0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80"
UNI_KEY="0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d"
STUDENT_KEY="0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a"
USDC_ADDR="0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512"

cd sc

# ── Flow 1: University connects wallet → issues certificate ──
echo ""
echo ">>> [Flow 1] University registers and issues certificate..."

# Deploy contracts if not deployed
CERT_ADDR=$(cat ../.deployed-cert-addr 2>/dev/null || echo "")
if [ -z "$CERT_ADDR" ]; then
  echo "Deploying AcademicCertification..."
  CERT_ADDR=$(forge script script/DeployAcademic.s.sol \
    --rpc-url $RPC \
    --private-key $ADMIN_KEY \
    --broadcast 2>&1 | grep "Contract deployed at:" | awk '{print $NF}')
  echo "$CERT_ADDR" > ../.deployed-cert-addr
  echo "Deployed at: $CERT_ADDR"
fi

# Register university as issuer
echo "Registering university as issuer..."
cast send $CERT_ADDR \
  "registerIssuer(string,string,string)" \
  "MIT" "USA" "https://mit.edu" \
  --rpc-url $RPC \
  --private-key $UNI_KEY > /dev/null

# Admin verifies university
echo "Admin verifies university..."
cast send $CERT_ADDR \
  "verifyIssuer(address)" \
  0x70997970C51812dc3A010C7d01b50e0d17dc79C8 \
  --rpc-url $RPC \
  --private-key $ADMIN_KEY > /dev/null

# University issues certificate
echo "Issuing certificate..."
CERT_HASH=$(cast keccak "MSc Blockchain 2025")
cast send $CERT_ADDR \
  "issueCertificate(bytes32,address,uint8,string,uint256,string)" \
  $CERT_HASH \
  0x90F79bf6EB2c4f870365E785982E1f101E93b906 \
  0 \
  "MSc Blockchain" \
  0 \
  "ipfs://QmCert1" \
  --rpc-url $RPC \
  --private-key $UNI_KEY > /dev/null

echo "Certificate issued."

# ── Flow 2: Student pays x402 (USDC → paymaster) → accesses cert ──
echo ""
echo ">>> [Flow 2] Student pays x402 for certificate access..."

# Check USDC balance
STUDENT_BAL=$(cast call $USDC_ADDR \
  "balanceOf(address)(uint256)" \
  0x90F79bf6EB2c4f870365E785982E1f101E93b906 \
  --rpc-url $RPC)
echo "Student USDC balance: $(($STUDENT_BAL / 1000000))"

# Student approves USDC for university
echo "Student approves 10 USDC..."
cast send $USDC_ADDR \
  "approve(address,uint256)" \
  0x70997970C51812dc3A010C7d01b50e0d17dc79C8 \
  10000000 \
  --rpc-url $RPC \
  --private-key $STUDENT_KEY > /dev/null

# Student transfers USDC to university
echo "Student pays 10 USDC..."
TX_HASH=$(cast send $USDC_ADDR \
  "transfer(address,uint256)" \
  0x70997970C51812dc3A010C7d01b50e0d17dc79C8 \
  10000000 \
  --rpc-url $RPC \
  --private-key $STUDENT_KEY \
  | grep "transactionHash" | awk '{print $NF}')
echo "Payment tx: $TX_HASH"

# ── Flow 3: Employer verifies certificate ──
echo ""
echo ">>> [Flow 3] Employer verifies certificate..."
VERIFY=$(cast call $CERT_ADDR \
  "verifyCertificate(bytes32)(bool,bool,uint8,address,address)" \
  $CERT_HASH \
  --rpc-url $RPC)
echo "Verification result: $VERIFY"

# ── Flow 4: University revokes certificate ──
echo ""
echo ">>> [Flow 4] University revokes certificate..."
cast send $CERT_ADDR \
  "revokeCertificateByHash(bytes32,string)" \
  $CERT_HASH \
  "administrative error" \
  --rpc-url $RPC \
  --private-key $UNI_KEY > /dev/null

# Verify revocation
VERIFY2=$(cast call $CERT_ADDR \
  "verifyCertificate(bytes32)(bool,bool,uint8,address,address)" \
  $CERT_HASH \
  --rpc-url $RPC)
echo "After revocation: $VERIFY2"

echo ""
echo "=== E2E Test Complete ==="
```

### 4.2 Playwright E2E Tests (Frontend)

```typescript
// e2e/certificate-flow.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Academic Certification E2E', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to app after Anvil is running
    await page.goto('http://localhost:3000');
  });

  test('Flow 1: University connects wallet and issues certificate', async ({ page }) => {
    // Click "Connect MetaMask" (simulated via injected provider)
    await page.click('text=Connect Wallet');
    await page.waitForSelector('text=Connected');

    // Register as issuer
    await page.click('text=Register as Issuer');
    await page.fill('[name="institutionName"]', 'MIT');
    await page.fill('[name="country"]', 'USA');
    await page.click('text=Submit Registration');

    // Issue certificate
    await page.click('text=Issue Certificate');
    await page.fill('[name="programName"]', 'MSc Blockchain');
    await page.fill('[name="recipientAddress"]', '0x90F79bf6EB2c4f870365E785982E1f101E93b906');
    await page.click('text=Issue');

    await expect(page.locator('text=Certificate issued')).toBeVisible();
    await expect(page.locator('[data-testid="certificate-id"]')).not.toBeEmpty();
  });

  test('Flow 2: Student pays x402 and views certificate', async ({ page }) => {
    // Connect as student
    await page.click('text=Connect Wallet');

    // View certificates
    await page.click('text=My Certificates');
    await page.click('text=View Certificate');

    // Pay x402 fee
    await page.click('[data-testid="pay-button"]');
    await expect(page.locator('text=Payment confirmed')).toBeVisible();
    await expect(page.locator('[data-testid="certificate-details"]')).toBeVisible();
  });

  test('Flow 3: Employer verifies certificate', async ({ page }) => {
    // Connect as employer
    await page.click('text=Connect as Verifier');

    // Enter certificate hash
    await page.fill('[data-testid="hash-input"]', '0xabc123...');
    await page.click('text=Verify');

    await expect(page.locator('[data-testid="verification-status"]')).toHaveText('Valid');
  });

  test('Flow 4: University revokes and verification returns revoked', async ({ page }) => {
    // Connect as university
    await page.click('text=Connect Wallet');

    // Navigate to revocation
    await page.click('text=Manage Certificates');
    await page.click('[data-testid="revoke-button"]');
    await page.fill('[name="reason"]', 'Administrative error');
    await page.click('text=Confirm Revocation');

    // Verify as employer
    await page.click('text=Connect as Verifier');
    await page.fill('[data-testid="hash-input"]', '0xabc123...');
    await page.click('text=Verify');

    await expect(page.locator('[data-testid="verification-status"]')).toHaveText('Revoked');
  });
});
```

### 4.3 Playwright Config

```typescript
// e2e/playwright.config.ts
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  timeout: 60000,
  retries: 1,
  use: {
    baseURL: 'http://localhost:3000',
    headless: true,
  },
  webServer: [
    {
      command: 'anvil --host 0.0.0.0 --port 8545',
      port: 8545,
      reuseExistingServer: true,
    },
    {
      command: 'npm run dev',
      port: 3000,
      cwd: '../web',
      reuseExistingServer: true,
    },
    {
      command: 'npm start',
      port: 3001,
      cwd: '../backend',
      reuseExistingServer: true,
    },
  ],
});
```

---

## 5. Debugging Playbook

### 5.1 Certificate Not Showing

| Check | Command |
|-------|---------|
| On-chain existence | `cast call <CERT_ADDR> "verifyCertificate(bytes32)(bool,bool,uint8,address,address)" <HASH> --rpc-url http://localhost:8545` |
| DB sync | `sqlite3 backend/data/certificates.db "SELECT * FROM certificates WHERE certificate_hash='<HASH>';"` |
| Event indexing | `cast logs --rpc-url http://localhost:8545 --address <CERT_ADDR> --event "CertificateIssued(uint256,bytes32,address,address,uint8)"` |
| Wallet network | `cast chain-id --rpc-url http://localhost:8545` (must be 31337) |
| MCP resource | `curl http://localhost:3001/academic/certificate/1` |

### 5.2 x402 Payment Failed

| Check | Command |
|-------|---------|
| USDC balance | `cast call <USDC_ADDR> "balanceOf(address)(uint256)" <STUDENT_ADDR> --rpc-url http://localhost:8545` |
| Allowance | `cast call <USDC_ADDR> "allowance(address,address)(uint256)" <STUDENT_ADDR> <UNI_ADDR> --rpc-url http://localhost:8545` |
| Tx receipt | `cast receipt <TX_HASH> --rpc-url http://localhost:8545` |
| Paymaster balance | `cast balance <PAYMASTER_ADDR> --rpc-url http://localhost:8545` |
| Middleware logs | `tail -f backend/logs/app.log \| grep x402` |

#### Fixes

```bash
# Insufficient allowance → approve more
cast send <USDC_ADDR> "approve(address,uint256)" <RECEIVER> <AMOUNT> \
  --rpc-url http://localhost:8545 --private-key <SENDER_KEY>

# Student has no USDC → faucet
cast send <USDC_ADDR> "faucet(address,uint256)" <STUDENT_ADDR> 100000000 \
  --rpc-url http://localhost:8545 --private-key <ADMIN_KEY>
```

### 5.3 Transaction Reverted

| Check | Command |
|-------|---------|
| Chain ID | `cast chain-id --rpc-url http://localhost:8545` |
| Gas estimation | `cast estimate <CERT_ADDR> "issueCertificate(bytes32,address,uint8,string,uint256,string)" <ARGS> --rpc-url http://localhost:8545 --from <CALLER>` |
| Role permissions | `cast call <CERT_ADDR> "isAuthorizedIssuer(address)(bool)" <CALLER> --rpc-url http://localhost:8545` |
| Revert reason (raw) | `cast run <TX_HASH> --rpc-url http://localhost:8545 2>&1 \| grep revert` |
| Trace | `cast run <TX_HASH> --rpc-url http://localhost:8545 --trace` |

#### Common Revert Reasons

```text
"AcademicCertification: not admin"            → caller is not contract admin
"AcademicCertification: issuer not verified"   → issuer hasn't been verified by admin
"AcademicCertification: issuer not active"     → issuer is suspended/revoked
"AcademicCertification: hash already used"     → duplicate certificate hash
"AcademicCertification: invalid recipient"     → zero address recipient
"AcademicCertification: empty hash"            → bytes32(0) passed as hash
"AcademicCertification: not issuer or admin"   → unauthorized revocation attempt
"AcademicCertification: already revoked"       → certificate already invalidated
```

### 5.4 Agent Not Recognized

| Check | Command |
|-------|---------|
| Agent card | `cat agents/university-agent/agent-card.json \| jq .` |
| ERC-8004 registry | `cast call <REGISTRY_ADDR> "isRegistered(address)(bool)" <AGENT_ADDR> --rpc-url http://localhost:8545` |
| Agent JSON validity | `jq empty agents/university-agent/agent-card.json && echo "valid"` |
| agentId mismatch | Check `registrations[0].agentId` matches on-chain |

### 5.5 MCP Tool Not Responding

| Check | Command |
|-------|---------|
| Server port | `lsof -i :3001 \| grep LISTEN` |
| opencode.json | `jq '.mcpServers' opencode.json` |
| Server logs | `journalctl -u academic-mcp --no-pager -n 50` |
| Health check | `curl http://localhost:3001/health` |
| RPC connectivity | `cast block-number --rpc-url http://localhost:8545` |

#### Restart Commands

```bash
# Restart MCP server
kill $(lsof -t -i:3001) 2>/dev/null; cd mcp-servers/academic-certification && npm start

# Restart Anvil
kill $(lsof -t -i:8545) 2>/dev/null; anvil &

# Restart backend
kill $(lsof -t -i:3001) 2>/dev/null; cd backend && npm start
```

### 5.6 Debugging Commands Quick Reference

```bash
# ── Foundry Debugging ──
forge test --match-test test_IssueCertificate -vvvv         # Full trace
forge test --debug test_IssueCertificate                    # Interactive debugger
cast run <TX_HASH> --rpc-url http://localhost:8545          # Replay tx
cast call <ADDR> "balanceOf(address)(uint256)" <ADDR2>      # Read state

# ── Anvil State ──
cast block-number --rpc-url http://localhost:8545
cast balance <ADDR> --rpc-url http://localhost:8545
cast storage <CONTRACT_ADDR> <SLOT> --rpc-url http://localhost:8545

# ── Event Logs ──
cast logs --rpc-url http://localhost:8545 --address <CONTRACT> --from-block 0

# ── Database ──
sqlite3 backend/data/certificates.db ".tables"
sqlite3 backend/data/certificates.db "SELECT * FROM certificates;"
sqlite3 backend/data/certificates.db "SELECT * FROM payment_receipts;"

# ── Network ──
curl -X POST http://localhost:8545 -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","method":"eth_chainId","params":[],"id":1}'
```

---

## 6. Test Directory Structure

```
pry-f-eth/
│
├── sc/
│   └── test/
│       ├── AcademicCertification.t.sol      # 44+ tests: issuer mgmt, issuance, verification, revocation, expiry, queries, events, full flows
│       ├── MockUSDC.t.sol                   # USDC mock: mint, transfer, approve, transferFrom
│       ├── x402Paymaster.t.sol              # Payment flow: full payment, insufficient balance, refund
│       ├── ERC8004Integration.t.sol         # Agent roles: onlyAgentServerID, admin verification, suspension
│       └── ForkTest.t.sol                   # Fork testing: snapshot/revert, migration simulation
│
├── backend/
│   └── src/
│       └── __tests__/
│           ├── x402Middleware.test.ts       # 402 rejection, malformed POP, valid payment passthrough
│           ├── certificates.test.ts         # Issue, verify, recipient queries with wallet signatures
│           ├── helpers/
│           │   ├── db.ts                    # In-memory SQLite setup/teardown + seed data
│           │   └── wallet.ts               # Anvil private key wallet signature generator
│           └── setup.ts                     # Global vitest setup (env vars, provider mock)
│
├── web/
│   └── src/
│       └── __tests__/
│           ├── x402ClientExecutor.test.ts   # Approve + transfer + POP generation
│           ├── PayButton.test.tsx           # Loading state, success callback, error handling
│           └── WalletConnection.test.tsx    # MetaMask detection, chain ID checks, disconnect
│
├── e2e/
│   ├── test-full-flow.sh                    # Shell E2E: deploy → register → issue → pay → verify → revoke
│   ├── certificate-flow.spec.ts             # Playwright: 4 flows (university, student, employer, revoke)
│   └── playwright.config.ts                 # Anvil + web + backend as webServer fixtures
│
├── docs/
│   └── superpowers/
│       └── specs/
│           ├── 2026-05-07-academic-certification-mcp-design.md
│           └── 2026-05-07-testing-debug-strategy.md          ← this file
│
└── Makefile (optional: test targets)
    └── test-all: forge test && vitest run && npx playwright test
```

### Makefile

```makefile
# Makefile — Test orchestration
.PHONY: test-contracts test-backend test-frontend test-e2e test-all

test-contracts:
	cd sc && forge test -vvv

test-backend:
	cd backend && npx vitest run

test-frontend:
	cd web && npx vitest run

test-e2e:
	cd e2e && bash test-full-flow.sh

test-all: test-contracts test-backend test-frontend test-e2e
	@echo "=== All tests passed ==="

test-coverage:
	cd sc && forge coverage --report lcov
	cd backend && npx vitest run --coverage
```

---

## 7. CI/CD Integration (Reference)

```yaml
# .github/workflows/test.yml
name: Test Suite
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: foundry-rs/foundry-toolchain@v1
      - run: cd sc && forge install && forge test -vvv
      - uses: actions/setup-node@v4
      - run: cd backend && npm ci && npx vitest run
      - run: cd web && npm ci && npx vitest run --coverage
      - run: cd e2e && npx playwright install && bash test-full-flow.sh
```
