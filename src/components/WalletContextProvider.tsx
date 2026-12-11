'use client';

import React, { FC, ReactNode, useMemo } from 'react';
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import { PhantomWalletAdapter, SolflareWalletAdapter } from '@solana/wallet-adapter-wallets';

// Default Solana wallet modal styles
import '@solana/wallet-adapter-react-ui/styles.css';

export const WalletContextProvider: FC<{ children: ReactNode }> = ({ children }) => {
    const network = process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet';

    const endpoint = useMemo(() => {
        if (network === 'mainnet-beta' && process.env.NEXT_PUBLIC_MAINNET_RPC) {
            return process.env.NEXT_PUBLIC_MAINNET_RPC;
        }
        return process.env.NEXT_PUBLIC_DEVNET_RPC || 'https://solana.com';
    }, [network]);

    const wallets = useMemo(
        () => [new PhantomWalletAdapter(), new SolflareWalletAdapter()],
        []
    );

    return (
        <ConnectionProvider endpoint= { endpoint } >
        <WalletProvider wallets={ wallets } autoConnect >
            <WalletModalProvider>{ children } </WalletModalProvider>
            </WalletProvider>
            </ConnectionProvider>
  );
};
