# Frontend Architecture — Ferrari-Inspired Academic Cert DApp

**Project:** TFM 4 — Certificación Académica Digital con Blockchain
**Date:** 2026-05-07
**Stack:** Next.js 14 (App Router) + TypeScript + TailwindCSS + wagmi v2 + viem + Zustand
**Design:** Ferrari Chiaroscuro — Rosso Corsa, Nero, Bianco, razor-sharp 2px corners

---

## 1. Component Tree

```
web/
├── src/
│   ├── app/
│   │   ├── layout.tsx                    # RootLayout — WagmiProvider + FerrariTheme
│   │   ├── page.tsx                      # HomePage — Hero + feature grid
│   │   ├── dashboard/
│   │   │   └── page.tsx                  # IssuerDashboard (role-gated)
│   │   ├── verify/
│   │   │   └── page.tsx                  # VerifyPage — drag JSON or input ID
│   │   ├── certificate/
│   │   │   └── [id]/
│   │   │       └── page.tsx              # CertificateView — NFT-style card
│   │   ├── registry/
│   │   │   └── page.tsx                  # AgentRegistry — ERC-8004 agent mgmt
│   │   ├── admin/
│   │   │   ├── page.tsx                  # AdminPanel — verify issuers, stats
│   │   │   └── issuers/
│   │   │       └── page.tsx              # Issuer management table
│   │   └── profile/
│   │       └── page.tsx                  # Student profile + cert portfolio
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Navbar.tsx               # Prancing Horse logo + role-aware nav
│   │   │   ├── Footer.tsx               # Dark Surface (#303030) 4-col footer
│   │   │   └── Sidebar.tsx              # Collapsible sidebar for dashboard
│   │   ├── wallet/
│   │   │   ├── ConnectButton.tsx        # Ferrari-red CTA → MetaMask connect
│   │   │   ├── NetworkSwitcher.tsx      # Anvil/Polygon network badge
│   │   │   └── AccountInfo.tsx          # Address, balance, role badge
│   │   ├── certificate/
│   │   │   ├── CertificateCard.tsx      # Editorial card with cert metadata
│   │   │   ├── CertificateForm.tsx      # Issue form: student wallet, degree, URI
│   │   │   ├── VerificationBadge.tsx    # Valid/Revoked/Expired status indicator
│   │   │   ├── DragDropVerifier.tsx     # Drag JSON → compute hash → verify
│   │   │   └── CertificateQR.tsx        # QR generator for cert sharing
│   │   ├── payment/
│   │   │   ├── PayButton.tsx            # USDC approve + transfer → onSuccess
│   │   │   ├── PaymentModal.tsx         # Quote display + confirm + tx status
│   │   │   └── TransactionStatus.tsx    # Spinner, confirmations, explorer link
│   │   └── ui/
│   │       ├── Button.tsx               # Ferrari: white/red/ghost variants, 2px radius
│   │       ├── Card.tsx                 # Editorial card: white, no shadow, 2px red top border
│   │       ├── Input.tsx                # Transparent bg, 1px #CCC border, uppercase label
│   │       ├── Badge.tsx                # Rosso Corsa | Nero | Verde Successo
│   │       ├── Table.tsx                # Clean bordered table for issuer/registry lists
│   │       └── Modal.tsx                # Centered overlay with Dark Surface backdrop
│   ├── hooks/
│   │   ├── useCertificate.ts           # Read/write certificate hooks via wagmi
│   │   ├── usePayment.ts               # x402 USDC approve + transfer flow
│   │   ├── useAgentRegistry.ts         # ERC-8004 agent registration/query
│   │   ├── useIssuer.ts                # Issuer register/verify/status
│   │   └── useNetworkStatus.ts         # Chain ID watcher, auto-switch to Anvil
│   ├── lib/
│   │   ├── wagmi.ts                    # Wagmi config: injected + WalletConnect + Anvil
│   │   ├── x402ClientExecutor.ts       # USDC approve → transfer → proofOfPayment
│   │   ├── abis/
│   │   │   ├── AcademicCertification.ts # Contract ABI from forge build
│   │   │   └── MockUSDC.ts             # ERC-20 minimal ABI
│   │   └── utils.ts                    # Format address, hash, date helpers
│   ├── stores/
│   │   ├── walletStore.ts              # Zustand: address, chainId, isConnected
│   │   ├── certificateStore.ts         # Zustand: certs[], selectedCert, loading
│   │   └── uiStore.ts                  # Zustand: sidebar open, theme, toasts
│   └── types/
│       ├── certificate.ts              # Certificate, Issuer, Recipient, Revocation
│       ├── payment.ts                  # ProofOfPayment, x402Quote, PaymentStatus
│       └── agent.ts                    # AgentCard, ERC-8004 registration types
```

---

## 2. Ferrari Design Tokens — TailwindCSS Config

