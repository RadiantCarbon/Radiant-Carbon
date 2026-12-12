import { PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';

export const SOL_PRICING = {
  CREATE_TOKEN: 0.25,         // Base cost to create a token
  REVOKE_MINT: 0.1,           // At creation & in admin dashboard
  REVOKE_FREEZE: 0.1,         // At creation & in admin dashboard
  REVOKE_UPDATE: 0.1,         // At creation & in admin dashboard (make immutable)
  MINT_MORE_SUPPLY: 0.1,      // Admin dashboard only
  UPDATE_METADATA: 0.1,       // Admin dashboard metadata edits
} as const;

// Helper to convert SOL to lamports safely without floating-point bugs
export function solToLamports(solAmount: number): number {
  return Math.round(solAmount * LAMPORTS_PER_SOL);
}

// Loads your 4 Hot Treasury wallets from .env.local / Vercel
export function getRandomTreasuryWallet(): PublicKey {
  const wallets = [
    process.env.NEXT_PUBLIC_TREASURY_1,
    process.env.NEXT_PUBLIC_TREASURY_2,
    process.env.NEXT_PUBLIC_TREASURY_3,
    process.env.NEXT_PUBLIC_TREASURY_4,
  ].filter((addr): addr is string => Boolean(addr && addr.trim().length > 0));

  if (wallets.length === 0) {
    throw new Error('Treasury wallets are not configured in environment variables.');
  }

  const randomIndex = Math.floor(Math.random() * wallets.length);
  return new PublicKey(wallets[randomIndex]);
}
