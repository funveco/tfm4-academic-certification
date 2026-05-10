# Academic Certification DApp — Frontend Design Spec

## Overview

Frontend Next.js 15 DApp for TFM 4: Certificación Académica Digital con Blockchain. Ferrari-inspired design system with chiaroscuro layout, Web3 integration via wagmi/viem + ethers.js, and x402 payment for certificate issuance.

---

## 1. Design System (Ferrari)

### 1.1 Color Palette

| Role | Hex | Usage |
|------|-----|-------|
| Ferrari Red (CTA) | `#DA291C` | Primary action buttons, "Pagar emisión" x402 CTA |
| Dark Red (hover) | `#B01E0A` | Button hover/pressed states |
| Absolute Black | `#000000` | Hero sections, cinematic backgrounds |
| Pure White | `#FFFFFF` | Editorial panels, card backgrounds |
| Dark Surface | `#303030` | Footer, secondary dark panels |
| Near Black (text) | `#181818` | Body text on light backgrounds |
| Dark Gray | `#666666` | Secondary text, subdued labels |
| Mid Gray | `#8F8F8F` | Tertiary text, metadata |
| Border Gray | `#CCCCCC` | Input borders, dividers |
| Success Green | `#03904A` | Valid certificate status |
| Warning Red | `#F13A2C` | Revoked/error status |
| Info Blue | `#4C98B9` | Informational callouts |

### 1.2 Typography

- **FerrariSans** (fallback: Arial/Helvetica): Headings, navigation, buttons
- **Body-Font** (fallback: Arial): Labels, captions, utility text — always UPPERCASE with 1px letter-spacing

| Role | Size | Weight | Letter-Spacing |
|------|------|--------|----------------|
| Section Title | 26px | 500 | normal |
| Card Heading | 24px | 400 | normal |
| Subheading | 18px | 700 | normal |
| UI Heading | 16px | 500 | 0.08px |
| Button Label | 16px | 400 | 1.28px |
| Nav Link | 13px | 600 | 0.13px |
| Label (uppercase) | 12px | 400 | 1px |
| Caption | 13px | 400 | 0.195px |

### 1.3 Component Rules

- `border-radius: 2px` on all interactive elements (buttons, inputs, cards)
- No box-shadows on cards — depth via color contrast (black/white alternation)
- Button padding: `12px 10px` (compact, precise)
- Chiaroscuro rhythm: dark section → white section → dark section → white section
- Ferrari Red appears on MAXIMUM ONE element per screen

### 1.4 Responsive Breakpoints

| Name | Width | Key Changes |
|------|-------|-------------|
| Mobile Small | ≤375px | Single-column, 12px padding, stacked |
| Mobile | 376-600px | Single-column, 16px padding |
| Tablet Small | 601-768px | 2-column grid begins |
| Tablet | 769-960px | Full 2-column, 3 carousel items |
| Desktop | 961-1280px | Full nav, 2-column editorial |
| Large Desktop | 1281-1920px | Max width, generous whitespace |

---

## 2. Folder Structure