```typescript
// tailwind.config.ts
import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Ferrari Primary
        'ferrari-red': '#DA291C',
        'ferrari-red-dark': '#B01E0A',
        'ferrari-red-deep': '#9D2211',
        'nero': '#000000',
        'bianco': '#FFFFFF',

        // Surfaces
        'dark-surface': '#303030',
        'light-gray': '#D2D2D2',
        'overlay-dark': 'hsla(0, 0%, 7%, 0.8)',

        // Text
        'near-black': '#181818',
        'text-dark': '#666666',
        'text-mid': '#8F8F8F',
        'text-silver': '#969696',

        // Yellow heritage accents
        'racing-yellow': '#FFF200',
        'modena-yellow': '#F6E500',

        // Semantic
        'success-green': '#03904A',
        'warning-red': '#F13A2C',
        'info-blue': '#4C98B9',
        'link-hover': '#3860BE',

        // UI borders
        'border-gray': '#CCCCCC',
        'btn-hover-teal': '#1EAEDB',
      },
      fontFamily: {
        ferrari: ['FerrariSans', 'Arial', 'Helvetica', 'sans-serif'],
        body: ['"Body-Font"', 'Arial', 'Helvetica', 'sans-serif'],
      },
      fontSize: {
        'section': ['26px', { lineHeight: '1.2', fontWeight: '500' }],
        'card-heading': ['24px', { lineHeight: 'normal', fontWeight: '400' }],
        'subheading': ['18px', { lineHeight: '1.2', fontWeight: '700' }],
        'ui-heading': ['16px', { lineHeight: '1.4', fontWeight: '500' }],
        'button-label': ['16px', { lineHeight: 'normal', fontWeight: '400', letterSpacing: '1.28px' }],
        'nav-link': ['13px', { lineHeight: '1.2', fontWeight: '600' }],
        'caption': ['13px', { lineHeight: '1.5', fontWeight: '400' }],
        'label-upper': ['12px', { lineHeight: '1.27', fontWeight: '400', letterSpacing: '1px' }],
      },
      borderRadius: {
        'ferrari': '2px',
        'modal': '8px',
      },
      borderWidth: {
        'thin': '1px',
      },
      boxShadow: {
        'ferrari-dialog': 'rgb(153, 153, 153) 1px 1px 1px 0px',
      },
      animation: {
        'red-glow': 'redGlow 2s ease-in-out infinite',
        'fade-in': 'fadeIn 0.6s ease-out',
        'slide-up': 'slideUp 0.4s ease-out',
      },
      keyframes: {
        redGlow: {
          '0%, 100%': { boxShadow: '0 0 5px rgba(218, 41, 28, 0.3)' },
          '50%': { boxShadow: '0 0 20px rgba(218, 41, 28, 0.6)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
};

export default config;
```

### Ferrari CSS Class Patterns (key examples)

```tsx
// Chiaroscuro section — dark then light
<section className="bg-nero py-20">
<section className="bg-bianco py-20">

// Primary CTA — white button on dark
<button className="bg-bianco text-near-black font-ferrari text-button-label
                   px-[10px] py-3 rounded-ferrari border border-near-black
                   hover:bg-btn-hover-teal hover:text-bianco transition-colors">

// Red CTA — Rosso Corsa
<button className="bg-ferrari-red text-bianco font-ferrari text-button-label
                   px-[10px] py-3 rounded-ferrari
                   hover:bg-ferrari-red-dark transition-colors
                   animate-red-glow">

// Ghost button — transparent on dark
<button className="bg-transparent text-bianco font-ferrari text-button-label
                   px-[10px] py-3 rounded-ferrari border border-bianco
                   hover:bg-btn-hover-teal transition-colors">

// Editorial card
<div className="bg-bianco border-t-2 border-ferrari-red p-6">
  <span className="font-body text-label-upper text-text-mid uppercase">DIPLOMA</span>
  <h3 className="font-ferrari text-card-heading text-near-black mt-2">
    Master in Blockchain
  </h3>
  <p className="font-ferrari text-caption text-text-dark mt-1">
    Issued by Universidad Politécnica
  </p>
</div>

// Input with Ferrari styling
<div className="space-y-1">
  <label className="font-body text-label-upper text-text-mid uppercase tracking-wide">
    Student Address
  </label>
  <input className="w-full bg-transparent border border-border-gray rounded-ferrari
                    px-4 py-3 text-near-black font-ferrari text-ui-heading
                    placeholder:text-text-silver
                    focus:outline-none focus:border-ferrari-red transition-colors" />
</div>

// Status badge
<span className="inline-block px-3 py-1 rounded-ferrari font-body text-label-upper
                bg-success-green text-bianco uppercase">VALID</span>
<span className="inline-block px-3 py-1 rounded-ferrari font-body text-label-upper
                bg-ferrari-red text-bianco uppercase">REVOKED</span>
<span className="inline-block px-3 py-1 rounded-ferrari font-body text-label-upper
                bg-text-mid text-bianco uppercase">EXPIRED</span>
```

