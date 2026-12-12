"use client";

import React, {
    createContext,
    useContext,
    useState,
    useEffect,
    useMemo,
} from "react";
import {
    ConnectionProvider,
    WalletProvider,
} from "@solana/wallet-adapter-react";
import { WalletModalProvider } from "@solana/wallet-adapter-react-ui";
import {
    PhantomWalletAdapter,
    SolflareWalletAdapter,
} from "@solana/wallet-adapter-wallets";
import { clusterApiUrl } from "@solana/web3.js";
import "@solana/wallet-adapter-react-ui/styles.css";

export type SolanaNetwork = "mainnet-beta" | "devnet";

interface NetworkContextType {
    network: SolanaNetwork;
    setNetwork: (net: SolanaNetwork) => void;
    toggleNetwork: () => void;
}

const NetworkContext = createContext<NetworkContextType>({
    network: "mainnet-beta",
    setNetwork: () => { },
    toggleNetwork: () => { },
});

export function useNetwork() {
    return useContext(NetworkContext);
}

export function WalletContextProvider({
    children,
}: {
    children: React.ReactNode;
}) {
    const [network, setNetworkState] = useState<SolanaNetwork>("mainnet-beta");

    // Load saved network preference on mount
    useEffect(() => {
        const saved = window.localStorage.getItem("radiant_carbon_network");
        if (saved === "devnet" || saved === "mainnet-beta") {
            setNetworkState(saved);
        }
    }, []);

    const setNetwork = (net: SolanaNetwork) => {
        setNetworkState(net);
        window.localStorage.setItem("radiant_carbon_network", net);
    };

    const toggleNetwork = () => {
        setNetwork(network === "mainnet-beta" ? "devnet" : "mainnet-beta");
    };

    // Dynamically switch RPC endpoint when network changes
    const endpoint = useMemo(() => {
        if (network === "devnet") {
            return (
                process.env.NEXT_PUBLIC_DEVNET_RPC_URL || clusterApiUrl("devnet")
            );
        }
        return (
            process.env.NEXT_PUBLIC_RPC_URL || clusterApiUrl("mainnet-beta")
        );
    }, [network]);

    const wallets = useMemo(
        () => [new PhantomWalletAdapter(), new SolflareWalletAdapter()],
        []
    );

    return (
        <NetworkContext.Provider value={{ network, setNetwork, toggleNetwork }}>
            <ConnectionProvider endpoint={endpoint}>
                <WalletProvider wallets={wallets} autoConnect>
                    <WalletModalProvider>{children}</WalletModalProvider>
                </WalletProvider>
            </ConnectionProvider>
        </NetworkContext.Provider>
    );
}

export default WalletContextProvider;
