'use client';

import { PayButton } from '../../components/PayButton';
import type { ProofOfPayment } from '../../lib/x402ClientExecutor';

export default function IssuePage() {
  const handlePaymentSuccess = async (pop: ProofOfPayment) => {
    const res = await fetch('/api/certificates/issue', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-proof-of-payment': JSON.stringify(pop),
      },
      body: JSON.stringify({
        recipient: pop.fromAddress,
        certificateHash: '0x' + 'a'.repeat(64),
        programName: 'Master in Blockchain',
      }),
    });
    const data = await res.json();
    console.log('Certificate issued:', data);
  };

  return (
    <div className="max-w-md mx-auto p-8">
      <h1 className="text-2xl font-bold mb-6">Issue Certificate</h1>
      <PayButton
        toAddress="0x70997970C51812dc3A010C7d01b50e0d17dc79C8"
        amount={10_000_000n}
        label="Certificate Issuance"
        onSuccess={handlePaymentSuccess}
      />
    </div>
  );
}