---

## 3. Wallet Integration — Wagmi Config

```typescript
// src/lib/wagmi.ts
import { http, createConfig } from 'wagmi';
import { injected, walletConnect } from 'wagmi/connectors';
import { anvil } from 'wagmi/chains';

// Anvil local chain definition
const anvilLocal = {
  ...anvil,
  id: 31337,
  name: 'Anvil Local',
  rpcUrls: { default: { http: ['http://localhost:8545'] } },
};

export const wagmiConfig = createConfig({
  chains: [anvilLocal],
  connectors: [
    injected({ target: 'metaMask' }),
    walletConnect({ projectId: process.env.NEXT_PUBLIC_WC_PROJECT_ID! }),
  ],
  transports: {
    [anvilLocal.id]: http('http://localhost:8545'),
  },
});

// Root layout provider
// src/app/layout.tsx
import { WagmiProvider } from 'wagmi';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { wagmiConfig } from '@/lib/wagmi';

const queryClient = new QueryClient();

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <html lang="en">
          <body className="font-ferrari bg-bianco text-near-black">{children}</body>
        </html>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
```

### ConnectButton Component

```tsx
// src/components/wallet/ConnectButton.tsx
'use client';
import { useConnect, useAccount, useDisconnect } from 'wagmi';
import { Button } from '@/components/ui/Button';

export function ConnectButton() {
  const { address, isConnected } = useAccount();
  const { connectors, connect } = useConnect();
  const { disconnect } = useDisconnect();

  if (isConnected) {
    return (
      <div className="flex items-center gap-3">
        <span className="font-body text-label-upper text-text-mid">
          {address?.slice(0, 6)}...{address?.slice(-4)}
        </span>
        <button
          onClick={() => disconnect()}
          className="font-body text-label-upper text-text-mid hover:text-ferrari-red uppercase transition-colors"
        >
          Disconnect
        </button>
      </div>
    );
  }

  return (
    <Button
      variant="red" /* Rosso Corsa CTA */
      onClick={() => connect({ connector: connectors[0] })}
    >
      Connect Wallet
    </Button>
  );
}
```

### NetworkSwitcher — Auto-switch to Anvil

```tsx
// src/components/wallet/NetworkSwitcher.tsx
'use client';
import { useChainId, useSwitchChain } from 'wagmi';

const ANVIL_CHAIN_ID = 31337;

export function NetworkSwitcher() {
  const chainId = useChainId();
  const { switchChain } = useSwitchChain();

  if (chainId === ANVIL_CHAIN_ID) {
    return (
      <span className="inline-flex items-center gap-1 font-body text-label-upper text-success-green">
        <span className="w-2 h-2 rounded-full bg-success-green" />
        Anvil Local
      </span>
    );
  }

  return (
    <button
      onClick={() => switchChain({ chainId: ANVIL_CHAIN_ID })}
      className="font-body text-label-upper text-ferrari-red uppercase underline hover:no-underline"
    >
      Switch to Anvil
    </button>
  );
}
```

---

## 4. Certificate Flows

### 4.1 Issuer Registration & Certificate Issuance

```typescript
// src/hooks/useIssuer.ts
import { useWriteContract, useReadContract } from 'wagmi';
import { academicCertABI } from '@/lib/abis/AcademicCertification';
import { parseEther } from 'viem';

const CONTRACT_ADDRESS = '0x...'; // from deployment

export function useRegisterIssuer() {
  const { writeContract, isPending, data: hash } = useWriteContract();

  const register = (name: string, country: string, website: string) => {
    writeContract({
      address: CONTRACT_ADDRESS,
      abi: academicCertABI,
      functionName: 'registerIssuer',
      args: [name, country, website],
    });
  };

  return { register, isPending, hash };
}

export function useIssueCertificate() {
  const { writeContract, isPending, data: hash } = useWriteContract();

  const issue = (
    certificateHash: `0x${string}`,
    recipient: `0x${string}`,
    certType: number, // enum: 0=Diploma ... 5=Professional
    programName: string,
    expiryDate: bigint,
    metadataURI: string,
  ) => {
    writeContract({
      address: CONTRACT_ADDRESS,
      abi: academicCertABI,
      functionName: 'issueCertificate',
      args: [certificateHash, recipient, certType, programName, expiryDate, metadataURI],
    });
  };

  return { issue, isPending, hash };
}
```

### Issue Certificate Form

