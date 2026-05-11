"use client";
import { useState } from "react";
import { useAccount } from "wagmi";
import { Button } from "@/components/ui/button";
import { keccak256, toBytes } from "viem";

export default function IssuerPage() {
  const { address } = useAccount();
  const [recipient, setRecipient] = useState("");
  const [program, setProgram] = useState("");
  const [certificateHash, setCertificateHash] = useState("");
  const [autoGenerateHash, setAutoGenerateHash] = useState(true);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  function generateHash() {
    if (!recipient || !program) return;
    const data = `${recipient}-${program}-${Date.now()}-${Math.random()}`;
    const hash = keccak256(toBytes(data));
    setCertificateHash(hash);
  }

  async function handleIssue() {
    if (!recipient || !program) return;

    let finalHash = certificateHash;
    if (autoGenerateHash || !finalHash) {
      const data = `${recipient}-${program}-${Date.now()}-${Math.random()}`;
      finalHash = keccak256(toBytes(data));
    }

    setLoading(true);
    try {
      const res = await fetch("/api/issuers/issue-certificate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          issuerAddress: address,
          recipientAddress: recipient,
          certificateHash: finalHash,
          programName: program,
          certificateType: 0,
        }),
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || errBody.message || `HTTP ${res.status}`);
      }
      const data = await res.json();
      setResult(data);
      setCertificateHash("");
      setRecipient("");
      setProgram("");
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
              className="w-full border border-ferrari-border-gray bg-transparent p-3 font-ferrari text-[14px] text-ferrari-near-black"
              placeholder="0x..."
              required
            />
          </div>
          <div>
            <label className="font-body text-[12px] uppercase tracking-label text-ferrari-gray block mb-2">Program Name</label>
            <input
              value={program}
              onChange={(e) => setProgram(e.target.value)}
              className="w-full border border-ferrari-border-gray bg-transparent p-3 font-ferrari text-[14px] text-ferrari-near-black"
              placeholder="Master in Blockchain"
              required
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="font-body text-[12px] uppercase tracking-label text-ferrari-gray">Certificate Hash</label>
              <label className="flex items-center gap-2 text-[12px] text-ferrari-gray cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoGenerateHash}
                  onChange={(e) => setAutoGenerateHash(e.target.checked)}
                  className="accent-[#DA291C]"
                />
                Auto-generate
              </label>
            </div>
            {!autoGenerateHash ? (
              <input
                value={certificateHash}
                onChange={(e) => setCertificateHash(e.target.value)}
                className="w-full border border-ferrari-border-gray bg-transparent p-3 font-ferrari text-[14px] text-ferrari-near-black font-mono"
                placeholder="0x..."
              />
            ) : (
              <div className="w-full border border-ferrari-border-gray bg-ferrari-gray/5 p-3 font-mono text-[12px] text-ferrari-gray">
                Will be generated from recipient + program + timestamp
              </div>
            )}
          </div>
          <Button onClick={handleIssue} disabled={loading || !recipient || !program} variant="red">
            {loading ? "Issuing..." : "Issue Certificate"}
          </Button>
          {result && (
            <div className="mt-6 p-4 border border-ferrari-border-gray">
              {result.error ? (
                <p className="text-[#DA291C] font-body text-[14px]">{result.error}</p>
              ) : (
                <pre className="font-body text-[12px] text-ferrari-gray break-all">{JSON.stringify(result, null, 2)}</pre>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
