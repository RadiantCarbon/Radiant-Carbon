"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { Terminal, Activity, Rocket, ShieldCheck } from "lucide-react";
import { useNetwork } from "@/components/WalletContextProvider";

const NAV_ITEMS = [
    { name: "Home", href: "/", icon: Terminal },
    { name: "Market", href: "/market", icon: Activity },
    { name: "Token Creator", href: "/create", icon: Rocket },
    { name: "Token Center", href: "/admin", icon: ShieldCheck },
];

export function Navbar() {
    const pathname = usePathname();
    const { network, toggleNetwork } = useNetwork();
    const isMainnet = network === "mainnet-beta";

    const switchBtnClass = isMainnet
        ? "flex items-center gap-2.5 rounded-full border border-purple-500/40 bg-purple-500/15 px-4 py-2 font-mono text-xs sm:text-sm font-semibold uppercase tracking-wider text-purple-300 transition-all hover:border-purple-400/60 hover:bg-purple-500/25"
        : "flex items-center gap-2.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-4 py-2 font-mono text-xs sm:text-sm font-semibold uppercase tracking-wider text-amber-300 transition-all hover:border-amber-400/60 hover:bg-amber-500/25";

    const trackClass = isMainnet
        ? "relative inline-flex h-5 w-9 items-center rounded-full bg-purple-600/80 transition-colors"
        : "relative inline-flex h-5 w-9 items-center rounded-full bg-amber-500/80 transition-colors";

    const thumbClass = isMainnet
        ? "inline-block h-3.5 w-3.5 translate-x-4.5 transform rounded-full bg-white transition-transform"
        : "inline-block h-3.5 w-3.5 translate-x-1 transform rounded-full bg-zinc-950 transition-transform";

    return (
        <header className="sticky top-0 z-50 border-b border-purple-950/60 bg-[#05030a]/95 pb-2 backdrop-blur-md">
            <div className="flex h-24 w-full items-center justify-between px-4 sm:px-8 lg:px-12">
                {/* Brand Logo Anchored Far Left: Radiant Carbon */}
                <Link href="/" className="group flex items-center gap-4">
                    <div className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-xl border border-purple-500/30 bg-purple-500/10 text-purple-400 transition-colors group-hover:border-purple-400/50 group-hover:bg-purple-500/20">
                        <Terminal className="h-7 w-7 sm:h-8 sm:w-8" />
                    </div>
                    <div className="flex flex-col leading-tight">
                        <span className="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-100">
                            Radiant <span className="text-purple-400">Carbon</span>
                        </span>
                        <span className="mt-0.5 font-mono text-xs sm:text-sm font-medium uppercase tracking-widest text-zinc-400">
                            SPL TOKEN PROTOCOL
                        </span>
                    </div>
                </Link>

                {/* Center Navigation Tabs: Home | Market | Token Creator | Token Center */}
                <nav className="hidden lg:flex items-center gap-1.5 rounded-xl border border-purple-950/60 bg-zinc-900/40 p-1.5">
                    {NAV_ITEMS.map((item) => {
                        const Icon = item.icon;
                        const isActive =
                            item.href === "/"
                                ? pathname === "/"
                                : pathname.startsWith(item.href);

                        const linkClass = isActive
                            ? "flex items-center gap-2 rounded-lg border border-purple-500/30 bg-purple-500/15 px-4 py-2 font-mono text-sm font-semibold uppercase tracking-wider text-purple-300 shadow-[0_0_15px_rgba(168,85,247,0.12)] transition-all"
                            : "flex items-center gap-2 rounded-lg border border-transparent px-4 py-2 font-mono text-sm font-semibold uppercase tracking-wider text-zinc-300 transition-all hover:bg-purple-950/30 hover:text-white";

                        return (
                            <Link key={item.name} href={item.href} className={linkClass}>
                                <Icon className="h-4 w-4" />
                                {item.name}
                            </Link>
                        );
                    })}
                </nav>

                {/* Right Action: Interactive Mainnet/Devnet Switch + Wallet Button */}
                <div className="flex items-center gap-3 sm:gap-4">
                    <button
                        type="button"
                        onClick={toggleNetwork}
                        title="Switch between Solana Mainnet and Devnet"
                        className={switchBtnClass}
                    >
                        <span className={trackClass}>
                            <span className={thumbClass} />
                        </span>
                        <span>{isMainnet ? "MAINNET" : "DEVNET"}</span>
                    </button>

                    <WalletMultiButton className="!h-11 !rounded-xl !border !border-purple-500/40 !bg-purple-600 !px-4 sm:!px-5 !font-mono !text-xs sm:!text-sm !font-bold !uppercase !tracking-wider !text-white !transition-all hover:!bg-purple-500" />
                </div>
            </div>

            {/* Tablet & Mobile Navigation Bar */}
            <nav className="flex lg:hidden items-center justify-around border-t border-purple-950/50 bg-[#05030a] px-2 pt-2.5 pb-1">
                {NAV_ITEMS.map((item) => {
                    const isActive =
                        item.href === "/"
                            ? pathname === "/"
                            : pathname.startsWith(item.href);

                    const mobileLinkClass = isActive
                        ? "rounded-lg border border-purple-500/30 bg-purple-500/15 px-3 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-purple-300"
                        : "rounded-lg px-3 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-zinc-300";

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
