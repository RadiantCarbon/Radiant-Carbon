"use client";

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

export default function Navbar() {
    const pathname = usePathname();

    return (
        <header className="sticky top-0 z-50 border-b border-zinc-800 bg-[#09090b]/85 backdrop-blur-md">
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                {/* Brand Logo */}
                <Link href="/" className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                        <Terminal className="h-5 w-5" />
                    </div>
                    <span className="text-lg font-bold tracking-tight text-white">
                        SOL<span className="text-emerald-400">FORGE</span>
                    </span>
                </Link>

                {/* Center Navigation Tabs */}
                <nav className="hidden md:flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900/70 p-1">
                    {NAV_ITEMS.map((item) => {
                        const Icon = item.icon;
                        const isActive =
                            item.href === "/"
                                ? pathname === "/"
                                : pathname.startsWith(item.href);

                        return (
                            <Link
                                key={item.name}
                                href={item.href}
                                className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider transition-all ${isActive
                                        ? "bg-zinc-800 text-emerald-400 shadow-sm border border-zinc-700/80"
                                        : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/40"
                                    }`}
                            >
                                <Icon className="h-3.5 w-3.5" />
                                {item.name}
                            </Link>
                        );
                    })}
                </nav>

                {/* Right Action: Wallet Button */}
                <div className="flex items-center gap-3">
                    <WalletMultiButton className="!bg-emerald-500 hover:!bg-emerald-400 !text-zinc-950 !font-semibold !text-xs !uppercase !tracking-wider !h-9 !px-4 !rounded-lg !transition-all" />
                </div>
            </div>

            {/* Mobile Navigation Bar */}
            <nav className="flex md:hidden items-center justify-around border-t border-zinc-800 bg-zinc-950 px-2 py-2">
                {NAV_ITEMS.map((item) => {
                    const isActive =
                        item.href === "/"
                            ? pathname === "/"
                            : pathname.startsWith(item.href);
                    return (
                        <Link
                            key={item.name}
                            href={item.href}
                            className={`rounded-md px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider ${isActive ? "bg-zinc-800 text-emerald-400" : "text-zinc-400"
                                }`}
                        >
                            {item.name}
                        </Link>
                    );
                })}
            </nav>
        </header>
    );
}