```tsx
// src/components/certificate/CertificateForm.tsx
'use client';
import { useState } from 'react';
import { useAccount } from 'wagmi';
import { sha256 } from 'viem';
import { useRegisterIssuer, useIssueCertificate } from '@/hooks/useIssuer';
import { Button } from '@/components/ui/Button';
import { PayButton } from '@/components/payment/PayButton';

const ISSUANCE_FEE = BigInt(10_000_000); // 10 USDC
const UNIVERSITY_ADDRESS = '0x70997970C51812dc3A010C7d01b50e0d17dc79C8';

export function CertificateForm() {
  const { address } = useAccount();
  const { issue, isPending } = useIssueCertificate();

  const [studentAddr, setStudentAddr] = useState('');
  const [program, setProgram] = useState('');
  const [certType, setCertType] = useState<number>(0);

  // Build JSON → SHA-256 hash → issue
  const handleIssue = async (pop?: ProofOfPayment) => {
    const certJSON = JSON.stringify({
      '@context': 'https://w3id.org/openbadges/v2',
      type: 'Assertion',
      recipient: { identity: studentAddr },
      badge: { name: program },
      issuer: { name: 'Universidad Politécnica' },
      issuedOn: new Date().toISOString(),
    });
    const hash = sha256(new TextEncoder().encode(certJSON));
    issue(hash, studentAddr as `0x${string}`, certType, program, BigInt(0), 'ipfs://...');
  };

  return (
    <div className="bg-bianco border-t-2 border-ferrari-red p-8 max-w-xl">
      <h2 className="font-ferrari text-section text-near-black uppercase tracking-wide">
        Issue Certificate
      </h2>

      <div className="mt-6 space-y-5">
        <div>
          <label className="font-body text-label-upper text-text-mid uppercase">
            Student Wallet
          </label>
          <Input
            value={studentAddr}
            onChange={(e) => setStudentAddr(e.target.value)}
            placeholder="0x..."
          />
        </div>

        <div>
          <label className="font-body text-label-upper text-text-mid uppercase">
            Program Name
          </label>
          <Input
            value={program}
            onChange={(e) => setProgram(e.target.value)}
            placeholder="Master in Blockchain"
          />
        </div>

        <div>
          <label className="font-body text-label-upper text-text-mid uppercase">
            Certificate Type
          </label>
          <select className="w-full bg-transparent border border-border-gray rounded-ferrari px-4 py-3 font-ferrari">
            <option value={0}>Diploma</option>
            <option value={1}>Certificate</option>
            <option value={2}>Badge</option>
            <option value={3}>Transcript</option>
            <option value={4}>Recognition</option>
            <option value={5}>Professional</option>
          </select>
        </div>
      </div>

      <div className="mt-8 flex items-center gap-4">
        <PayButton
          toAddress={UNIVERSITY_ADDRESS}
          amount={ISSUANCE_FEE}
          label="10 USDC — Issue Certificate"
          onSuccess={(pop) => handleIssue(pop)}
        />
        <Button
          variant="white"
          onClick={() => handleIssue()}
          disabled={isPending}
        >
          {isPending ? 'Issuing...' : 'Issue Free (Admin)'}
        </Button>
      </div>
    </div>
  );
}
```

### 4.2 Certificate Verification

```typescript
// src/hooks/useCertificate.ts
import { useReadContract } from 'wagmi';
import { academicCertABI } from '@/lib/abis/AcademicCertification';

export function useVerifyByHash(hash: `0x${string}`) {
  return useReadContract({
    address: CONTRACT_ADDRESS,
    abi: academicCertABI,
    functionName: 'verifyCertificate',
    args: [hash],
  });
}

export function useGetCertificate(id: bigint) {
  return useReadContract({
    address: CONTRACT_ADDRESS,
    abi: academicCertABI,
    functionName: 'getCertificate',
    args: [id],
  });
}

export function useRecipientCerts(addr: `0x${string}`) {
  return useReadContract({
    address: CONTRACT_ADDRESS,
    abi: academicCertABI,
    functionName: 'getRecipientCertificates',
    args: [addr],
  });
}
```

### DragDropVerifier Component

