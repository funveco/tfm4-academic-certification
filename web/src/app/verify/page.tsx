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
      const res = await fetch(`/api/certificates/verify/${hash}`);
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.message || `HTTP ${res.status}`);
      }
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
              className="w-full border border-ferrari-border-gray bg-transparent p-3 font-ferrari text-[14px] text-ferrari-near-black"
              placeholder="0x..."
            />
          </div>
          <Button onClick={handleVerify} disabled={loading}>
            {loading ? "Verifying..." : "Verify"}
          </Button>
          {result && (
            <Card className={`p-6 border ${result.exists ? (result.isValid ? "border-ferrari-success-green" : "border-ferrari-red") : "border-ferrari-border-gray"}`}>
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
