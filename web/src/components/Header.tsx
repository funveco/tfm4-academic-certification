"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useAccount, useConnect, useDisconnect } from "wagmi";
import { Button } from "./ui/button";

const navLinkClass = "font-ferrari text-[13px] font-semibold tracking-[0.13px] hover:text-ferrari-link-blue";

export function Header() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const { address, isConnected } = useAccount();
  const { connect, connectors, error } = useConnect();
  const { disconnect } = useDisconnect();

  return (
    <header className="bg-ferrari-black text-white">
      <div className="max-w-[1920px] mx-auto px-4 py-6 flex flex-col items-center">
        <Link href="/" className="text-2xl font-ferrari font-medium tracking-wide mb-4 inline-block">
          TFM4 Certification
        </Link>
        <nav className="flex gap-8 mb-4">
          <Link href="/" className={navLinkClass}>Home</Link>
          <Link href="/dashboard" className={navLinkClass}>Dashboard</Link>
          <Link href="/issuer" className={navLinkClass}>Issue</Link>
          <Link href="/verify" className={navLinkClass}>Verify</Link>
        </nav>
        {mounted && (isConnected ? (
          <div className="flex items-center gap-4">
            <span className="font-body text-[12px] uppercase tracking-label text-ferrari-silver">
              {address?.slice(0, 6)}...{address?.slice(-4)}
            </span>
            <Button variant="ghost" onClick={() => disconnect()}>Disconnect</Button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <Button variant="ghost" onClick={() => connect({ connector: connectors[0] })}>Connect Wallet</Button>
            {error && <p className="font-body text-[11px] uppercase tracking-label text-ferrari-warning-red">{error.message}</p>}
          </div>
        ))}
      </div>
    </header>
  );
}
