"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { QRCodeSVG } from "qrcode.react";

export default function StudentPage() {
  const params = useParams();
  const address = params?.address as string;
  const [certs, setCerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedHash, setCopiedHash] = useState<string | null>(null);

  function handleCopy(hash: string) {
    navigator.clipboard.writeText(hash);
    setCopiedHash(hash);
    setTimeout(() => setCopiedHash(null), 2000);
  }

  useEffect(() => {
    if (address) {
      setError(null);
      setLoading(true);
      fetch(`/api/certificates/recipient/${address}`)
        .then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.json();
        })
        .then(setCerts)
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false));
    }
  }, [address]);

  return (
    <div className="bg-ferrari-white min-h-screen">
      <div className="max-w-[900px] mx-auto px-4 py-16">
        <h2 className="font-ferrari text-[26px] font-medium text-ferrari-near-black mb-2">Student Portfolio</h2>
        <p className="font-body text-[12px] uppercase tracking-label text-ferrari-gray mb-12">{address}</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {certs.map((cert: any) => (
            <Card key={cert.id} className="p-6 border border-ferrari-border-gray">
              <h3 className="font-ferrari text-[18px] font-bold mb-2">{cert.program_name}</h3>
              <p className="font-body text-[12px] uppercase tracking-label text-ferrari-gray mb-2">ID: {cert.cert_id}</p>
              <p className="font-body text-[12px] uppercase tracking-label text-ferrari-gray mb-2">Status: {cert.status}</p>
              <p className="font-body text-[12px] uppercase tracking-label text-ferrari-gray mb-4">
  Hash: {cert.cert_hash?.slice(0, 20)}...
  <button
    onClick={() => handleCopy(cert.cert_hash)}
    className="ml-2 text-[10px] px-2 py-0.5 border border-ferrari-border-gray rounded hover:bg-ferrari-gray/10"
  >
    {copiedHash === cert.cert_hash ? "Copied!" : "Copy"}
  </button>
</p>
              <div className="flex justify-center">
                <QRCodeSVG value={JSON.stringify({ certId: cert.cert_id, hash: cert.cert_hash, address })} size={100} />
              </div>
            </Card>
          ))}
          {loading && <p className="font-body text-[12px] uppercase tracking-label text-ferrari-gray col-span-2 text-center py-12">Loading certificates...</p>}
          {error && <p className="font-body text-[12px] uppercase tracking-label text-ferrari-warning-red col-span-2 text-center py-12">Error: {error}</p>}
          {!loading && !error && certs.length === 0 && (
            <p className="font-body text-[12px] uppercase tracking-label text-ferrari-gray col-span-2 text-center py-12">No certificates found</p>
          )}
        </div>
      </div>
    </div>
  );
}
