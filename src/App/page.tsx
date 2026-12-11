'use client';

import { useWallet } from '@solana/wallet-adapter-react';
import { SOL_PRICING } from '@/config/pricing';

export default function HomePage() {
    const { publicKey } = useWallet();

    return (
        <div className= "mx-auto max-w-5xl px-4 py-14" >
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-8 backdrop-blur-sm" >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-6" >
                <div>
                <h1 className="font-mono text-2xl font-bold text-zinc-100 sm:text-3xl" >
                    DEPLOY SPL TOKEN
                        </h1>
                        < p className = "mt-1 text-sm text-zinc-400" >
                            Launch your Solana token with instant authority controls.
            </p>
                                </div>
                                < div className = "rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 font-mono text-xs text-emerald-400" >
                                    BASE DEPLOY: { SOL_PRICING.CREATE_TOKEN } SOL
                                        </div>
                                        </div>

                                        < div className = "mt-6 grid gap-4 sm:grid-cols-3 font-mono text-xs" >
                                            <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-4" >
                                                <span className="text-zinc-500" > REVOKE MINT </span>
                                                    < p className = "mt-1 text-base font-bold text-zinc-100" > +{ SOL_PRICING.REVOKE_MINT } SOL </p>
                                                        </div>
                                                        < div className = "rounded-xl border border-zinc-800 bg-zinc-950/70 p-4" >
                                                            <span className="text-zinc-500" > REVOKE FREEZE </span>
                                                                < p className = "mt-1 text-base font-bold text-zinc-100" > +{ SOL_PRICING.REVOKE_FREEZE } SOL </p>
                                                                    </div>
                                                                    < div className = "rounded-xl border border-zinc-800 bg-zinc-950/70 p-4" >
                                                                        <span className="text-zinc-500" > REVOKE UPDATE </span>
                                                                            < p className = "mt-1 text-base font-bold text-zinc-100" > +{ SOL_PRICING.REVOKE_UPDATE } SOL </p>
                                                                                </div>
                                                                                </div>

                                                                                < div className = "mt-6 rounded-xl border border-zinc-800 bg-zinc-950 p-4 font-mono text-xs text-zinc-400" >
                                                                                    {
                                                                                        publicKey
                                                                                        ? `CONNECTED OPERATOR: ${publicKey.toBase58()}`
            : 'STATUS: AWAITING WALLET CONNECTION...'
}
</div>
    </div>
    </div>
  );
}
