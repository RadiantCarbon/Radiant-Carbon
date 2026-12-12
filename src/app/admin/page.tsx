"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import {
    PublicKey,
    Transaction,
    SystemProgram,
} from "@solana/web3.js";
import {
    getMint,
    createSetAuthorityInstruction,
    AuthorityType,
    createMintToInstruction,
    createBurnInstruction,
    getAssociatedTokenAddress,
    createAssociatedTokenAccountInstruction,
    TOKEN_PROGRAM_ID,
} from "@solana/spl-token";

// --- TYPES ---
interface TokenState {
    mintAddress: string;
    supply: string;
    decimals: number;
    mintAuthority: string | null;
    freezeAuthority: string | null;
    isInitialized: boolean;
    // Metadata placeholders (can be wired to Metaplex Umi/Token-Metadata)
    name: string;
    symbol: string;
    uri: string;
    isMutable: boolean;
}

type ActiveTab = "authority" | "supply" | "metadata";

function TokenAdminContent() {
    const { connection } = useConnection();
    const { publicKey, sendTransaction } = useWallet();
    const searchParams = useSearchParams();
    const router = useRouter();

    // Search & URL State
    const [mintInput, setMintInput] = useState<string>("");
    const [tokenData, setTokenData] = useState<TokenState | null>(null);
    const [loading, setLoading] = useState<boolean>(false);
    const [txPending, setTxPending] = useState<boolean>(false);
    const [statusMessage, setStatusMessage] = useState<{
        type: "success" | "error" | "info";
        text: string;
    } | null>(null);

    // Navigation Tabs
    const [activeTab, setActiveTab] = useState<ActiveTab>("authority");

    // Supply Control Form State
    const [mintAmount, setMintAmount] = useState<string>("");
    const [mintRecipient, setMintRecipient] = useState<string>("");
    const [burnAmount, setBurnAmount] = useState<string>("");

    // Metadata Editor Form State
    const [metaName, setMetaName] = useState<string>("");
    const [metaSymbol, setMetaSymbol] = useState<string>("");
    const [metaUri, setMetaUri] = useState<string>("");

    // --- FETCH TOKEN ON-CHAIN DATA ---
    const loadTokenData = useCallback(
        async (addressToLoad: string) => {
            const trimmed = addressToLoad.trim();
            if (!trimmed) return;

            setLoading(true);
            setStatusMessage(null);

            try {
                const mintPubkey = new PublicKey(trimmed);
                const mintInfo = await getMint(connection, mintPubkey);

                const formattedSupply = (
                    Number(mintInfo.supply) / Math.pow(10, mintInfo.decimals)
                ).toLocaleString("en-US", {
                    maximumFractionDigits: mintInfo.decimals,
                });

                const loadedState: TokenState = {
                    mintAddress: trimmed,
                    supply: formattedSupply,
                    decimals: mintInfo.decimals,
                    mintAuthority: mintInfo.mintAuthority
                        ? mintInfo.mintAuthority.toBase58()
                        : null,
                    freezeAuthority: mintInfo.freezeAuthority
                        ? mintInfo.freezeAuthority.toBase58()
                        : null,
                    isInitialized: mintInfo.isInitialized,
                    name: "SPL Token",
                    symbol: "TOKEN",
                    uri: "",
                    isMutable: true,
                };

                setTokenData(loadedState);
                setMetaName(loadedState.name);
                setMetaSymbol(loadedState.symbol);
                setMetaUri(loadedState.uri);

                // Sync URL without full reload
                router.replace(`/admin?mint=${trimmed}`, { scroll: false });
            } catch (err: any) {
                console.error("Failed to fetch mint:", err);
                setTokenData(null);
                setStatusMessage({
                    type: "error",
                    text: "Invalid Mint Address or token not found on the connected cluster.",
                });
            } finally {
                setLoading(false);
            }
        },
        [connection, router]
    );

    // Auto-load from ?mint= URL parameter
    useEffect(() => {
        const queryMint = searchParams.get("mint");
        if (queryMint && queryMint !== mintInput) {
            setMintInput(queryMint);
            loadTokenData(queryMint);
        }
    }, [searchParams]); // eslint-disable-line react-hooks/exhaustive-deps

    // Default mint recipient to connected wallet
    useEffect(() => {
        if (publicKey && !mintRecipient) {
            setMintRecipient(publicKey.toBase58());
        }
    }, [publicKey, mintRecipient]);

    // --- CALCULATE SECURITY TRUST SCORE ---
    const calculateTrustScore = (data: TokenState) => {
        let score = 20; // Base score for valid initialized mint
        const checks = [
            {
                label: "Mint Authority Revoked",
                passed: data.mintAuthority === null,
                points: 35,
            },
            {
                label: "Freeze Authority Revoked",
                passed: data.freezeAuthority === null,
                points: 30,
            },
            {
                label: "Metadata Immutable",
                passed: !data.isMutable,
                points: 15,
            },
        ];

        checks.forEach((c) => {
            if (c.passed) score += c.points;
        });

        return { score, checks };
    };

    // --- ACTION: REVOKE AUTHORITY ---
    const handleRevokeAuthority = async (type: "Mint" | "Freeze") => {
        if (!publicKey || !tokenData) return;
        setTxPending(true);
        setStatusMessage(null);

        try {
            const mintPubkey = new PublicKey(tokenData.mintAddress);
            const authType =
                type === "Mint"
                    ? AuthorityType.MintTokens
                    : AuthorityType.FreezeAccount;

            const tx = new Transaction().add(
                createSetAuthorityInstruction(
                    mintPubkey,
                    publicKey,
                    authType,
                    null, // Setting to null permanently revokes authority
                    [],
                    TOKEN_PROGRAM_ID
                )
            );

            const sig = await sendTransaction(tx, connection);
            await connection.confirmTransaction(sig, "confirmed");

            setStatusMessage({
                type: "success",
                text: `${type} Authority permanently revoked! Sig: ${sig.slice(0, 8)}...`,
            });
            await loadTokenData(tokenData.mintAddress);
        } catch (err: any) {
            setStatusMessage({
                type: "error",
                text: err?.message || `Failed to revoke ${type} Authority.`,
            });
        } finally {
            setTxPending(false);
        }
    };

    // --- ACTION: MINT TOKENS ---
    const handleMintTokens = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!publicKey || !tokenData || !mintAmount) return;
        setTxPending(true);
        setStatusMessage(null);

        try {
            const mintPubkey = new PublicKey(tokenData.mintAddress);
            const recipientPubkey = new PublicKey(
                mintRecipient.trim() || publicKey.toBase58()
            );
            const rawAmount = BigInt(
                Math.floor(parseFloat(mintAmount) * Math.pow(10, tokenData.decimals))
            );

            const ata = await getAssociatedTokenAddress(mintPubkey, recipientPubkey);
            const tx = new Transaction();

            const accountInfo = await connection.getAccountInfo(ata);
            if (!accountInfo) {
                tx.add(
                    createAssociatedTokenAccountInstruction(
                        publicKey,
                        ata,
                        recipientPubkey,
                        mintPubkey
                    )
                );
            }

            tx.add(
                createMintToInstruction(mintPubkey, ata, publicKey, rawAmount)
            );

            const sig = await sendTransaction(tx, connection);
            await connection.confirmTransaction(sig, "confirmed");

            setStatusMessage({
                type: "success",
                text: `Minted ${mintAmount} tokens successfully!`,
            });
            setMintAmount("");
            await loadTokenData(tokenData.mintAddress);
        } catch (err: any) {
            setStatusMessage({
                type: "error",
                text: err?.message || "Mint transaction failed.",
            });
        } finally {
            setTxPending(false);
        }
    };

    // --- ACTION: BURN TOKENS ---
    const handleBurnTokens = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!publicKey || !tokenData || !burnAmount) return;
        setTxPending(true);
        setStatusMessage(null);

        try {
            const mintPubkey = new PublicKey(tokenData.mintAddress);
            const ata = await getAssociatedTokenAddress(mintPubkey, publicKey);
            const rawAmount = BigInt(
                Math.floor(parseFloat(burnAmount) * Math.pow(10, tokenData.decimals))
            );

            const tx = new Transaction().add(
                createBurnInstruction(ata, mintPubkey, publicKey, rawAmount)
            );

            const sig = await sendTransaction(tx, connection);
            await connection.confirmTransaction(sig, "confirmed");

            setStatusMessage({
                type: "success",
                text: `Burned ${burnAmount} tokens permanently!`,
            });
            setBurnAmount("");
            await loadTokenData(tokenData.mintAddress);
        } catch (err: any) {
            setStatusMessage({
                type: "error",
                text: err?.message || "Burn transaction failed.",
            });
        } finally {
            setTxPending(false);
        }
    };

    // --- ACTION: UPDATE METADATA (HOOK FOR METAPLEX UMI) ---
    const handleUpdateMetadata = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!publicKey || !tokenData) return;
        setTxPending(true);
        setStatusMessage(null);

        try {
            // Placeholder: Wire your Metaplex @metaplex-foundation/mpl-token-metadata updateMetadataAccountV2 instruction here
            await new Promise((resolve) => setTimeout(resolve, 800));
            setTokenData({
                ...tokenData,
                name: metaName,
                symbol: metaSymbol,
                uri: metaUri,
            });
            setStatusMessage({
                type: "success",
                text: "Metadata fields staged. Connect Metaplex Umi instruction to commit on-chain.",
            });
        } catch (err: any) {
            setStatusMessage({
                type: "error",
                text: err?.message || "Metadata update failed.",
            });
        } finally {
            setTxPending(false);
        }
    };

    const trust = tokenData ? calculateTrustScore(tokenData) : null;
    const isMintOwner =
        publicKey && tokenData?.mintAuthority === publicKey.toBase58();
    const isFreezeOwner =
        publicKey && tokenData?.freezeAuthority === publicKey.toBase58();
    return (
        <div className= "min-h-screen bg-[#050507] text-zinc-100 selection:bg-purple-600 selection:text-white" >
        {/* Subtle Top Purple Glow */ }
        < div className = "pointer-events-none fixed inset-x-0 top-0 h-72 bg-gradient-to-b from-purple-900/20 via-purple-950/5 to-transparent" />

            <div className="relative mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8" >
            {/* HEADER */ }
                < header className = "mb-8 flex flex-col justify-between gap-4 border-b border-purple-900/40 pb-6 sm:flex-row sm:items-center" >
                    <div>
                    <div className="flex items-center gap-2.5" >
                        <span className="inline-block h-3 w-3 rounded-full bg-purple-500 shadow-[0_0_12px_#a855f7]" />
                            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl" >
                                Token Command Center
                                    </h1>
                                    </div>
                                    < p className = "mt-1 text-sm text-zinc-400" >
                                        Manage authorities, supply mechanics, and on - chain metadata.
            </p>
                                            </div>
                                            < div className = "shrink-0" >
                                                <WalletMultiButton className="!bg-purple-600 hover:!bg-purple-500 !rounded-xl !font-medium !transition-all !shadow-[0_0_20px_rgba(168,85,247,0.3)]" />
                                                    </div>
                                                    </header>

Manage authorities, supply mechanics, and on - chain metadata.
{/* MINT ADDRESS SEARCH BAR */ }
    <form
onSubmit={
        (e) => {
            e.preventDefault();
            loadTokenData(mintInput);
        }
    }
    className = "flex flex-col gap-3 sm:flex-row"
        >

        <input
type="text"
    value = { mintInput }
    onChange = {(e) => setMintInput(e.target.value)
}
placeholder = "Enter SPL Token Mint Address (e.g. So11111111111111111111111111111111111111112)"
className = "w-full rounded-xl border border-purple-800/50 bg-black/80 px-4 py-3.5 font-mono text-sm text-purple-100 placeholder-zinc-600 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/30"
    />
{ mintInput && (
        <button
type="button"
onClick = {() => {
    setMintInput("");
    setTokenData(null);
    router.replace("/admin", { scroll: false });
}}
className = "absolute right-3 top-1/2 -translate-y-1/2 text-xs text-zinc-500 hover:text-zinc-300"
    >
    Clear

)}

<button
type="submit"
disabled = { loading || !mintInput.trim()}
className = "rounded-xl bg-purple-600 px-6 py-3.5 text-sm font-semibold text-white shadow-[0_0_20px_rgba(168,85,247,0.25)] transition hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-40"
    >
{ loading? "Scanning...": "Load Token" }

{/* STATUS BANNER */ }
{
    statusMessage && (
        <div
className={ mt - 4 rounded - xl border px - 4 py - 3 text - sm ${ statusMessage.type === "error" ? "border-red-500/40 bg-red-950/30 text-red-300" : statusMessage.type === "success" ? "border-emerald-500/40 bg-emerald-950/30 text-emerald-300" : "border-purple-500/40 bg-purple-950/30 text-purple-200" } }
>
    { statusMessage.text }

)
}
{/* MAIN DASHBOARD (SHOWN WHEN TOKEN IS LOADED) /}
{tokenData && trust ? (

{/ OVERVIEW & SECURITY TRUST SCORE METER */}
{/* Token Quick Stats */ }




SPL Token Verified


Decimals: { tokenData.decimals }



{ tokenData.mintAddress }

Current Supply
{ tokenData.supply }
Mint Authority
{
    tokenData.mintAuthority
    ? ${ tokenData.mintAuthority.slice(0, 6) }...${ tokenData.mintAuthority.slice(-4) }
: "Revoked (Safe)"
}
Freeze Authority
{
    tokenData.freezeAuthority
    ? ${ tokenData.freezeAuthority.slice(0, 6) }...${ tokenData.freezeAuthority.slice(-4) }
: "Revoked (Safe)"
}
{/* Security Trust Score Meter */ }



Security Trust Score

    < span
className = { text- 2xl font - extrabold ${ trust.score >= 80 ? "text-emerald-400" : trust.score >= 50 ? "text-amber-400" : "text-rose-400" }}
>
    { trust.score } / 100

{/* Progress Bar */ }

<div
className={ h - full rounded - full transition - all duration - 500 ${ trust.score >= 80 ? "bg-gradient-to-r from-purple-500 to-emerald-400" : trust.score >= 50 ? "bg-gradient-to-r from-purple-600 to-amber-400" : "bg-gradient-to-r from-purple-700 to-rose-500" } }
style = {{ width: ${ trust.score }% }}
/>
{/* Checklist */ }
{ trust.checks.map((item) => ()) }
{/* SUB-TABS NAVIGATION */ }

{
    (
        [
            { id: "authority", label: "🛡️ Authority Shields" },
            { id: "supply", label: "⚡ Supply Control" },
            { id: "metadata", label: "📝 Metadata Editor" },
        ] as const
    ).map((tab) => (
        <button
key= { tab.id }
onClick = {() => setActiveTab(tab.id)}
className = { flex- 1 rounded - lg py - 2.5 text - sm font - medium transition - all ${ activeTab === tab.id ? "bg-purple-600 text-white shadow-[0_0_15px_rgba(168,85,247,0.4)]" : "text-zinc-400 hover:bg-purple-950/30 hover:text-zinc-200" }}
>
{ tab.label }

))}
{/* TAB 1: AUTHORITY SHIELDS */ }
{
    activeTab === "authority" && (
        {/* Mint Authority Card */ }



Mint Authority

        < span
    className = { rounded- full px - 2.5 py - 0.5 text - xs font - medium ${ tokenData.mintAuthority ? "bg-amber-500/10 text-amber-400 border border-amber-500/30" : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30" }
}
>
{ tokenData.mintAuthority ? "Enabled" : "Revoked" }

Revoking Mint Authority guarantees no additional tokens can
ever be created, locking the maximum supply permanently.
    Owner: { tokenData.mintAuthority || "None (Immutable)" }

<button
disabled={
    !tokenData.mintAuthority || !isMintOwner || txPending
}
onClick = {() => handleRevokeAuthority("Mint")}
className = "mt-5 w-full rounded-xl border border-purple-500/50 bg-purple-600/20 py-3 text-sm font-semibold text-purple-200 transition hover:bg-purple-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
    >
    {!tokenData.mintAuthority
        ? "Already Revoked"
        : !publicKey
            ? "Connect Wallet to Revoke"
            : !isMintOwner
                ? "Connected Wallet Not Authority"
                : txPending
                    ? "Confirming..."
                    : "Revoke Mint Authority"}

{/* Freeze Authority Card */ }



Freeze Authority

    < span
className = { rounded- full px - 2.5 py - 0.5 text - xs font - medium ${ tokenData.freezeAuthority ? "bg-amber-500/10 text-amber-400 border border-amber-500/30" : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30" }}
>
{ tokenData.freezeAuthority ? "Enabled" : "Revoked" }

Revoking Freeze Authority ensures holder wallets can never
be blacklisted or frozen, which is required by most DEXs.
    Owner: { tokenData.freezeAuthority || "None (Immutable)" }

<button
disabled={
    !tokenData.freezeAuthority || !isFreezeOwner || txPending
}
onClick = {() => handleRevokeAuthority("Freeze")}
className = "mt-5 w-full rounded-xl border border-purple-500/50 bg-purple-600/20 py-3 text-sm font-semibold text-purple-200 transition hover:bg-purple-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
    >
    {!tokenData.freezeAuthority
        ? "Already Revoked"
        : !publicKey
            ? "Connect Wallet to Revoke"
            : !isFreezeOwner
                ? "Connected Wallet Not Authority"
                : txPending
                    ? "Confirming..."
                    : "Revoke Freeze Authority"}


)}
{/* TAB 2: SUPPLY CONTROL */ }
{
    activeTab === "supply" && (
        {/* Mint New Supply */ }


Mint Additional Tokens
Increase circulating supply by minting to a destination
    wallet.
Amount to Mint
        < input
    type = "number"
    step = "any"
    min = "0"
    value = { mintAmount }
    onChange = {(e) => setMintAmount(e.target.value)
}
placeholder = "e.g. 1000000"
className = "mt-1 w-full rounded-xl border border-purple-800/40 bg-black px-3.5 py-2.5 text-sm text-white focus:border-purple-500 focus:outline-none"
    />

    Recipient Wallet Address
        < input
type = "text"
value = { mintRecipient }
onChange = {(e) => setMintRecipient(e.target.value)}
placeholder = "Destination Solana Address"
className = "mt-1 w-full rounded-xl border border-purple-800/40 bg-black px-3.5 py-2.5 font-mono text-xs text-white focus:border-purple-500 focus:outline-none"
    />

    <button
type="submit"
disabled = {!isMintOwner || !mintAmount || txPending}
className = "mt-5 w-full rounded-xl bg-purple-600 py-3 text-sm font-semibold text-white transition hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-40"
    >
    {!tokenData.mintAuthority
        ? "Minting Disabled (Authority Revoked)"
        : !isMintOwner
            ? "Requires Mint Authority Wallet"
            : txPending
                ? "Minting..."
                : "Mint Tokens"}

{/* Burn Supply */ }


Burn Tokens
Permanently destroy tokens from your connected wallet to
reduce total supply.
Amount to Burn
    < input
type = "number"
step = "any"
min = "0"
value = { burnAmount }
onChange = {(e) => setBurnAmount(e.target.value)}
placeholder = "e.g. 50000"
className = "mt-1 w-full rounded-xl border border-purple-800/40 bg-black px-3.5 py-2.5 text-sm text-white focus:border-purple-500 focus:outline-none"
    />


    Warning: Burned tokens are permanently removed from
circulation and cannot be recovered.

< button
type = "submit"
disabled = {!publicKey || !burnAmount || txPending}
className = "mt-5 w-full rounded-xl border border-rose-500/50 bg-rose-600/20 py-3 text-sm font-semibold text-rose-200 transition hover:bg-rose-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
    >
    {!publicKey
        ? "Connect Wallet to Burn"
        : txPending
            ? "Burning..."
            : "Burn Supply"}


)}
{/* TAB 3: METADATA EDITOR */ }
{
    activeTab === "metadata" && (
        On - Chain Metadata Editor
Update token name, ticker symbol, and off - chain JSON URI.
{ tokenData.isMutable ? "Mutable" : "Immutable" }

Token Name
        < input
    type = "text"
    value = { metaName }
    onChange = {(e) => setMetaName(e.target.value)
}
placeholder = "e.g. Purple Shadow"
className = "mt-1 w-full rounded-xl border border-purple-800/40 bg-black px-3.5 py-2.5 text-sm text-white focus:border-purple-500 focus:outline-none"
    />

    Ticker Symbol
        < input
type = "text"
value = { metaSymbol }
onChange = {(e) => setMetaSymbol(e.target.value)}
placeholder = "e.g. SHDW"
className = "mt-1 w-full rounded-xl border border-purple-800/40 bg-black px-3.5 py-2.5 text-sm text-white focus:border-purple-500 focus:outline-none"
    />

    Metadata JSON URI(Arweave / IPFS)
        < input
type = "url"
value = { metaUri }
onChange = {(e) => setMetaUri(e.target.value)}
placeholder = "arweave.net..."
className = "mt-1 w-full rounded-xl border border-purple-800/40 bg-black px-3.5 py-2.5 font-mono text-xs text-white focus:border-purple-500 focus:outline-none"
    />
    <button
type="submit"
disabled = {!publicKey || !tokenData.isMutable || txPending}
className = "rounded-xl bg-purple-600 px-6 py-3 text-sm font-semibold text-white shadow-[0_0_20px_rgba(168,85,247,0.3)] transition hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-40"
    >
    {!publicKey
        ? "Connect Update Authority Wallet"
        : txPending
            ? "Saving Metadata..."
            : "Save Metadata Changes"}



)}

) : (
    /* EMPTY STATE */
    !loading && (


🔍


No Token Loaded
Paste a valid SPL Token mint address above or navigate to{ " " }
{ " " }
to inspect security scores and manage controls.
)
)}


);
}
export default function AdminTokenPage() {
    return (
        <Suspense
fallback= {

            Loading Token Center...

}
        >


);
}