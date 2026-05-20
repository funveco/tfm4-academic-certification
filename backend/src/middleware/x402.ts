import { Request, Response, NextFunction } from 'express';
import { createPublicClient, http, parseAbiItem, decodeEventLog, getAddress, isAddress } from 'viem';
import { localhost } from 'viem/chains';
import { CHAIN } from '../config/chain';

const ERC20_TRANSFER_EVENT = parseAbiItem(
  'event Transfer(address indexed from, address indexed to, uint256 value)'
);

export interface ProofOfPayment {
  fromAddress: `0x${string}`;
  toAddress: `0x${string}`;
  chainId: string;
  txHash: `0x${string}`;
}

export interface x402Config {
  receiverAddress: `0x${string}`;
  expectedAmount: bigint;
  tokenAddress: `0x${string}`;
}

export class x402Error extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public x402?: { token: string; amount: string; receiver: string; chainId: number }
  ) {
    super(message);
  }
}

const spentTxHashes = new Set<string>();

export function x402Guard(config: x402Config) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const header = req.headers['x-proof-of-payment'];
      if (!header) {
        throw new x402Error(402, 'Payment Required. Send USDC to receiver address.', {
          token: config.tokenAddress,
          amount: config.expectedAmount.toString(),
          receiver: config.receiverAddress,
          chainId: CHAIN.chainId,
        });
      }

      let pop: ProofOfPayment;
      try {
        pop = JSON.parse(typeof header === 'string' ? header : header[0]);
      } catch {
        throw new x402Error(400, 'Invalid x-proof-of-payment header — must be valid JSON');
      }

      if (
        !pop.fromAddress ||
        !pop.toAddress ||
        !pop.chainId ||
        !pop.txHash
      ) {
        throw new x402Error(400, 'Malformed proofOfPayment — missing required fields');
      }

      if (!isAddress(pop.fromAddress, { strict: true })) {
        throw new x402Error(400, 'Invalid fromAddress — bad checksum or invalid format');
      }
      if (!isAddress(pop.toAddress, { strict: true })) {
        throw new x402Error(400, 'Invalid toAddress — bad checksum or invalid format');
      }

      let popToNormalized: `0x${string}`;
      let receiverNormalized: `0x${string}`;
      try {
        popToNormalized = getAddress(pop.toAddress);
        receiverNormalized = getAddress(config.receiverAddress);
      } catch {
        throw new x402Error(400, 'Invalid address format');
      }

      if (popToNormalized !== receiverNormalized) {
        throw new x402Error(402, 'Payment sent to wrong address');
      }

      if (pop.chainId !== String(CHAIN.chainId)) {
        throw new x402Error(402, 'Payment chain ID mismatch');
      }

      if (spentTxHashes.has(pop.txHash.toLowerCase())) {
        throw new x402Error(402, 'Payment already spent (reuse detected)');
      }

      const client = createPublicClient({
        chain: localhost,
        transport: http(CHAIN.rpcUrl),
      });

      const receipt = await client.getTransactionReceipt({ hash: pop.txHash });
      if (!receipt || receipt.status !== 'success') {
        throw new x402Error(402, 'Transaction reverted or not found');
      }

      let paid = false;
      let tokenNormalized: `0x${string}`;
      let fromNormalized: `0x${string}`;
      try {
        tokenNormalized = getAddress(config.tokenAddress);
        fromNormalized = getAddress(pop.fromAddress);
      } catch {
        throw new x402Error(400, 'Invalid token or from address');
      }

      for (const log of receipt.logs) {
        let logAddressNormalized: `0x${string}`;
        try {
          logAddressNormalized = getAddress(log.address);
        } catch {
          continue;
        }
        if (logAddressNormalized !== tokenNormalized) continue;
        try {
          const decoded = decodeEventLog({
            abi: [ERC20_TRANSFER_EVENT],
            data: log.data,
            topics: log.topics,
          });
          let decodedFromNormalized: `0x${string}`;
          let decodedToNormalized: `0x${string}`;
          try {
            decodedFromNormalized = getAddress(decoded.args.from);
            decodedToNormalized = getAddress(decoded.args.to);
          } catch {
            continue;
          }
          if (
            decodedFromNormalized === fromNormalized &&
            decodedToNormalized === popToNormalized &&
            decoded.args.value >= config.expectedAmount
          ) {
            paid = true;
            break;
          }
        } catch {
          continue;
        }
      }

      if (!paid) {
        throw new x402Error(402, 'Payment insufficient or not found');
      }

      spentTxHashes.add(pop.txHash.toLowerCase());
      (req as any).proofOfPayment = pop;
      next();
    } catch (err) {
      if (err instanceof x402Error) {
        return res.status(err.statusCode).json({
          error: err.message,
          ...(err.x402 ? { x402: err.x402 } : {}),
        });
      }
      console.error('x402 middleware error:', err);
      return res.status(500).json({ error: 'Payment verification server error' });
    }
  };
}
