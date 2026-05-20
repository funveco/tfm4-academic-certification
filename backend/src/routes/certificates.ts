import { Router, Request, Response } from 'express';
import { ethers } from "ethers";
import { x402Guard } from '../middleware/x402';
import { CHAIN } from '../config/chain';
import { FEES } from '../config/fees';
import { getContract, getReadOnlyContract } from '../services/blockchain';
import { getDb } from "../db";

const router = Router();

function getErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function isValidAddress(addr: string): boolean {
  try {
    return ethers.isAddress(addr);
  } catch {
    return false;
  }
}

function isValidHash(hash: string): boolean {
  return /^0x[a-fA-F0-9]{64}$/.test(hash);
}

const statusMap: Record<number, string> = {
  0: "Valid",
  1: "Revoked",
  2: "Expired"
};

router.post(
  '/issue',
  x402Guard({
    receiverAddress: CHAIN.universityAddress,
    expectedAmount: FEES.ISSUANCE_USDC,
    tokenAddress: CHAIN.usdcAddress,
  }),
  async (req: Request, res: Response) => {
    try {
      const { 
        recipient, 
        certificateHash, 
        programName, 
        certificateType = 0, 
        expiryDate = 0, 
        metadataURI = "" 
      } = req.body;
      const pop = (req as any).proofOfPayment;

      if (!recipient || !certificateHash || !programName) {
        return res.status(400).json({ error: "Missing required fields: recipient, certificateHash, programName" });
      }
      if (!isValidAddress(recipient)) {
        return res.status(400).json({ error: "Invalid recipient address" });
      }
      if (!isValidHash(certificateHash)) {
        return res.status(400).json({ error: "Invalid certificateHash — must be 32-byte hex (0x...)" });
      }

      const contract = getContract();
      
      const certType = typeof certificateType === 'number' ? certificateType : parseInt(String(certificateType), 10);
      const expiry = typeof expiryDate === 'number' ? BigInt(expiryDate) : BigInt(String(expiryDate));
      
      const tx = await contract.issueCertificate(
        certificateHash,
        recipient,
        certType,
        programName,
        expiry,
        metadataURI
      );
      const receipt = await tx.wait();

      let certificateId: bigint = 1n;
      try {
        const iface = contract.interface;
        for (const log of receipt.logs) {
          try {
            const parsed = iface.parseLog(log);
            if (parsed?.name === 'CertificateIssued') {
              certificateId = parsed.args.certificateId || parsed.args[0];
              break;
            }
          } catch {}
        }
      } catch {}
      if (certificateId === 1n) {
        certificateId = await contract.hashToCertificateId(certificateHash);
      }

      const db = getDb();
      try {
        db.prepare(`
          INSERT INTO certificates (cert_id, cert_hash, issuer_address, recipient_address, cert_type, program_name, issued_date, expiry_date, status)
          VALUES (?, ?, ?, ?, ?, ?, unixepoch(), ?, 'Valid')
        `).run(
          certificateId.toString(),
          certificateHash,
          pop?.fromAddress || CHAIN.universityAddress,
          recipient,
          certType,
          programName,
          expiry.toString()
        );
      } catch (dbErr) {
        console.warn('Failed to save certificate to DB (chain still updated):', dbErr);
      }

      res.status(201).json({
        success: true,
        certificateId: certificateId.toString(),
        recipient,
        certificateHash,
        programName,
        txHash: tx.hash,
        proofOfPayment: pop,
      });
    } catch (err) {
      console.error('Issue error:', err);
      res.status(500).json({ error: getErrorMessage(err) });
    }
  }
);

router.get(
  '/verify/:hash',
  async (req: Request, res: Response) => {
    try {
      const { hash } = req.params;

      if (!isValidHash(hash)) {
        return res.status(400).json({ error: "Invalid hash format — must be 32-byte hex (0x...)" });
      }

      const contract = getReadOnlyContract();
      const result = await contract.verifyCertificate(hash);

      res.json({
        exists: result.exists,
        isValid: result.isValid,
        status: statusMap[result.status] || "Unknown",
        issuer: result.issuer,
        recipient: result.recipient,
        certificateHash: hash,
      });
    } catch (err) {
      console.error('Verify error:', err);
      res.status(500).json({ error: getErrorMessage(err) });
    }
  }
);

router.get(
  '/recipient/:address',
  async (req: Request, res: Response) => {
    try {
      const { address } = req.params;
      if (!isValidAddress(address)) {
        return res.status(400).json({ error: "Invalid address" });
      }
      const db = getDb();
      const certs = db.prepare(
        "SELECT * FROM certificates WHERE recipient_address = ? ORDER BY issued_date DESC"
      ).all(address);
      res.json(certs);
    } catch (err) {
      res.status(500).json({ error: getErrorMessage(err) });
    }
  }
);

export { router as certificateRouter };
