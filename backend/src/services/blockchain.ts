import { ethers } from "ethers";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

const RPC_URL = process.env.RPC_URL || "http://localhost:8545";
const CONTRACT_ADDRESS = requireEnv("CONTRACT_ADDRESS");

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
] as const;

let _provider: ethers.JsonRpcProvider | null = null;
let _signer: ethers.Wallet | null = null;
let _contract: ethers.Contract | null = null;

export function getProvider(): ethers.JsonRpcProvider {
  if (!_provider) {
    _provider = new ethers.JsonRpcProvider(RPC_URL);
  }
  return _provider;
}

export function getSigner(): ethers.Wallet {
  if (!_signer) {
    const pk = requireEnv("PRIVATE_KEY");
    _signer = new ethers.Wallet(pk, getProvider());
  }
  return _signer;
}

export function getContract(): ethers.Contract {
  if (!_contract) {
    _contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, getSigner());
  }
  return _contract;
}

export function getReadOnlyContract(): ethers.Contract {
  return new ethers.Contract(CONTRACT_ADDRESS, ABI, getProvider());
}
