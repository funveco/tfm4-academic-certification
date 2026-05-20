"use client";
import { useState, useEffect } from "react";
import { useAccount } from "wagmi";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function Dashboard() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const { address } = useAccount();

  return (
    <div className="bg-ferrari-white min-h-screen">
      <div className="max-w-[1200px] mx-auto px-4 py-16">
        <h2 className="font-ferrari text-[26px] font-medium text-ferrari-near-black mb-2">Dashboard</h2>
        <p className="font-body text-[12px] uppercase tracking-label text-ferrari-gray mb-12">
          {mounted
            ? (address ? `Connected: ${address.slice(0, 6)}...${address.slice(-4)}` : "Wallet not connected")
            : "Loading..."}
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="p-8 border border-ferrari-border-gray">
            <h3 className="font-ferrari text-[24px] font-medium mb-2">Issue</h3>
            <p className="font-body text-[12px] uppercase tracking-label text-ferrari-gray mb-6">Emit new certificates</p>
            <Link href="/issuer"><Button>Go to Issuer</Button></Link>
          </Card>
          <Card className="p-8 border border-ferrari-border-gray">
            <h3 className="font-ferrari text-[24px] font-medium mb-2">Verify</h3>
            <p className="font-body text-[12px] uppercase tracking-label text-ferrari-gray mb-6">Validate a certificate</p>
            <Link href="/verify"><Button>Go to Verifier</Button></Link>
          </Card>
          <Card className="p-8 border border-ferrari-border-gray">
            <h3 className="font-ferrari text-[24px] font-medium mb-2">Portfolio</h3>
            <p className="font-body text-[12px] uppercase tracking-label text-ferrari-gray mb-6">View your certificates</p>
            {mounted && (address ? (
              <Link href={`/student/${address}`}><Button>My Certs</Button></Link>
            ) : (
              <Button disabled>Connect wallet first</Button>
            ))}
          </Card>
        </div>
      </div>
    </div>
  );
}
