import Link from 'next/link';
import {
  Rocket,
  ShieldCheck,
  Lock,
  Coins,
  Sparkles,
  ArrowRight,
  Layers,
  Cpu,
  CheckCircle2,
} from 'lucide-react';
import { SOL_PRICING } from '@/config/pricing';

export default function HomePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 space-y-16">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-purple-800/40 bg-gradient-to-b from-[#110a24]/90 via-[#090612]/95 to-[#05030a] p-8 sm:p-14 shadow-[0_0_60px_rgba(126,34,206,0.18)]">
        <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/40 bg-purple-950/50 px-4 py-1.5 font-mono text-xs font-semibold text-purple-300">
          <Sparkles className="h-3.5 w-3.5 text-purple-400" />
          SOLANA SPL TOKEN LAUNCHPAD & AUTHORITY COMMAND OS
        </div>

        <h1 className="mt-6 max-w-3xl font-mono text-3xl font-extrabold tracking-tight text-white sm:text-5xl leading-tight">
          Forge, Lock & Command Your{' '}
          <span className="bg-gradient-to-r from-purple-400 via-fuchsia-400 to-violet-300 bg-clip-text text-transparent">
            Solana Coin
          </span>{' '}
          in One Click.
        </h1>

        <p className="mt-5 max-w-2xl text-base leading-relaxed text-zinc-400">
          Deploy DEX-ready Solana SPL tokens with decentralized IPFS metadata, configure on-chain
          security locks at launch, and manage supply or authorities anytime inside your dedicated
          Token Center console.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Link
            href="/create"
            className="inline-flex items-center gap-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-violet-600 px-7 py-4 font-mono text-sm font-bold text-white shadow-[0_0_30px_rgba(147,51,234,0.45)] transition hover:from-purple-500 hover:to-violet-500"
          >
            <Rocket className="h-4 w-4" />
            LAUNCH TOKEN CREATOR
            <ArrowRight className="h-4 w-4" />
          </Link>

          <Link
            href="/admin"
            className="inline-flex items-center gap-2.5 rounded-xl border border-purple-700/50 bg-[#0d081a] px-7 py-4 font-mono text-sm font-bold text-purple-200 transition hover:border-purple-400 hover:bg-purple-950/40"
          >
            <ShieldCheck className="h-4 w-4 text-purple-400" />
            OPEN TOKEN CENTER
          </Link>
        </div>

        {/* Live Protocol Stats Strip */}
        <div className="mt-12 grid grid-cols-2 gap-4 border-t border-purple-900/40 pt-8 sm:grid-cols-4 font-mono">
          <div>
            <p className="text-[11px] uppercase text-zinc-500">TOKEN DEPLOYMENT</p>
            <p className="mt-1 text-xl font-extrabold text-purple-300">
              {SOL_PRICING.CREATE_TOKEN} SOL
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase text-zinc-500">AUTHORITY LOCKS</p>
            <p className="mt-1 text-xl font-extrabold text-white">
              {SOL_PRICING.REVOKE_MINT} SOL <span className="text-xs font-normal text-zinc-500">/ea</span>
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase text-zinc-500">POST-LAUNCH MINT</p>
            <p className="mt-1 text-xl font-extrabold text-white">
              {SOL_PRICING.MINT_MORE_SUPPLY} SOL
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase text-zinc-500">METADATA STORAGE</p>
            <p className="mt-1 text-xl font-extrabold text-fuchsia-400">100% IPFS</p>
          </div>
        </div>
      </section>

    {/* Platform Capabilities Grid */ }
    <section className="rounded-3xl border border-purple-900/40 bg-[#090612]/90 p-8" >
        <div className="flex flex-wrap items-center justify-between gap-4" >
            <h2 className="font-mono text-xl font-bold text-white" >
                <span className="inline-flex items-center gap-2 font-mono text-xl text-white" >
                    <span className="h-4 w-4 text-xl leading-none text-purple-400" >•</span>
                        < span > PLATFORM ARCHITECTURE &amp; FEATURES </span>
                            </span>
                            </h2>

                            < span className = "font-mono text-xs text-purple-400" > NON-CUSTODIAL • SINGLE-TX </span>
                                </div>

                                < div className = "mt-6 grid gap-6 md:grid-cols-3 font-mono text-xs" >
                                    <div className="rounded-2xl border border-purple-900/30 bg-[#05030a] p-6 transition hover:border-purple-600/50" >
                                        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-purple-500/30 bg-purple-500/10 text-purple-400" >
                                            <Cpu className="h-5 w-5" />
                                                </div>
                                                < h3 className = "mt-4 font-mono text-xs font-normal uppercase text-zinc-500" >
                                                    ATOMIC SPL TOKEN FORGE
                                                        </h3>
                                                        < p className = "mt-3 font-mono text-[11px] leading-relaxed text-zinc-400" >
                                                            Every token is minted using the official Solana SPL Token Program & amp; Metaplex Metadata
    standard—compatible out - of - the - box with Raydium, Jupiter, DexScreener, and Phantom.
      </p>
        </div>

        < div className = "rounded-2xl border border-purple-900/30 bg-[#05030a] p-6 transition hover:border-purple-600/50" >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-purple-500/30 bg-purple-500/10 text-purple-400" >
                <Lock className="h-5 w-5" />
                    </div>
                    < h3 className = "mt-4 font-mono text-xs font-normal uppercase text-zinc-500" >
                        3 - TIER AUTHORITY SHIELD
                            </h3>
                            < p className = "mt-3 font-mono text-[11px] leading-relaxed text-zinc-400" >
                                Revoke Freeze Authority for DEX liquidity pools, revoke Mint Authority to guarantee a fixed
    cap, or lock Update Authority to make metadata permanently immutable.
      </p>
        </div>

        < div className = "rounded-2xl border border-purple-900/30 bg-[#05030a] p-6 transition hover:border-purple-600/50" >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-purple-500/30 bg-purple-500/10 text-purple-400" >
                <Layers className="h-5 w-5" />
                    </div>
                    < h3 className = "mt-4 font-mono text-xs font-normal uppercase text-zinc-500" >
                        LIVE TOKEN CENTER CONSOLE
                            </h3>
                            < p className = "mt-3 font-mono text-[11px] leading-relaxed text-zinc-400" >
                                Load any SPL mint address into the Token Center to inspect your live Trust Score, mint extra
    supply, update token artwork / socials, or lock remaining permissions.
      </p>
        </div>
        </div>
        </section>


    {/* Transparent Pricing Table */ }
    <section className="rounded-3xl border border-purple-900/40 bg-[#090612]/90 p-8" >
        <div className="flex flex-wrap items-center justify-between gap-4" >
            <h2 className="font-mono text-xl font-bold text-white" >
                <span className="inline-flex items-center gap-2 font-mono text-xl text-white" >
                    <span className="h-4 w-4 text-xl leading-none text-purple-400" >•</span>
                        < span > TRANSPARENT ON - CHAIN FEE SCHEDULE </span>
                            </span>
                            </h2>
                            </div>

                            < div className = "mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 font-mono text-xs" >
                            {
                                [
                                {
                                    title: 'BASE TOKEN CREATION',
                                    price: SOL_PRICING.CREATE_TOKEN + ' SOL',
                                    detail: 'SPL Mint + IPFS Logo/JSON + Initial Supply Delivery',
                                },
                                {
                                    title: 'REVOKE FREEZE',
                                    price: SOL_PRICING.REVOKE_FREEZE + ' SOL',
                                    detail: 'Required before launching Raydium liquidity pools',
                                },
                                {
                                    title: 'REVOKE MINT',
                                    price: SOL_PRICING.REVOKE_MINT + ' SOL',
                                    detail: 'Hard-caps supply forever & disables future minting',
                                },
                                {
                                    title: 'REVOKE UPDATE',
                                    price: SOL_PRICING.REVOKE_UPDATE + ' SOL',
                                    detail: 'Makes token name, ticker & artwork permanently immutable',
                                },
          ].map((item) => (
                                    <div
              key= { item.title }
              className = "rounded-2xl border border-purple-900/30 bg-[#05030a] p-5 flex flex-col justify-between"
                                    >
                                    <div>
                                    <span className="text-zinc-500" > { item.title } </span>
                                < p className = "mt-2 text-2xl font-extrabold text-purple-400" > { item.price } </p>
                                </div>
                                < p className = "mt-3 text-[11px] leading-relaxed text-zinc-400" > { item.detail } </p>
                                </div>
                                ))
                            }
                                </div>
                                </section>
                                </div>
  );
}