```
web/
├── src/
│   ├── app/
│   │   ├── layout.tsx              # RootLayout + Web3Provider
│   │   ├── page.tsx                # Landing (hero negro + MetaMask)
│   │   ├── dashboard/
│   │   │   └── page.tsx            # Panel por rol
│   │   ├── issuer/
│   │   │   └── page.tsx            # Emisión de certificados
│   │   ├── verify/
│   │   │   └── page.tsx            # Verificador web
│   │   ├── student/
│   │   │   └── [address]/
│   │   │       └── page.tsx        # Portfolio + QR
│   │   └── globals.css             # Tailwind + Ferrari tokens
│   ├── components/
│   │   ├── ui/
│   │   │   ├── ButtonFerrari.tsx   # Primary/Subscribe/Ghost variants
│   │   │   ├── CardFerrari.tsx     # Editorial / Dark cinematic card
│   │   │   ├── InputFerrari.tsx    # Form input Ferrari-style
│   │   │   ├── LabelFerrari.tsx    # Body-Font uppercase label
│   │   │   └── StatusBadge.tsx     # Valid/Revoked/Expired badge
│   │   ├── layout/
│   │   │   ├── Header.tsx          # Emblema + nav + hamburguesa
│   │   │   ├── Footer.tsx          # Dark Surface footer
│   │   │   └── WalletConnect.tsx   # Botón conectar MetaMask
│   │   ├── landing/
│   │   │   ├── HeroSection.tsx     # Emblema + tagline on black
│   │   │   ├── RoleSelector.tsx    # Selección de rol post-conexión
│   │   │   └── FeaturesSection.tsx # Editorial cards on white
│   │   ├── dashboard/
│   │   │   ├── RolePanel.tsx       # Panel según rol del usuario
│   │   │   ├── StatsGrid.tsx       # KPIs del dashboard
│   │   │   └── RecentActivity.tsx  # Últimas transacciones
│   │   ├── issuer/
│   │   │   ├── DropZone.tsx        # Drag & drop JSON-LD
│   │   │   ├── CertificateForm.tsx # Formulario de emisión
│   │   │   ├── CertificatePreview.tsx # Previsualización antes de emitir
│   │   │   └── x402Payment.tsx     # Botón "Pagar emisión" x402
│   │   ├── verify/
│   │   │   ├── DropZoneVerify.tsx  # Arrastrar JSON para verificar
│   │   │   ├── HashInput.tsx       # Input de hash SHA-256
│   │   │   └── VerificationResult.tsx # ✅ ❌ ⚠️ resultado
│   │   └── student/
│   │       ├── CertificateCard.tsx # Tarjeta de certificado
│   │       ├── QRCode.tsx          # Generador de QR
│   │       └── PortfolioGrid.tsx   # Grid de certificados
│   ├── contexts/
│   │   └── Web3Context.tsx         # wagmi config + RainbowKit
│   ├── hooks/
│   │   ├── useWallet.ts            # Conexión/desconexión MetaMask
│   │   ├── useCertificate.ts       # CRUD certificados on-chain
│   │   └── useVerify.ts            # Lógica de verificación
│   ├── lib/
│   │   ├── web3.ts                 # ethers.js service layer
│   │   ├── ipfs.ts                 # IPFS storage for JSON-LD
│   │   ├── x402.ts                 # x402 payment client
│   │   └── qrcode.ts               # QR generation utility
│   └── contracts/
│       ├── config.ts               # Contract address + ABI
│       └── abi.ts                  # ABI del AcademicCertification
├── tailwind.config.ts
├── next.config.ts
└── package.json
```

---

## 3. Page-by-Page Design

### 3.1 `/` — Landing Page

**Layout:** Full-screen Absolute Black (`#000000`) hero.

- **Above fold:** Prancing Horse-style emblem (graduation cap + blockchain icon) centered vertically and horizontally. Below: "Certificación Académica Digital" in FerrariSans 26px/500 white. Below: Body-Font uppercase label 12px/1px in Mid Gray `#969696`.
- **CTA:** Ghost Button (transparent bg, white border, 2px radius) — "Conectar MetaMask"
- **After connection, no role:** Slide-in white editorial panel with RoleSelector (University / Validator / Client)
- **After connection, pending:** Status message "Solicitud pendiente de aprobación"
- **After connection, approved:** Redirect to /dashboard

**State machine:** disconnected → connected/no-role → pending → approved → /dashboard

### 3.2 `/dashboard` — Role-Based Dashboard

**Layout:** Editorial white section header with stats, dark section for activity.

- **University:** Total certificates issued, recent issuances, "Emitir nuevo certificado" CTA (Ferrari Red)
- **Validator:** Pending verifications count, recent validations
- **Client:** Own certificates count, "Verificar certificado" quick-action
- **StatsGrid:** 2-4 KPI cards on white, no shadows, 2px radius
- **RecentActivity:** Timeline-style list on Dark Surface `#303030`

### 3.3 `/issuer` — Certificate Issuance

**Layout:** Split chiaroscuro — dark hero top, white form below.

- **DropZone:** Dashed border `#CCCCCC`, drag JSON-LD file or click to upload. Shows filename + hash preview on drop.
- **CertificateForm:** Fallback when no JSON dropped. Fields: Student Address, Program Name, Certificate Type (select), Expiry Date, Metadata URI. All inputs Ferrari-style (transparent bg on dark, near-black text on white, 2px radius).
- **CertificatePreview:** Editorial card showing rendered certificate before emission.
- **x402Payment:** Ferrari Red `#DA291C` button "Pagar emisión" — triggers x402 payment transaction. Disabled until form is valid.

**Flow:** Fill form / drop JSON → Preview → Pay x402 → Transaction sent → Success modal with certificate ID + hash

### 3.4 `/verify` — Web Verifier

**Layout:** Dark cinematic section top, white result panel below.

- **DropZoneVerify:** Drag JSON certificate file, or use HashInput.
- **HashInput:** Text input for SHA-256 hash, with "Verificar" Ferrari Red CTA button.
- **VerificationResult:** Three states:
  - ✅ Valid: Green `#03904A` badge, show issuer, recipient, date, hash, block info
  - ❌ Not found: Red `#F13A2C` badge, "Certificado no encontrado en blockchain"
  - ⚠️ Revoked: Warning Red `#F13A2C` badge, show revocation reason + date

