'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Flame, Home, Rocket, ShieldCheck, ArrowLeftRight } from 'lucide-react';

const WalletMultiButton = dynamic(
    async () => (await import('@solana/wallet-adapter-react-ui')).WalletMultiButton,
    { ssr: false }
);

export const Navbar = () => {
    const pathname = usePathname();
    const defaultNetwork = process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet';
    const [network, setNetwork] = useState<string>(defaultNetwork);

    useEffect(() => {
        const saved = localStorage.getItem('solana_network');
        if (saved === 'mainnet-beta' || saved === 'devnet') {
            setNetwork(saved);
        }
    }, []);

    const isMainnet = network === 'mainnet-beta';

    const handleToggleNetwork = () => {
        const nextNetwork = isMainnet ? 'devnet' : 'mainnet-beta';
        setNetwork(nextNetwork);
        localStorage.setItem('solana_network', nextNetwork);

        // Notify your Wallet/Connection Provider if it listens for network changes
        window.dispatchEvent(
            new CustomEvent('solana-network-change', { detail: nextNetwork })
        );

        // Reload ensures ConnectionProvider re-initializes with the new RPC endpoint
        window.location.reload();
    };

    const tabs = [
        { label: 'HOME', href: '/', icon: Home, active: pathname === '/' },
        { label: 'TOKEN CREATOR', href: '/create', icon: Rocket, active: pathname === '/create' },
        {
            label: 'TOKEN CENTER',
            href: '/admin',
            icon: ShieldCheck,
            active: pathname.startsWith('/admin'),
        },
    ];

    return (
        <header className= "sticky top-0 z-50 border-b border-purple-900/40 bg-[#05030a]/85 backdrop-blur-xl" >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6" >
        {/* Brand Identity */ }
            < Link href = "/" className = "flex items-center gap-3 group" >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-purple-500/40 bg-gradient-to-br from-purple-600/30 to-black text-purple-400 shadow-[0_0_20px_rgba(168,85,247,0.3)] transition group-hover:border-purple-400 group-hover:shadow-[0_0_28px_rgba(168,85,247,0.5)]" >
                    <Flame className="h-5 w-5" />
                        </div>
                        < div className = "flex flex-col" >
                            <span className="font-mono text-base font-extrabold tracking-widest text-white" >
                                RADIANT < span className = "text-purple-400" > CARBON </span>
                                    </span>
                                    < span className = "font-mono text-[10px] uppercase tracking-widest text-purple-300/50" >
                                        SPL Token HUB
                                            </span>
                                            </div>
                                            </Link>

    {/* 3 Clickable Navigation Tabs */ }
    <nav className="flex items-center gap-1.5 rounded-xl border border-purple-900/50 bg-[#0b0716]/90 p-1 shadow-inner" >
    {
        tabs.map((tab) => {
            const Icon = tab.icon;
            return (
                <Link
                key= { tab.href }
            href = { tab.href }
            className = {
                tab.active
                    ? 'flex items-center gap-2 rounded-lg px-4 py-2 font-mono text-xs font-bold tracking-wide transition-all bg-gradient-to-r from-purple-600/30 to-violet-600/20 text-purple-200 border border-purple-500/50 shadow-[0_0_15px_rgba(168,85,247,0.25)]'
                    : 'flex items-center gap-2 rounded-lg px-4 py-2 font-mono text-xs font-bold tracking-wide transition-all text-zinc-400 hover:bg-purple-950/40 hover:text-purple-200'
            }
                >
                <Icon className={ tab.active ? 'h-3.5 w-3.5 text-purple-400' : 'h-3.5 w-3.5' } />
                    < span className = "hidden sm:inline" > { tab.label } </span>
                        </Link>
            );
    })
}
</nav>

{/* Clickable Network Toggle + Wallet Button */ }
<div className="flex items-center gap-3" >
    <button
            type="button"
onClick = { handleToggleNetwork }
title = {`Switch to ${isMainnet ? 'Devnet' : 'Mainnet'}`}
className = {
    isMainnet
    ? 'hidden md:flex items-center gap-2 rounded-full border border-purple-500/40 bg-purple-950/50 px-3 py-1.5 font-mono text-[11px] font-bold uppercase text-purple-300 transition hover:border-purple-400 hover:bg-purple-900/60 cursor-pointer'
        : 'hidden md:flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-950/30 px-3 py-1.5 font-mono text-[11px] font-bold uppercase text-amber-400 transition hover:border-amber-400 hover:bg-amber-900/40 cursor-pointer'
}
    >
    <span
              className={
    isMainnet
        ? 'h-2 w-2 rounded-full animate-pulse bg-purple-400'
        : 'h-2 w-2 rounded-full animate-pulse bg-amber-400'
}
            />
    < span > { isMainnet? 'Mainnet': 'Devnet' } </span>
    < ArrowLeftRight className = "h-3 w-3 opacity-60" />
        </button>

        < WalletMultiButton className = "!bg-gradient-to-r !from-purple-600 !to-violet-600 hover:!from-purple-500 hover:!to-violet-500 !text-white !border !border-purple-400/30 !font-mono !text-xs !font-bold !rounded-xl !h-10 !px-4 !shadow-[0_0_20px_rgba(147,51,234,0.35)] !transition" />
            </div>
            </div>
            </header>
  );
};