```tsx
// src/components/certificate/DragDropVerifier.tsx
'use client';
import { useState, useCallback } from 'react';
import { sha256 } from 'viem';
import { useVerifyByHash } from '@/hooks/useCertificate';
import { VerificationBadge } from './VerificationBadge';

export function DragDropVerifier() {
  const [dragOver, setDragOver] = useState(false);
  const [hash, setHash] = useState<`0x${string}`>();
  const { data: result, isLoading } = useVerifyByHash(hash!);
  const [metadata, setMetadata] = useState<any>();

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    const text = await file.text();
    const json = JSON.parse(text);
    setMetadata(json);
    const computed = sha256(new TextEncoder().encode(text));
    setHash(computed);
  }, []);

  return (
    <div className="max-w-2xl mx-auto">
      {/* Ferrari Chiaroscuro: dark drop zone */}
      <div
        onDrop={handleDrop}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        className={`
          border-2 border-dashed rounded-ferrari p-16 text-center transition-all
          ${dragOver
            ? 'border-ferrari-red bg-ferrari-red bg-opacity-5'
            : 'border-border-gray bg-nero'
          }
        `}
      >
        <p className="font-ferrari text-section text-bianco">
          Drop certificate JSON here
        </p>
        <p className="font-body text-label-upper text-text-mid mt-2 uppercase">
          or click to browse
        </p>
      </div>

      {/* Results */}
      {hash && (
        <div className="mt-8 bg-bianco border-t-2 border-ferrari-red p-6 animate-fade-in">
          <div className="flex items-center justify-between">
            <h3 className="font-ferrari text-subheading text-near-black">
              Verification Result
            </h3>
            <VerificationBadge
              status={result?.[2]} /* CertificateStatus enum */
            />
          </div>

          {metadata && (
            <div className="mt-4 space-y-2 font-body text-caption text-text-dark">
              <p>
                <span className="text-label-upper uppercase text-text-mid">Program:</span>{' '}
                {metadata.badge?.name}
              </p>
              <p>
                <span className="text-label-upper uppercase text-text-mid">Issuer:</span>{' '}
                {metadata.badge?.issuer?.name}
              </p>
              <p>
                <span className="text-label-upper uppercase text-text-mid">Hash:</span>{' '}
                <code className="text-ferrari-red text-[11px]">{hash}</code>
              </p>
            </div>
          )}

          {isLoading && (
            <div className="mt-4 flex items-center gap-2 text-text-mid font-ferrari text-caption">
              <span className="w-4 h-4 border-2 border-ferrari-red border-t-transparent rounded-full animate-spin" />
              Verifying on-chain...
            </div>
          )}
        </div>
      )}
    </div>
  );
}
```

### 4.3 Certificate View (NFT-style)

```tsx
// src/app/certificate/[id]/page.tsx
'use client';
import { use } from 'react';
import { useGetCertificate } from '@/hooks/useCertificate';
import { formatAddress, formatDate } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import { CertificateQR } from '@/components/certificate/CertificateQR';

export default function CertificateView({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data: cert, isLoading } = useGetCertificate(BigInt(id));

  if (isLoading) {
    return (
      <div className="min-h-screen bg-bianco flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-ferrari-red border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!cert) {
    return (
      <div className="min-h-screen bg-nero flex items-center justify-center">
        <p className="font-ferrari text-section text-bianco">Certificate not found</p>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-nero flex items-center justify-center p-8">
      {/* Ferrari-inspired certificate card: dark cinematic */}
      <div className="bg-bianco max-w-lg w-full p-8 border-t-4 border-ferrari-red animate-slide-up">
        {/* Red accent stripe */}
        <div className="w-12 h-1 bg-ferrari-red mb-6" />

        {/* Type badge */}
        <Badge variant={['Diploma', 'Certificate', 'Badge', 'Transcript', 'Recognition', 'Professional'][Number(cert.certificateType)]} />

        {/* Program name */}
        <h1 className="font-ferrari text-[32px] font-medium text-near-black mt-4 leading-tight">
          {cert.programName}
        </h1>

        {/* Issuer info */}
        <div className="mt-6 border-t border-border-gray pt-4 space-y-3 font-body text-caption text-text-dark">
          <div className="flex justify-between">
            <span className="text-label-upper uppercase text-text-mid">Issuer</span>
            <span className="font-ferrari">{formatAddress(cert.issuer)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-label-upper uppercase text-text-mid">Recipient</span>
            <span className="font-ferrari">{formatAddress(cert.recipient)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-label-upper uppercase text-text-mid">Issued</span>
            <span className="font-ferrari">{formatDate(Number(cert.issuedDate))}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-label-upper uppercase text-text-mid">Hash</span>
            <code className="text-[11px] text-ferrari-red max-w-[180px] truncate">
              {cert.certificateHash}
            </code>
          </div>
        </div>

        {/* Status */}
        <div className="mt-6 flex items-center gap-3">
          <span className="font-body text-label-upper uppercase text-text-mid">Status</span>
          <span className={`font-ferrari text-button-label ${
            Number(cert.status) === 0 ? 'text-success-green' :
            Number(cert.status) === 1 ? 'text-ferrari-red' : 'text-text-mid'
          }`}>
            {['Valid', 'Revoked', 'Expired'][Number(cert.status)]}
          </span>
        </div>

        {/* QR for sharing */}
        <div className="mt-6 flex justify-center">
          <CertificateQR certId={id} />
        </div>

        {/* Ghost button */}
        <button className="mt-8 w-full bg-transparent border border-near-black text-near-black
                          font-ferrari text-button-label px-[10px] py-3 rounded-ferrari
                          hover:bg-btn-hover-teal hover:text-bianco hover:border-btn-hover-teal
                          transition-colors">
          Download JSON
        </button>
      </div>
    </main>
  );
}
```

