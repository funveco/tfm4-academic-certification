'use client';

import { useState } from 'react';
import { x402ClientExecutor, type ProofOfPayment } from '../lib/x402ClientExecutor';

interface PayButtonProps {
  toAddress: `0x${string}`;
  amount: bigint;
  label: string;
  feeLabel?: string;
  onSuccess: (pop: ProofOfPayment) => void;
  onError?: (err: Error) => void;
}

export function PayButton({
  toAddress,
  amount,
  label,
  feeLabel,
  onSuccess,
  onError,
}: PayButtonProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);

  const handlePay = async () => {
    setLoading(true);
    setError(null);
    try {
      const executor = new x402ClientExecutor();
      await executor.connect();
      const pop = await executor.sendPayment(toAddress, amount);
      setTxHash(pop.txHash);
      onSuccess(pop);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Payment failed';
      setError(message);
      onError?.(err instanceof Error ? err : new Error(message));
    } finally {
      setLoading(false);
    }
  };

  const displayAmount = feeLabel || `${(Number(amount) / 1_000_000).toFixed(0)} USDC`;

  return (
    <div className="space-y-3">
      <button
        onClick={handlePay}
        disabled={loading}
        className="w-full bg-[#DA291C] text-white px-6 py-3 rounded-[2px] font-medium
                   hover:bg-[#B82215] transition-colors disabled:opacity-50
                   disabled:cursor-not-allowed text-sm tracking-wider uppercase"
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <span className="animate-pulse">Processing payment...</span>
          </span>
        ) : (
          `Pay ${label} — ${displayAmount}`
        )}
      </button>

      {txHash && (
        <p className="text-xs text-green-600 break-all">
          Paid ✓ tx: {txHash.slice(0, 10)}...{txHash.slice(-8)}
        </p>
      )}

      {error && (
        <p className="text-xs text-[#DA291C]">{error}</p>
      )}
    </div>
  );
}
