"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { Terminal, Activity, Rocket, ShieldCheck } from "lucide-react";

const NAV_ITEMS = [
    { name: "Home", href: "/", icon: Terminal },
    { name: "Market", href: "/market", icon: Activity },
    { name: "Token Creator", href: "/create", icon: Rocket },
    { name: "Token Center", href: "/manage", icon: ShieldCheck },
];

export function Navbar() {
    const pathname = usePathname();

    return (
        <header className="sticky top-0 z-50 border-b border-purple-950/50 bg-[#05030a]/90 backdrop-blur-md">
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                {/* Brand Logo: Radiant Carbon */}
                <Link href="/" className="flex items-center gap-3 group">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-purple-500/30 bg-purple-500/10 text-purple-400 transition-colors group-hover:border-purple-400/50 group-hover:bg-purple-500/20">
                        <Terminal className="h-5 w-5" />
                    </div>
                    <div className="flex flex-col">
                        <span className="text-base font-bold tracking-tight text-zinc-100">
                            Radiant <span className="text-purple-400">Carbon</span>
                        </span>
                        <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                            SPL TOKEN PROTOCOL
                        </span>
                    </div>
                </Link>

                {/* Center Navigation Tabs: Home | Market | Token Creator | Token Center */}
                <nav className="hidden md:flex items-center gap-1 rounded-xl border border-purple-950/60 bg-zinc-900/40 p-1">
                    {NAV_ITEMS.map((item) => {
                        const Icon = item.icon;
                        const isActive =
                            item.href === "/"
                                ? pathname === "/"
                                : pathname.startsWith(item.href);

                        const linkClass = isActive
                            ? "flex items-center gap-2 rounded-lg border border-purple-500/30 bg-purple-500/15 px-3.5 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-purple-300 shadow-[0_0_15px_rgba(168,85,247,0.12)] transition-all"
                            : "flex items-center gap-2 rounded-lg border border-transparent px-3.5 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-zinc-400 transition-all hover:bg-purple-950/30 hover:text-zinc-200";

                        return (
                            <Link key={item.name} href={item.href} className={linkClass}>
                                <Icon className="h-3.5 w-3.5" />
                                {item.name}
                            </Link>
                        );
                    })}
                </nav>

                {/* Right Action: Network Pill + Purple Wallet Button */}
                <div className="flex items-center gap-3">
                    <span className="hidden lg:inline-flex items-center gap-1.5 rounded-full border border-purple-500/30 bg-purple-500/10 px-2.5 py-1 font-mono text-[11px] font-medium text-purple-300">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-purple-400" />
                        SOLANA
                    </span>
                    <WalletMultiButton className="!h-9 !rounded-lg !border !border-purple-500/40 !bg-purple-600 !px-4 !font-mono !text-xs !font-bold !uppercase !tracking-wider !text-white !transition-all hover:!bg-purple-500" />
                </div>
            </div>

            {/* Mobile Navigation Bar */}
            <nav className="flex md:hidden items-center justify-around border-t border-purple-950/50 bg-[#05030a] px-2 py-2">
                {NAV_ITEMS.map((item) => {
                    const isActive =
                        item.href === "/"
                            ? pathname === "/"
                            : pathname.startsWith(item.href);

                    const mobileLinkClass = isActive
                        ? "rounded-md border border-purple-500/30 bg-purple-500/15 px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-purple-300"
                        : "rounded-md px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-400";

                    return (
                        <Link key={item.name} href={item.href} className={mobileLinkClass}>
                            {item.name}
                        </Link>
                    );
                })}
            </nav>
        </header>
    );
}

export default Navbar;