---

## 5. x402 PayButton Component — Full Payment Flow

```typescript
// src/hooks/usePayment.ts
import { useState } from 'react';
import { useAccount, useBalance, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { erc20ABI } from '@/lib/abis/MockUSDC';
import { type ProofOfPayment } from '@/types/payment';

const USDC_ADDRESS = '0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512';

export function usePayment(toAddress: `0x${string}`, amount: bigint) {
  const { address, chainId } = useAccount();
  const { data: usdcBalance } = useBalance({
    address,
    token: USDC_ADDRESS,
  });

  const [step, setStep] = useState<'idle' | 'approving' | 'paying' | 'done' | 'error'>('idle');

  const { writeContract: approve, data: approveHash } = useWriteContract();
  const { writeContract: transfer, data: transferHash } = useWriteContract();

  const { isLoading: isApproving } = useWaitForTransactionReceipt({ hash: approveHash });
  const { isLoading: isTransferring } = useWaitForTransactionReceipt({ hash: transferHash });

  const sufficientBalance = usdcBalance && usdcBalance.value >= amount;

  const executePayment = async (): Promise<ProofOfPayment | null> => {
    if (!address) return null;

    // Step 1: Approve USDC spending
    setStep('approving');
    approve({
      address: USDC_ADDRESS,
      abi: erc20ABI,
      functionName: 'approve',
      args: [toAddress, amount],
    });

    // Step 2: Transfer USDC
    setStep('paying');
    transfer({
      address: USDC_ADDRESS,
      abi: erc20ABI,
      functionName: 'transfer',
      args: [toAddress, amount],
    });

    setStep('done');
    return {
      fromAddress: address.toLowerCase(),
      toAddress: toAddress.toLowerCase(),
      chainId: String(chainId),
      txHash: transferHash || '0x',
    };
  };

  return {
    executePayment,
    step,
    isApproving,
    isTransferring,
    sufficientBalance,
  };
}
```

### PayButton React Component

```tsx
// src/components/payment/PayButton.tsx
'use client';
import { usePayment } from '@/hooks/usePayment';
import { type ProofOfPayment } from '@/types/payment';

interface PayButtonProps {
  toAddress: `0x${string}`;
  amount: bigint;
  label: string;
  onSuccess: (pop: ProofOfPayment) => void;
}

export function PayButton({ toAddress, amount, label, onSuccess }: PayButtonProps) {
  const { executePayment, step, isApproving, isTransferring, sufficientBalance } =
    usePayment(toAddress, amount);

  const handlePay = async () => {
    const pop = await executePayment();
    if (pop) onSuccess(pop);
  };

  const buttonLabel = () => {
    if (isApproving) return 'Approving USDC...';
    if (isTransferring) return 'Processing Payment...';
    if (step === 'done') return 'Payment Complete ✓';
    return label;
  };

  if (!sufficientBalance && sufficientBalance !== undefined) {
    return (
      <div className="text-ferrari-red font-body text-label-upper">
        Insufficient USDC balance
      </div>
    );
  }

  return (
    <button
      onClick={handlePay}
      disabled={isApproving || isTransferring || step === 'done'}
      className="bg-ferrari-red text-bianco font-ferrari text-button-label
                 px-[10px] py-3 rounded-ferrari border-none
                 hover:bg-ferrari-red-dark transition-colors
                 disabled:opacity-50 disabled:cursor-not-allowed
                 animate-red-glow"
    >
      {buttonLabel()}
    </button>
  );
}
```

### PaymentModal — Full Quote Display

