const defaultUsdcAddress = '0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512' as const;

export const CHAIN = {
  rpcUrl: process.env.RPC_URL || 'http://localhost:8545',
  chainId: parseInt(process.env.CHAIN_ID || "31337", 10),
  usdcAddress: (process.env.USDC_ADDRESS || process.env.MOCK_USDC_ADDRESS || defaultUsdcAddress) as `0x${string}`,
  universityAddress: (process.env.UNIVERSITY_ADDRESS || '0x70997970C51812dc3A010C7d01b50e0d17dc79C8') as `0x${string}`,
  validatorAddress: (process.env.VALIDATOR_ADDRESS || '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC') as `0x${string}`,
} as const;
