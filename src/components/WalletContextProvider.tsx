'use client';

import React, { FC, ReactNode, useMemo, useState, useEffect } from 'react';
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import { PhantomWalletAdapter, SolflareWalletAdapter } from '@solana/wallet-adapter-wallets';

// Default Solana wallet modal styles
import '@solana/wallet-adapter-react-ui/styles.css';

export const WalletContextProvider: FC<{ children: ReactNode }> = ({ children }) => {
    const defaultNetwork = process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet';
    const [network, setNetwork] = useState<string>(defaultNetwork);

    useEffect(() => {
        const saved = localStorage.getItem('solana_network');
        if (saved === 'mainnet-beta' || saved === 'devnet') {
            setNetwork(saved);
        }

        const handleNetworkChange = (e: Event) => {
            const customEvent = e as CustomEvent<string>;
            if (customEvent.detail === 'mainnet-beta' || customEvent.detail === 'devnet') {
                setNetwork(customEvent.detail);
            }
        };

        window.addEventListener('solana-network-change', handleNetworkChange);
        return () => window.removeEventListener('solana-network-change', handleNetworkChange);
    }, []);

    const endpoint = useMemo(() => {
        if (network === 'mainnet-beta') {
            return process.env.NEXT_PUBLIC_MAINNET_RPC || 'https://solana.com';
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