```tsx
// src/components/payment/PaymentModal.tsx
'use client';
import { useState } from 'react';
import { useBalance, useAccount } from 'wagmi';
import { PayButton } from './PayButton';
import { TransactionStatus } from './TransactionStatus';
import type { ProofOfPayment } from '@/types/payment';

interface PaymentModalProps {
  open: boolean;
  onClose: () => void;
  quote: {
    amount: bigint;
    token: string;
    tokenAddress: `0x${string}`;
    receiver: `0x${string}`;
    tool: string;
    chainId: number;
  };
  onPaid: (pop: ProofOfPayment) => void;
}

export function PaymentModal({ open, onClose, quote, onPaid }: PaymentModalProps) {
  const { address } = useAccount();
  const { data: usdcBalance } = useBalance({
    address,
    token: quote.tokenAddress,
  });

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay-dark">
      {/* Modal dialog — white card, 8px border-radius */}
      <div className="bg-bianco rounded-modal shadow-ferrari-dialog max-w-md w-full p-8 animate-fade-in">
        {/* Ferrari header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-ferrari text-subheading text-near-black">Payment Required</h2>
          <button onClick={onClose} className="text-text-mid hover:text-near-black font-ferrari">
            ✕
          </button>
        </div>

        {/* Tool name */}
        <div className="bg-nero text-bianco p-4 rounded-ferrari mb-4">
          <span className="font-body text-label-upper text-text-mid uppercase">Tool</span>
          <p className="font-ferrari text-ui-heading text-bianco mt-1">{quote.tool}</p>
        </div>

        {/* Cost breakdown */}
        <div className="space-y-3 border-t border-border-gray pt-4">
          <div className="flex justify-between font-body text-caption">
            <span className="text-text-mid uppercase text-label-upper">Price</span>
            <span className="font-ferrari text-near-black font-medium">
              {quote.amount.toString()} {quote.token}
            </span>
          </div>
          <div className="flex justify-between font-body text-caption">
            <span className="text-text-mid uppercase text-label-upper">Your Balance</span>
            <span className="font-ferrari text-near-black">
              {usdcBalance ? `${usdcBalance.formatted} USDC` : '...'}
            </span>
          </div>
          <div className="flex justify-between font-body text-caption">
            <span className="text-text-mid uppercase text-label-upper">Network</span>
            <span className="font-ferrari text-near-black">
              {quote.chainId === 31337 ? 'Anvil' : 'Polygon'}
            </span>
          </div>
        </div>

        {/* Status / Action */}
        <div className="mt-6 space-y-3">
          <TransactionStatus />
          <PayButton
            toAddress={quote.receiver}
            amount={quote.amount}
            label={`Pay ${quote.amount.toString()} ${quote.token}`}
            onSuccess={(pop) => {
              onPaid(pop);
              onClose();
            }}
          />
        </div>
      </div>
    </div>
  );
}
```

---

## 6. Routing — React Router with Role-Gated Access

```typescript
// src/lib/roles.ts
export enum Role {
  Admin = 'admin',
  University = 'university',
  Validator = 'validator',
  Student = 'student',
  Unregistered = 'unregistered',
}

export const ROLE_ROUTES: Record<Role, string[]> = {
  [Role.Admin]: ['/', '/dashboard', '/admin', '/admin/issuers', '/registry', '/profile'],
  [Role.University]: ['/', '/dashboard', '/certificate/*', '/registry', '/profile'],
  [Role.Validator]: ['/', '/verify', '/registry', '/profile'],
  [Role.Student]: ['/', '/certificate/*', '/profile'],
  [Role.Unregistered]: ['/', '/register'],
};
```

### Route Guard Component

```tsx
// src/components/layout/RouteGuard.tsx
'use client';
import { useAccount } from 'wagmi';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { useReadContract } from 'wagmi';
import { academicCertABI } from '@/lib/abis/AcademicCertification';
import { Role, ROLE_ROUTES } from '@/lib/roles';

export function RouteGuard({ children }: { children: React.ReactNode }) {
  const { address, isConnected } = useAccount();
  const pathname = usePathname();
  const router = useRouter();

  const { data: issuer } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: academicCertABI,
    functionName: 'getIssuer',
    args: [address],
  });

  // Derive role from contract state
  const role: Role = (() => {
    if (!isConnected) return Role.Unregistered;
    if (address === '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266') return Role.Admin;
    if (issuer?.isVerified && issuer.status === 0 /* Active */) return Role.University;
    // Check recipient, validator via contract queries...
    return Role.Student;
  })();

  const allowedRoutes = ROLE_ROUTES[role];

  useEffect(() => {
    if (!allowedRoutes.some((r) => pathname.startsWith(r))) {
      router.push('/');
    }
  }, [role, pathname]);

  return <>{children}</>;
}
```

### Navbar — Role-Aware Navigation

```tsx
// src/components/layout/Navbar.tsx
'use client';
import Link from 'next/link';
import { useAccount } from 'wagmi';
import { ConnectButton } from '@/components/wallet/ConnectButton';
import { NetworkSwitcher } from '@/components/wallet/NetworkSwitcher';

const NAV_ITEMS = {
  university: [
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/dashboard?tab=issue', label: 'Issue' },
    { href: '/registry', label: 'Registry' },
  ],
  validator: [
    { href: '/verify', label: 'Verify' },
    { href: '/registry', label: 'Registry' },
  ],
  student: [
    { href: '/profile', label: 'My Certificates' },
  ],
  admin: [
    { href: '/admin', label: 'Admin' },
    { href: '/admin/issuers', label: 'Issuers' },
    { href: '/registry', label: 'Registry' },
  ],
};

export function Navbar() {
  const { isConnected } = useAccount();
  // derive role from store or contract...

  return (
    <header className="bg-nero border-b border-dark-surface">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        {/* Left: Prancing Horse emblem + brand */}
        <Link href="/" className="flex items-center gap-3">
          <div className="w-10 h-10 bg-ferrari-red rounded-ferrari flex items-center justify-center">
            <span className="text-bianco font-ferrari text-subheading font-bold">PF</span>
          </div>
          <span className="font-ferrari text-nav-link text-bianco uppercase tracking-wider hidden sm:block">
            Pry-F-Eth
          </span>
        </Link>

        {/* Center: Role-aware nav links */}
        <nav className="hidden md:flex items-center gap-8">
          {isConnected && NAV_ITEMS.university.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="font-ferrari text-nav-link text-bianco uppercase tracking-[0.13px]
                         hover:text-ferrari-red transition-colors relative
                         after:absolute after:bottom-[-4px] after:left-0 after:w-0 after:h-[2px]
                         after:bg-ferrari-red after:transition-all hover:after:w-full"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Right: Wallet info */}
        <div className="flex items-center gap-4">
          <NetworkSwitcher />
          <ConnectButton />
        </div>
      </div>
    </header>
  );
}
```