### 3.5 `/student/[address]` — Student Portfolio

**Layout:** Black hero with student address + QR, then white grid of certificates.

- **Header:** Student address truncated (0x...), QR code (downloadable), certificate count
- **PortfolioGrid:** 2-3 column responsive grid of CertificateCards
- **CertificateCard:** Editorial card — white bg, no shadow, 2px radius. Shows: program name, issuer, date, type badge, status indicator (green dot = valid, red = revoked). Click to expand full details.

---

## 4. Web3 Integration Architecture

### 4.1 Stack

- **wagmi + viem:** React hooks for wallet connection, contract reads/writes, chain state
- **RainbowKit:** Wallet connect UI (MetaMask, WalletConnect, Coinbase)
- **ethers.js:** Fallback service layer for complex transactions, x402 payment encoding
- **Contract:** AcademicCertification on Anvil (31337) / Polygon

### 4.2 Web3Context

```typescript
// Provides: account, chainId, isConnected, isCorrectChain
// Persists: last connected account in localStorage
// Events: accountsChanged, chainChanged, disconnect
// Auto-reconnect: on page load if localStorage has saved account
```

### 4.3 Smart Contract Interaction

Contract: `AcademicCertification.sol` at `0x...` (configurable)

| Function | Hook/Method | UI Trigger |
|----------|-------------|------------|
| `registerIssuer` | `useWallet.register()` | RoleSelector |
| `issueCertificate` | `useCertificate.issue()` | x402Payment after form |
| `verifyCertificate` | `useVerify.verify()` | VerificationResult |
| `revokeCertificate` | `useCertificate.revoke()` | Admin panel |
| `getRecipientCertificates` | `useCertificate.getPortfolio()` | PortfolioGrid |
| `getCertificate` | `useCertificate.getById()` | CertificateCard |

### 4.4 x402 Payment Integration

- **x402 module** (`lib/x402.ts`): Creates payment transactions with ERC-20 transfer encoding
- **Flow:** User fills form → clicks "Pagar emisión" → MetaMask prompts ERC-20 approval → signature sent → certificate issuance transaction → confirmation
- **Error handling:** Insufficient balance, transaction rejected, network error

---

## 5. Data Flow

### 5.1 Issue Certificate Flow

```
[Form/DropZone] → generate JSON-LD → hash SHA-256
→ [x402 Button] → pay fee → MetaMask confirm
→ [issueCertificate()] → contract write → tx receipt
→ [IPFS] → upload JSON-LD → get metadataURI
→ [Success UI] → show certificateId + hash + QR
```

### 5.2 Verify Certificate Flow

```
[DropZone/HashInput] → get JSON or hash
→ if JSON: recalculate SHA-256
→ [verifyCertificate(hash)] → contract read
→ if found + valid: ✅ show details
→ if found + revoked: ⚠️ show revocation
→ if not found: ❌ show error
```

---

## 6. tailwind.config.ts (Ferrari Theme)

Core tokens mapped directly to the Ferrari color system as CSS custom properties in `globals.css`, with Tailwind extending those values.

```typescript
// Key extensions:
// colors: ferrari-red, absolute-black, pure-white, dark-surface, etc.
// borderRadius: DEFAULT '2px'
// fontFamily: ferrari: ['Arial', 'Helvetica', 'sans-serif']
// letterSpacing: ferrari-label: '1px'
// animation: none (depth via contrast, not motion)
```

---

## 7. Component Interaction Rules

- **ButtonFerrari**: 3 variants — `primary` (white bg, black text), `subscribe` (Ferrari Red bg, white text), `ghost` (transparent, white border). All 2px radius, padding `12px 10px`.
- **CardFerrari**: 2 variants — `editorial` (white bg, no shadow, 2px radius), `cinematic` (black bg, full-bleed).
- **LabelFerrari**: Body-Font uppercase, 12px, 1px letter-spacing — used for ALL category tags and metadata labels.
- **StatusBadge**: Green (`#03904A`), Red (`#F13A2C`), Blue (`#4C98B9`) — never uses Ferrari Red.

---

## 8. Testing Strategy

- **Component tests**: Vitest + React Testing Library for UI components
- **Hook tests**: wagmi/viem mock providers for Web3 hooks
- **Integration**: Playwright for full flow (connect → issue → verify)
- **Mobile**: Same breakpoints as DISIGN.md (375px to 1920px), test via Chromium emulation
