'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Terminal, ShieldCheck, Cpu } from 'lucide-react';

// Dynamically import WalletMultiButton with ssr: false to prevent hydration errors
const WalletMultiButton = dynamic(
    async () => (await import('@solana/wallet-adapter-react-ui')).WalletMultiButton,
    { ssr: false }
);

export const Navbar = () => {
    const pathname = usePathname();
    const network = process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet';
    const isMainnet = network === 'mainnet-beta';

    return (
        <header className= "sticky top-0 z-50 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md" >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6" >
        {/* Brand Logo */ }
            < Link href = "/" className = "flex items-center gap-2.5 group" >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.2)] transition group-hover:border-emerald-400" >
                    <Terminal className="h-5 w-5" />
                        </div>
                        < div className = "flex flex-col" >
                            <span className="font-mono text-base font-bold tracking-wider text-zinc-100" >
                                SOL < span className = "text-emerald-400" > FORGE </span>
                                    </span>
                                    < span className = "font-mono text-[10px] uppercase tracking-widest text-zinc-500" >
                                        SPL Token Console
                                            </span>
                                            </div>
                                            </Link>

    {/* Center Navigation Links */ }
    <nav className="hidden md:flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/70 p-1" >
        <Link
            href="/"
    className = {`flex items-center gap-2 rounded-lg px-4 py-2 font-mono text-xs font-semibold transition ${pathname === '/'
            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
            : 'text-zinc-400 hover:text-zinc-100'
        }`
}
          >
    <Cpu className="h-4 w-4" />
        TOKEN FORGE
            </Link>
            < Link
href = "/admin"
className = {`flex items-center gap-2 rounded-lg px-4 py-2 font-mono text-xs font-semibold transition ${pathname.startsWith('/admin')
        ? 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/30'
        : 'text-zinc-400 hover:text-zinc-100'
    }`}
          >
    <ShieldCheck className="h-4 w-4" />
        COMMAND CENTER
            </Link>
            </nav>

{/* Right Controls: Network Badge + Wallet Connect */ }
<div className="flex items-center gap-3" >
    <div
            className={
    `hidden sm:flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-semibold uppercase ${isMainnet
        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
        : 'border-amber-500/40 bg-amber-500/10 text-amber-400'
    }`
}
          >
    <span
              className={
    `h-2 w-2 rounded-full animate-pulse ${isMainnet ? 'bg-emerald-400' : 'bg-amber-400'
    }`
}
            />
{ isMainnet ? 'Mainnet' : 'Devnet' }
</div>

    < WalletMultiButton className = "!bg-emerald-500 hover:!bg-emerald-400 !text-zinc-950 !font-mono !text-xs !font-bold !rounded-lg !h-10 !px-4 !transition" />
        </div>
        </div>
        </header>
  );
};