---

## 7. Data Types

```typescript
// src/types/certificate.ts
export enum CertificateType {
  Diploma = 0,
  Certificate = 1,
  Badge = 2,
  Transcript = 3,
  Recognition = 4,
  Professional = 5,
}

export enum CertificateStatus {
  Valid = 0,
  Revoked = 1,
  Expired = 2,
}

export enum IssuerStatus {
  Active = 0,
  Suspended = 1,
  Revoked = 2,
}

export interface Certificate {
  id: bigint;
  certificateHash: `0x${string}`;
  issuer: `0x${string}`;
  recipient: `0x${string}`;
  certificateType: CertificateType;
  programName: string;
  issuedDate: bigint;
  expiryDate: bigint;
  status: CertificateStatus;
  metadataURI: string;
}

export interface Issuer {
  issuerAddress: `0x${string}`;
  name: string;
  country: string;
  website: string;
  registrationDate: bigint;
  status: IssuerStatus;
  isVerified: boolean;
}

export interface Revocation {
  certificateId: bigint;
  revocationDate: bigint;
  reason: string;
  revokedBy: `0x${string}`;
}
```

```typescript
// src/types/payment.ts
export interface ProofOfPayment {
  fromAddress: string;
  toAddress: string;
  chainId: string;
  txHash: string;
}

export interface x402Quote {
  amount: bigint;
  token: string;
  tokenAddress: `0x${string}`;
  receiver: `0x${string}`;
  tool: string;
  chainId: number;
  deadline: number;
  estimatedGas: number;
}

export type PaymentStep = 'idle' | 'approving' | 'paying' | 'done' | 'error';
```

---

## 8. Zustand Stores

```typescript
// src/stores/walletStore.ts
import { create } from 'zustand';

interface WalletState {
  address: `0x${string}` | null;
  chainId: number | null;
  isConnected: boolean;
  setWallet: (address: `0x${string}`, chainId: number) => void;
  disconnect: () => void;
}

export const useWalletStore = create<WalletState>((set) => ({
  address: null,
  chainId: null,
  isConnected: false,
  setWallet: (address, chainId) => set({ address, chainId, isConnected: true }),
  disconnect: () => set({ address: null, chainId: null, isConnected: false }),
}));
```

---

## 9. Package Dependencies

```json
{
  "dependencies": {
    "next": "^14.2.0",
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "wagmi": "^2.12.0",
    "viem": "^2.21.0",
    "@tanstack/react-query": "^5.60.0",
    "zustand": "^5.0.0",
    "qrcode.react": "^4.0.0",
    "@walletconnect/web3wallet": "^1.14.0"
  },
  "devDependencies": {
    "typescript": "^5.6.0",
    "tailwindcss": "^3.4.0",
    "postcss": "^8.4.0",
    "autoprefixer": "^10.4.0",
    "@types/react": "^18.3.0",
    "@types/node": "^22.0.0"
  }
}
```

---

## 10. Summary — Key Architectural Decisions

| Decision | Choice | Rationale |
|---|---|---|
| **Framework** | Next.js 14 App Router | Server components for static pages, client hooks for web3 |
| **Web3** | wagmi v2 + viem | Tree-shakeable, type-safe, React hooks out of the box |
| **State** | Zustand | Lightweight, no boilerplate, persists wallet state |
| **Styling** | TailwindCSS with Ferrari tokens | Design system enforced at config level, not runtime |
| **Payment** | x402 with Mock USDC | Approve → Transfer → prove → unlock — mirrors real-world flow |
| **Routing** | Next.js file-based + RouteGuard | Role gating at layout level, contract state as source of truth |
| **Design** | Ferrari Chiaroscuro | Dramatic black/white contrast, red as surgical accent only |
| **ABI** | Static TypeScript from forge | No runtime ABI loading, types generated at build |
