import { createWalletClient, custom, http, parseAbi, type Hash } from 'viem';
import { localhost } from 'viem/chains';

const USDC_ABI = parseAbi([
  'function approve(address spender, uint256 amount) returns (bool)',
  'function transfer(address to, uint256 amount) returns (bool)',
  'function balanceOf(address owner) view returns (uint256)',
]);

const USDC_ADDRESS = ((process.env.NEXT_PUBLIC_USDC_ADDRESS as string | undefined) ||
  '0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512') as `0x${string}`;

export interface ProofOfPayment {
  fromAddress: `0x${string}`;
  toAddress: `0x${string}`;
  chainId: string;
  txHash: `0x${string}`;
}

export class x402ClientExecutor {
  private walletClient: ReturnType<typeof createWalletClient>;
  private account: `0x${string}`;

  constructor() {
    if (typeof window === 'undefined' || !(window as any).ethereum) {
      throw new Error('MetaMask not detected');
    }
    this.walletClient = createWalletClient({
      chain: localhost,
      transport: custom((window as any).ethereum),
    });
    this.account = '0x' as `0x${string}`;
  }

  async connect(): Promise<`0x${string}`> {
    const [address] = await this.walletClient.requestAddresses();
    this.account = address;
    return address;
  }

  async getBalance(address?: `0x${string}`): Promise<bigint> {
    const target = address || this.account;
    const publicClient = await this.getPublicClient();
    return publicClient.readContract({
      address: USDC_ADDRESS,
      abi: USDC_ABI,
      functionName: 'balanceOf',
      args: [target],
    }) as Promise<bigint>;
  }

  async sendPayment(
    toAddress: `0x${string}`,
    amount: bigint
  ): Promise<ProofOfPayment> {
    if (this.account === '0x') {
      await this.connect();
    }

    const chainId = await this.walletClient.getChainId();

    // Step 1: Approve USDC spend
    const approveHash = await this.walletClient.writeContract({
      address: USDC_ADDRESS,
      abi: USDC_ABI,
      functionName: 'approve',
      args: [toAddress, amount],
      account: this.account,
      chain: null,
    });

    await this.waitForTx(approveHash);

    // Step 2: Transfer USDC
    const transferHash = await this.walletClient.writeContract({
      address: USDC_ADDRESS,
      abi: USDC_ABI,
      functionName: 'transfer',
      args: [toAddress, amount],
      account: this.account,
      chain: null,
    });

    await this.waitForTx(transferHash);

    return {
      fromAddress: this.account,
      toAddress,
      chainId: String(chainId),
      txHash: transferHash,
    };
  }

  private async waitForTx(hash: Hash): Promise<void> {
    const publicClient = await this.getPublicClient();
    await publicClient.waitForTransactionReceipt({ hash });
  }

  private async getPublicClient() {
    const { createPublicClient } = await import('viem');
    return createPublicClient({
      chain: localhost,
      transport: http('http://localhost:8545'),
    });
  }
}
