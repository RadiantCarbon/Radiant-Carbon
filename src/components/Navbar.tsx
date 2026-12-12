'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Flame, Home, Rocket, ShieldCheck } from 'lucide-react';

const WalletMultiButton = dynamic(
    async () => (await import('@solana/wallet-adapter-react-ui')).WalletMultiButton,
    { ssr: false }
);

export const Navbar = () => {
    const pathname = usePathname();
    const network = process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet';
    const isMainnet = network === 'mainnet-beta';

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
                                SOL < span className = "text-purple-400" > FORGE </span>
                                    </span>
                                    < span className = "font-mono text-[10px] uppercase tracking-widest text-purple-300/50" >
                                        Obsidian Token OS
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
                className = {`flex items-center gap-2 rounded-lg px-4 py-2 font-mono text-xs font-bold tracking-wide transition-all ${tab.active
                        ? 'bg-gradient-to-r from-purple-600/30 to-violet-600/20 text-purple-200 border border-purple-500/50 shadow-[0_0_15px_rgba(168,85,247,0.25)]'
                        : 'text-zinc-400 hover:bg-purple-950/40 hover:text-purple-200'
                    }`
            }
              >
                <Icon className={`h-3.5 w-3.5 ${tab.active ? 'text-purple-400' : ''}`} />
        <span className="hidden sm:inline" > { tab.label } </span>
            </Link>
            );
          })}
</nav>

{/* Network Indicator + Wallet Button */ }
<div className="flex items-center gap-3" >
    <div
            className={
    `hidden md:flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[11px] font-bold uppercase ${isMainnet
        ? 'border-purple-500/40 bg-purple-950/50 text-purple-300'
        : 'border-amber-500/40 bg-amber-950/30 text-amber-400'
    }`
}
          >
    <span
              className={
    `h-2 w-2 rounded-full animate-pulse ${isMainnet ? 'bg-purple-400' : 'bg-amber-400'
    }`
}
            />
{ isMainnet ? 'Mainnet' : 'Devnet' }
</div>

    < WalletMultiButton className = "!bg-gradient-to-r !from-purple-600 !to-violet-600 hover:!from-purple-500 hover:!to-violet-500 !text-white !border !border-purple-400/30 !font-mono !text-xs !font-bold !rounded-xl !h-10 !px-4 !shadow-[0_0_20px_rgba(147,51,234,0.35)] !transition" />
        </div>
        </div>
        </header>
  );
};
