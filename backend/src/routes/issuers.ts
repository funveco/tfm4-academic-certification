import { Router, Request, Response } from "express";
import { ethers } from "ethers";
import { getContract } from "../services/blockchain";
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

router.post("/register", async (req: Request, res: Response) => {
  try {
    const { name, country, website, address } = req.body;
    if (!name || !country || !address) {
      return res.status(400).json({ error: "Missing required fields" });
    }
    if (!isValidAddress(address)) {
      return res.status(400).json({ error: "Invalid Ethereum address" });
    }
    const contract = getContract();
    const tx = await contract.registerIssuer(name, country, website || "");
    await tx.wait();

    const db = getDb();
    db.prepare(
      "INSERT OR REPLACE INTO issuers (address, name, country, website, registration_date) VALUES (?, ?, ?, ?, unixepoch())"
    ).run(address, name, country, website || "");

    res.json({ success: true, txHash: tx.hash, address });
  } catch (err: unknown) {
    res.status(500).json({ error: getErrorMessage(err) });
  }
});

router.get("/:address", async (req: Request, res: Response) => {
  try {
    if (!isValidAddress(req.params.address)) {
      return res.status(400).json({ error: "Invalid Ethereum address" });
    }
    const db = getDb();
    const issuer = db.prepare("SELECT * FROM issuers WHERE address = ?").get(req.params.address);
    if (!issuer) return res.status(404).json({ error: "Issuer not found" });
    res.json(issuer);
  } catch (err: unknown) {
    res.status(500).json({ error: getErrorMessage(err) });
  }
});

router.get("/:address/verify", async (req: Request, res: Response) => {
  try {
    if (!isValidAddress(req.params.address)) {
      return res.status(400).json({ error: "Invalid Ethereum address" });
    }
    const contract = getContract();
    const tx = await contract.verifyIssuer(req.params.address);
    await tx.wait();
    const db = getDb();
    db.prepare("UPDATE issuers SET is_verified = 1 WHERE address = ?").run(req.params.address);
    res.json({ success: true, txHash: tx.hash });
  } catch (err: unknown) {
    res.status(500).json({ error: getErrorMessage(err) });
  }
});

router.post("/issue-certificate", async (req: Request, res: Response) => {
  try {
    const { 
      issuerAddress, 
      recipientAddress, 
      certificateHash, 
      programName, 
      certificateType = 0, 
      expiryDate = 0, 
      metadataURI = "" 
    } = req.body;

    if (!recipientAddress || !certificateHash || !programName) {
      return res.status(400).json({ error: "Missing required fields: recipientAddress, certificateHash, programName" });
    }
    if (!isValidAddress(recipientAddress)) {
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
      recipientAddress,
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
        issuerAddress || "0x0000000000000000000000000000000000000000",
        recipientAddress,
        certType,
        programName,
        expiry.toString()
      );
    } catch (dbErr) {
      console.warn('Failed to save certificate to DB:', dbErr);
    }

    res.json({
      success: true,
      certificateId: certificateId.toString(),
      recipientAddress,
      certificateHash,
      programName,
      txHash: tx.hash,
    });
  } catch (err: unknown) {
    res.status(500).json({ error: getErrorMessage(err) });
  }
});

export default router;
