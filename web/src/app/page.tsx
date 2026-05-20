"use client";
import { useState, useEffect } from "react";
import { useAccount } from "wagmi";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Home() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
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
        {mounted && (isConnected ? (
          <Link href="/dashboard">
            <Button variant="red">Enter Dashboard</Button>
          </Link>
        ) : (
          <p className="font-ferrari text-[16px] text-ferrari-gray">
            Connect your wallet to begin
          </p>
        ))}
      </div>
    </div>
  );
}
