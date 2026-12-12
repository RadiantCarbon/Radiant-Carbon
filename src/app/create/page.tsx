'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import {
    Rocket,
    Upload,
    Loader2,
    Globe,
    Sparkles,
    Lock,
} from 'lucide-react';
import { SOL_PRICING } from '@/config/pricing';
import { uploadTokenMetadataToIpfs } from '@/lib/ipfs';
import { createSolanaToken } from '@/lib/solanaTokenOps';

export default function CreateTokenPage() {
    const router = useRouter();
    const { connection } = useConnection();
    const { publicKey, signTransaction } = useWallet();

    const [name, setName] = useState('');
    const [symbol, setSymbol] = useState('');
    const [decimals, setDecimals] = useState(9);
    const [supply, setSupply] = useState('1000000000');
    const [description, setDescription] = useState('');
    const [website, setWebsite] = useState('');
    const [twitter, setTwitter] = useState('');
    const [telegram, setTelegram] = useState('');
    const [logoFile, setLogoFile] = useState<File | null>(null);
    const [logoPreview, setLogoPreview] = useState<string | null>(null);

    const [revokeMint, setRevokeMint] = useState(false);
    const [revokeFreeze, setRevokeFreeze] = useState(true);
    const [revokeUpdate, setRevokeUpdate] = useState(false);

    const [statusStep, setStatusStep] = useState('');
    const [error, setError] = useState('');
    const [isDeploying, setIsDeploying] = useState(false);

    const totalCostSol = Number(
        (
            SOL_PRICING.CREATE_TOKEN +
            (revokeMint ? SOL_PRICING.REVOKE_MINT : 0) +
            (revokeFreeze ? SOL_PRICING.REVOKE_FREEZE : 0) +
            (revokeUpdate ? SOL_PRICING.REVOKE_UPDATE : 0)
        ).toFixed(2)
    );

    function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;
        setLogoFile(file);
        setLogoPreview(URL.createObjectURL(file));
    }

    async function handleDeployToken(e: React.FormEvent) {
        e.preventDefault();
        setError('');

        if (!publicKey || !signTransaction) {
            setError('Connect your Solana wallet in the top-right corner first.');
            return;
        }
        if (!logoFile || !name.trim() || !symbol.trim()) {
            setError('Token Name, Symbol, and Logo image are required.');
            return;
        }
        const numericSupply = Number(supply);
        if (isNaN(numericSupply) || numericSupply <= 0) {
            setError('Enter a valid positive token supply.');
            return;
        }

        setIsDeploying(true);

        try {
            setStatusStep('1/2 Pinning logo & JSON metadata to IPFS...');
            const { metadataUri } = await uploadTokenMetadataToIpfs({
                file: logoFile,
                name: name.trim(),
                symbol: symbol.trim().toUpperCase(),
                description,
                website,
                twitter,
                telegram,
            });

            setStatusStep('2/2 Awaiting wallet signature & forging token on Solana...');
            const { mintAddress } = await createSolanaToken({
                connection,
                payer: publicKey,
                signTransaction,
                name: name.trim(),
                symbol: symbol.trim().toUpperCase(),
                decimals,
                supply: numericSupply,
                metadataUri,
                revokeMint,
                revokeFreeze,
                revokeUpdate,
            });

            setStatusStep('Token deployed! Opening Token Center...');
            router.push(`/admin?mint=${mintAddress}`);
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Transaction failed or was rejected.');
            setIsDeploying(false);
            setStatusStep('');
        }
    }

    const authorityOptions = [
        {
            id: 'freeze',
            title: 'Revoke Freeze',
            desc: 'Required before launching Raydium liquidity pools.',
            checked: revokeFreeze,
            toggle: () => setRevokeFreeze(!revokeFreeze),
            price: SOL_PRICING.REVOKE_FREEZE,
        },
        {
            id: 'mint',
            title: 'Revoke Mint',
            desc: 'Hard-caps supply forever. Disables future minting.',
            checked: revokeMint,
            toggle: () => setRevokeMint(!revokeMint),
            price: SOL_PRICING.REVOKE_MINT,
        },
        {
            id: 'update',
            title: 'Revoke Update',
            desc: 'Makes token name, ticker & artwork permanently immutable.',
            checked: revokeUpdate,
            toggle: () => setRevokeUpdate(!revokeUpdate),
            price: SOL_PRICING.REVOKE_UPDATE,
        },
    ];

    return (
        <div className= "mx-auto max-w-6xl px-4 py-10 sm:px-6" >
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4" >
            <div>
            <h1 className="font-mono text-2xl font-extrabold tracking-tight text-white sm:text-3xl" >
                TOKEN < span className = "text-purple-400" > CREATOR </span>
                    </h1>
                    < p className = "mt-1 text-sm text-zinc-400" >
                        Configure tokenomics, apply Day - 1 authority locks, and deploy atomically on Solana.
          </p>
                            </div>
                            < div className = "rounded-xl border border-purple-500/30 bg-purple-950/30 px-4 py-2 font-mono text-xs text-purple-300" >
                                BASE FORGE: { SOL_PRICING.CREATE_TOKEN } SOL
                                    </div>
                                    </div>

                                    < div className = "grid gap-8 lg:grid-cols-3" >
                                    {/* Left 2 Columns: Form */ }
                                        < form onSubmit = { handleDeployToken } className = "space-y-6 lg:col-span-2" >
                                        {/* Section 1: Metadata */ }
                                            < div className = "rounded-2xl border border-purple-900/40 bg-[#0b0714]/90 p-6 space-y-5" >
                                                <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-purple-400" >
              01 // TOKEN PARAMETERS
                                                    </h2>

                                                    < div className = "grid gap-4 sm:grid-cols-2" >
                                                        <div>
                                                        <label className="block font-mono text-xs text-zinc-400 mb-1.5" >
                                                            TOKEN NAME *
                                                                </label>
                                                                < input
    type = "text"
    placeholder = "e.g. Obsidian Protocol"
    maxLength = { 32}
    value = { name }
    onChange = {(e) => setName(e.target.value)
}
className = "w-full rounded-xl border border-purple-900/50 bg-[#05030a] px-4 py-3 text-sm text-white focus:border-purple-500 focus:outline-none"
required
    />
    </div>

    < div >
    <label className="block font-mono text-xs text-zinc-400 mb-1.5" >
        SYMBOL / TICKER *
        </label>
        < input
type = "text"
placeholder = "e.g. OBS"
maxLength = { 10}
value = { symbol }
onChange = {(e) => setSymbol(e.target.value.toUpperCase())}
className = "w-full rounded-xl border border-purple-900/50 bg-[#05030a] px-4 py-3 font-mono text-sm uppercase text-white focus:border-purple-500 focus:outline-none"
required
    />
    </div>
    </div>

    < div className = "grid gap-4 sm:grid-cols-2" >
        <div>
        <label className="block font-mono text-xs text-zinc-400 mb-1.5" >
            DECIMALS(STANDARD: 9) *
            </label>
            < input
type = "number"
min = { 0}
max = { 9}
value = { decimals }
onChange = {(e) => setDecimals(Number(e.target.value))}
className = "w-full rounded-xl border border-purple-900/50 bg-[#05030a] px-4 py-3 font-mono text-sm text-white focus:border-purple-500 focus:outline-none"
required
    />
    </div>

    < div >
    <label className="block font-mono text-xs text-zinc-400 mb-1.5" >
        INITIAL SUPPLY *
            </label>
            < input
type = "number"
min = { 1}
value = { supply }
onChange = {(e) => setSupply(e.target.value)}
className = "w-full rounded-xl border border-purple-900/50 bg-[#05030a] px-4 py-3 font-mono text-sm text-white focus:border-purple-500 focus:outline-none"
required
    />
    </div>
    </div>

    < div >
    <label className="block font-mono text-xs text-zinc-400 mb-1.5" >
        DESCRIPTION
        </label>
        < textarea
rows = { 3}
placeholder = "Project lore, utility, or community mission..."
value = { description }
onChange = {(e) => setDescription(e.target.value)}
className = "w-full rounded-xl border border-purple-900/50 bg-[#05030a] px-4 py-3 text-sm text-white focus:border-purple-500 focus:outline-none"
    />
    </div>

    < div >
    <label className="block font-mono text-xs text-zinc-400 mb-1.5" >
        TOKEN ARTWORK(PNG / JPG / WEBP, MAX 5MB) *
            </label>
            < label className = "flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-purple-800/50 bg-[#05030a] p-6 transition hover:border-purple-500" >
                <Upload className="h-6 w-6 text-purple-400 mb-2" />
                    <span className="font-mono text-xs text-zinc-300" >
                    { logoFile? logoFile.name : 'Click to upload square token logo (512x512px)'}
                        </span>
                        < input
type = "file"
accept = "image/*"
onChange = { handleFileChange }
className = "hidden"
    />
    </label>
    </div>
    </div>

{/* Section 2: Social Extensions */ }
<div className="rounded-2xl border border-purple-900/40 bg-[#0b0714]/90 p-6 space-y-4" >
    <h2 className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-purple-400" >
        <Globe className="h-4 w-4" />
              02 // SOCIAL EXTENSIONS (OPTIONAL)
            </h2>
            < div className = "grid gap-4 sm:grid-cols-3" >
                <input
                type="url"
placeholder = "Website (https://...)"
value = { website }
onChange = {(e) => setWebsite(e.target.value)}
className = "rounded-xl border border-purple-900/50 bg-[#05030a] px-3.5 py-2.5 text-xs text-white focus:border-purple-500 focus:outline-none"
    />
    <input
                type="url"
placeholder = "X / Twitter URL"
value = { twitter }
onChange = {(e) => setTwitter(e.target.value)}
className = "rounded-xl border border-purple-900/50 bg-[#05030a] px-3.5 py-2.5 text-xs text-white focus:border-purple-500 focus:outline-none"
    />
    <input
                type="url"
placeholder = "Telegram URL"
value = { telegram }
onChange = {(e) => setTelegram(e.target.value)}
className = "rounded-xl border border-purple-900/50 bg-[#05030a] px-3.5 py-2.5 text-xs text-white focus:border-purple-500 focus:outline-none"
    />
    </div>
    </div>

{/* Section 3: Authority Locks */ }
<div className="rounded-2xl border border-purple-900/40 bg-[#0b0714]/90 p-6 space-y-4" >
    <div className="flex flex-wrap items-center justify-between gap-2" >
        <h2 className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-purple-400" >
            <Lock className="h-4 w-4" />
                03 // ON-CHAIN AUTHORITY LOCKS (+0.1 SOL EACH)
                </h2>
                < span className = "font-mono text-[10px] text-zinc-500" >
                    ALSO AVAILABLE IN TOKEN CENTER
                        </span>
                        </div>

                        < div className = "grid gap-3 sm:grid-cols-3" >
                            {
                                authorityOptions.map((opt) => {
                                    const buttonClasses = opt.checked
                                        ? 'flex flex-col justify-between rounded-xl border border-purple-500 bg-purple-600/15 p-4 text-left transition shadow-[0_0_20px_rgba(168,85,247,0.2)]'
                                        : 'flex flex-col justify-between rounded-xl border border-purple-950/60 bg-[#05030a] p-4 text-left transition hover:border-purple-800';

                                    return (
                                        <button
                    type= "button"
                                    key = { opt.id }
                                    onClick = { opt.toggle }
                                    className = { buttonClasses }
                                        >
                                        <div className="flex w-full items-center justify-between" >
                                            <span className="font-semibold text-white" > { opt.title } </span>
                                                < span className = "text-xs font-medium text-purple-400" >
                                                    +{ opt.price } SOL
                                                        </span>
                                                        </div>
                                                        < p className = "mt-2 text-xs text-zinc-400" > { opt.desc } </p>
                                                            < div className = "mt-4 text-xs font-semibold" >
                                                                {
                                                                    opt.checked ? (
                                                                        <span className= "text-emerald-400" >● LOCK ENABLED</ span >
                      ) : (
                                                                            <span className="text-zinc-500" >○ RETAIN AUTHORITY </span>
                                                                        )}
</div>
    </button>
                );
              })}
</div>
    </div>

{
    error && (
        <div className="rounded-xl border border-red-500/40 bg-red-950/30 px-4 py-3 text-sm text-red-300" >
        { error }
            </div>
          )
}

{
    statusStep && (
        <div className="flex items-center gap-3 rounded-xl border border-purple-500/40 bg-purple-950/30 px-4 py-3 font-mono text-xs text-purple-200" >
            <Loader2 className="h-4 w-4 animate-spin text-purple-400" />
                <span>{ statusStep } </span>
                </div>
          )
}

<button
            type="submit"
disabled = { isDeploying }
className = "flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-4 font-mono text-sm font-bold text-white shadow-lg shadow-purple-900/40 transition hover:from-purple-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
    >
{
    isDeploying?(
              <>
    <Loader2 className="h-5 w-5 animate-spin" />
        FORGING TOKEN ON SOLANA...
</>
            ) : (
    <>
    <Rocket className= "h-5 w-5" />
    DEPLOY TOKEN({ totalCostSol } SOL)
        </>
            )}
</button>
    </form>

{/* Right Column: Live Preview & Receipt */ }
<div className="space-y-6" >
    <div className="sticky top-6 rounded-2xl border border-purple-900/40 bg-[#0b0714]/90 p-6" >
        <h3 className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-purple-400" >
            <Sparkles className="h-4 w-4" />
                LIVE ON - CHAIN PREVIEW
                    </h3>

                    < div className = "mt-5 flex items-center gap-4 rounded-xl border border-purple-950/60 bg-[#05030a] p-4" >
                    {
                        logoPreview?(
                <img
                  src = { logoPreview }
                  alt = "Token Logo Preview"
                  className = "h-16 w-16 rounded-full object-cover border border-purple-500/40"
                                />
              ): (
                                <div className = "flex h-16 w-16 items-center justify-center rounded-full border border-dashed border-purple-800 bg-purple-950/20 text-xs font-semibold text-zinc-500">
                  LOGO
                </div>
              )}

<div className="min-w-0 flex-1" >
    <div className="truncate font-bold text-white" >
    { name || 'Token Name'}
</div>
    < div className = "font-mono text-xs text-purple-400" >
        ${ symbol || 'TICKER' }
</div>
    < div className = "mt-1 font-mono text-[11px] text-zinc-500" >
        Supply: { Number(supply || 0).toLocaleString() }
</div>
    </div>
    </div>

{/* Fee Breakdown */ }
<div className="mt-6 space-y-2.5 border-t border-purple-900/40 pt-4" >
    <div className="flex items-center justify-between text-xs text-zinc-400" >
        <span>Base Token Creation </span>
            < span className = "font-mono text-white" >
            { SOL_PRICING.CREATE_TOKEN } SOL
                </span>
                </div>

{
    revokeFreeze && (
        <div className="flex items-center justify-between text-xs text-zinc-400" >
            <span>Revoke Freeze Authority </span>
                < span className = "font-mono text-purple-400" >
                    +{ SOL_PRICING.REVOKE_FREEZE } SOL
                        </span>
                        </div>
              )
}

{
    revokeMint && (
        <div className="flex items-center justify-between text-xs text-zinc-400" >
            <span>Revoke Mint Authority </span>
                < span className = "font-mono text-purple-400" >
                    +{ SOL_PRICING.REVOKE_MINT } SOL
                        </span>
                        </div>
              )
}

{
    revokeUpdate && (
        <div className="flex items-center justify-between text-xs text-zinc-400" >
            <span>Revoke Update Authority </span>
                < span className = "font-mono text-purple-400" >
                    +{ SOL_PRICING.REVOKE_UPDATE } SOL
                        </span>
                        </div>
              )
}

<div className="mt-4 border-t border-purple-900/40 pt-4" >
    <div className="flex items-center justify-between" >
        <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400" >
            TOTAL FEE
                </span>
                < span className = "text-xl font-bold text-white" >
                { totalCostSol } SOL
                    </span>
                    </div>
                    < p className = "mt-1 text-xs text-zinc-500" >
                  • ~0.015 SOL standard Solana network rent
    </p>
    < p className = "mt-2 text-xs text-purple-400" >
        Automatically routes to your Token Center dashboard upon confirmation.
                </p>
            </div>
            </div>
            </div>
            </div>
            </div>
            </div>
  );
}