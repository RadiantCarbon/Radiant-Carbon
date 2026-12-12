import {
    Connection,
    Keypair,
    PublicKey,
    SystemProgram,
    Transaction,
    TransactionInstruction,
} from '@solana/web3.js';
import {
    MINT_SIZE,
    TOKEN_PROGRAM_ID,
    createInitializeMintInstruction,
    getMinimumBalanceForRentExemptMint,
    getAssociatedTokenAddressSync,
    createAssociatedTokenAccountInstruction,
    createMintToInstruction,
    createSetAuthorityInstruction,
    AuthorityType,
    getMint,
} from '@solana/spl-token';
import {
    createCreateMetadataAccountV3Instruction,
    createUpdateMetadataAccountV2Instruction,
    Metadata,
    PROGRAM_ID as METADATA_PROGRAM_ID,
} from '@metaplex-foundation/mpl-token-metadata';
import { SOL_PRICING, solToLamports, getRandomTreasuryWallet } from '@/config/pricing';

function getMetadataPda(mint: PublicKey): PublicKey {
    const [pda] = PublicKey.findProgramAddressSync(
        [Buffer.from('metadata'), METADATA_PROGRAM_ID.toBuffer(), mint.toBuffer()],
        METADATA_PROGRAM_ID
    );
    return pda;
}

async function sendAtomicTx(
    connection: Connection,
    payer: PublicKey,
    signTransaction: (tx: Transaction) => Promise<Transaction>,
    instructions: TransactionInstruction[],
    extraSigners: Keypair[] = []
): Promise<string> {
    const tx = new Transaction().add(...instructions);
    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
    tx.recentBlockhash = blockhash;
    tx.feePayer = payer;

    if (extraSigners.length > 0) {
        tx.partialSign(...extraSigners);
    }

    const signedTx = await signTransaction(tx);
    const signature = await connection.sendRawTransaction(signedTx.serialize(), {
        skipPreflight: false,
        preflightCommitment: 'confirmed',
    });

    await connection.confirmTransaction({ signature, blockhash, lastValidBlockHeight }, 'confirmed');
    return signature;
}

// 1. CREATE NEW SPL TOKEN
export async function createSolanaToken(params: {
    connection: Connection;
    payer: PublicKey;
    signTransaction: (tx: Transaction) => Promise<Transaction>;
    name: string;
    symbol: string;
    decimals: number;
    supply: number;
    metadataUri: string;
    revokeMint: boolean;
    revokeFreeze: boolean;
    revokeUpdate: boolean;
}): Promise<{ mintAddress: string; signature: string }> {
    const {
        connection,
        payer,
        signTransaction,
        name,
        symbol,
        decimals,
        supply,
        metadataUri,
        revokeMint,
        revokeFreeze,
        revokeUpdate,
    } = params;

    let totalFeeSol = SOL_PRICING.CREATE_TOKEN;
    if (revokeMint) totalFeeSol += SOL_PRICING.REVOKE_MINT;
    if (revokeFreeze) totalFeeSol += SOL_PRICING.REVOKE_FREEZE;
    if (revokeUpdate) totalFeeSol += SOL_PRICING.REVOKE_UPDATE;

    const treasury = getRandomTreasuryWallet();
    const mintKeypair = Keypair.generate();
    const mintPubkey = mintKeypair.publicKey;
    const rentLamports = await getMinimumBalanceForRentExemptMint(connection);
    const userAta = getAssociatedTokenAddressSync(mintPubkey, payer);
    const metadataPda = getMetadataPda(mintPubkey);

    const instructions: TransactionInstruction[] = [
        SystemProgram.transfer({
            fromPubkey: payer,
            toPubkey: treasury,
            lamports: solToLamports(totalFeeSol),
        }),
        SystemProgram.createAccount({
            fromPubkey: payer,
            newAccountPubkey: mintPubkey,
            space: MINT_SIZE,
            lamports: rentLamports,
            programId: TOKEN_PROGRAM_ID,
        }),
        createInitializeMintInstruction(mintPubkey, decimals, payer, payer, TOKEN_PROGRAM_ID),
        createCreateMetadataAccountV3Instruction(
            {
                metadata: metadataPda,
                mint: mintPubkey,
                mintAuthority: payer,
                payer,
                updateAuthority: payer,
            },
            {
                createMetadataAccountArgsV3: {
                    data: {
                        name,
                        symbol,
                        uri: metadataUri,
                        sellerFeeBasisPoints: 0,
                        creators: null,
                        collection: null,
                        uses: null,
                    },
                    isMutable: !revokeUpdate,
                    collectionDetails: null,
                },
            }
        ),
        createAssociatedTokenAccountInstruction(payer, userAta, payer, mintPubkey),
        createMintToInstruction(
            mintPubkey,
            userAta,
            payer,
            BigInt(Math.floor(supply)) * BigInt(10) ** BigInt(decimals)
        ),
    ];

    if (revokeMint) {
        instructions.push(createSetAuthorityInstruction(mintPubkey, payer, AuthorityType.MintTokens, null));
    }
    if (revokeFreeze) {
        instructions.push(createSetAuthorityInstruction(mintPubkey, payer, AuthorityType.FreezeAccount, null));
    }

    const signature = await sendAtomicTx(connection, payer, signTransaction, instructions, [mintKeypair]);
    return { mintAddress: mintPubkey.toBase58(), signature };
}

// 2. FETCH FULL ON-CHAIN TOKEN & METADATA TELEMETRY
export interface TokenTelemetry {
    mintAddress: string;
    supply: string;
    decimals: number;
    mintAuthority: string | null;
    freezeAuthority: string | null;
    updateAuthority: string | null;
    isMutable: boolean;
    name: string;
    symbol: string;
    uri: string;
    image: string;
    description: string;
}

export async function fetchTokenTelemetry(
    connection: Connection,
    mintAddressStr: string
): Promise<TokenTelemetry> {
    const mintPubkey = new PublicKey(mintAddressStr.trim());
    const mintInfo = await getMint(connection, mintPubkey);
    const metadataPda = getMetadataPda(mintPubkey);
    const metadataAccount = await connection.getAccountInfo(metadataPda);

    let name = 'Unknown Token';
    let symbol = 'UNKNOWN';
    let uri = '';
    let updateAuthority: string | null = null;
    let isMutable = false;
    let image = '';
    let description = '';

    if (metadataAccount) {
        const [metadata] = Metadata.deserialize(metadataAccount.data);
        name = metadata.data.name.replace(/\0/g, '').trim();
        symbol = metadata.data.symbol.replace(/\0/g, '').trim();
        uri = metadata.data.uri.replace(/\0/g, '').trim();
        updateAuthority = metadata.updateAuthority.toBase58();
        isMutable = metadata.isMutable;

        if (uri) {
            try {
                const res = await fetch(uri);
                if (res.ok) {
                    const json = await res.json();
                    image = json.image || '';
                    description = json.description || '';
                }
            } catch {
                // Ignore off-chain gateway fetch delays
            }
        }
    }

    const humanSupply = Number(mintInfo.supply / BigInt(10) ** BigInt(mintInfo.decimals)).toLocaleString();

    return {
        mintAddress: mintPubkey.toBase58(),
        supply: humanSupply,
        decimals: mintInfo.decimals,
        mintAuthority: mintInfo.mintAuthority ? mintInfo.mintAuthority.toBase58() : null,
        freezeAuthority: mintInfo.freezeAuthority ? mintInfo.freezeAuthority.toBase58() : null,
        updateAuthority,
        isMutable,
        name,
        symbol,
        uri,
        image,
        description,
    };
}

// 3. REVOKE MINT OR FREEZE AUTHORITY (0.1 SOL)
export async function revokeAuthorityOnChain(params: {
    connection: Connection;
    payer: PublicKey;
    signTransaction: (tx: Transaction) => Promise<Transaction>;
    mintAddress: string;
    type: 'mint' | 'freeze';
}): Promise<string> {
    const { connection, payer, signTransaction, mintAddress, type } = params;
    const mintPubkey = new PublicKey(mintAddress);
    const treasury = getRandomTreasuryWallet();
    const fee = type === 'mint' ? SOL_PRICING.REVOKE_MINT : SOL_PRICING.REVOKE_FREEZE;
    const authType = type === 'mint' ? AuthorityType.MintTokens : AuthorityType.FreezeAccount;

    return sendAtomicTx(connection, payer, signTransaction, [
        SystemProgram.transfer({
            fromPubkey: payer,
            toPubkey: treasury,
            lamports: solToLamports(fee),
        }),
        createSetAuthorityInstruction(mintPubkey, payer, authType, null),
    ]);
}

// 4. REVOKE UPDATE AUTHORITY / LOCK METADATA PERMANENTLY (0.1 SOL)
export async function revokeUpdateAuthorityOnChain(params: {
    connection: Connection;
    payer: PublicKey;
    signTransaction: (tx: Transaction) => Promise<Transaction>;
    mintAddress: string;
}): Promise<string> {
    const { connection, payer, signTransaction, mintAddress } = params;
    const mintPubkey = new PublicKey(mintAddress);
    const metadataPda = getMetadataPda(mintPubkey);
    const treasury = getRandomTreasuryWallet();

    return sendAtomicTx(connection, payer, signTransaction, [
        SystemProgram.transfer({
            fromPubkey: payer,
            toPubkey: treasury,
            lamports: solToLamports(SOL_PRICING.REVOKE_UPDATE),
        }),
        createUpdateMetadataAccountV2Instruction(
            { metadata: metadataPda, updateAuthority: payer },
            {
                updateMetadataAccountArgsV2: {
                    data: null,
                    updateAuthority: null,
                    primarySaleHappened: null,
                    isMutable: false,
                },
            }
        ),
    ]);
}

// 5. MINT MORE SUPPLY IN TOKEN CENTER (0.1 SOL)
export async function mintMoreSupplyOnChain(params: {
    connection: Connection;
    payer: PublicKey;
    signTransaction: (tx: Transaction) => Promise<Transaction>;
    mintAddress: string;
    amount: number;
    decimals: number;
}): Promise<string> {
    const { connection, payer, signTransaction, mintAddress, amount, decimals } = params;
    const mintPubkey = new PublicKey(mintAddress);
    const userAta = getAssociatedTokenAddressSync(mintPubkey, payer);
    const treasury = getRandomTreasuryWallet();

    const instructions: TransactionInstruction[] = [
        SystemProgram.transfer({
            fromPubkey: payer,
            toPubkey: treasury,
            lamports: solToLamports(SOL_PRICING.MINT_MORE_SUPPLY),
        }),
    ];

    const ataInfo = await connection.getAccountInfo(userAta);
    if (!ataInfo) {
        instructions.push(createAssociatedTokenAccountInstruction(payer, userAta, payer, mintPubkey));
    }

    const rawAmount = BigInt(Math.floor(amount)) * BigInt(10) ** BigInt(decimals);
    instructions.push(createMintToInstruction(mintPubkey, userAta, payer, rawAmount));

    return sendAtomicTx(connection, payer, signTransaction, instructions);
}

// 6. UPDATE TOKEN METADATA IN TOKEN CENTER (0.1 SOL)
export async function updateTokenMetadataOnChain(params: {
    connection: Connection;
    payer: PublicKey;
    signTransaction: (tx: Transaction) => Promise<Transaction>;
    mintAddress: string;
    name: string;
    symbol: string;
    uri: string;
}): Promise<string> {
    const { connection, payer, signTransaction, mintAddress, name, symbol, uri } = params;
    const mintPubkey = new PublicKey(mintAddress);
    const metadataPda = getMetadataPda(mintPubkey);
    const treasury = getRandomTreasuryWallet();
    return sendAtomicTx(connection, payer, signTransaction, [
        SystemProgram.transfer({
            fromPubkey: payer,
            toPubkey: treasury,
            lamports: solToLamports(SOL_PRICING.UPDATE_METADATA),
        }),
        createUpdateMetadataAccountV2Instruction(
            { metadata: metadataPda, updateAuthority: payer },
            {
                updateMetadataAccountArgsV2: {
                    data: {
                        name,
                        symbol,
                        uri,
                        sellerFeeBasisPoints: 0,
                        creators: null,
                        collection: null,
                        uses: null,
                    },
                    updateAuthority: payer,
                    primarySaleHappened: null,
                    isMutable: true,
                },
            }
        ),
    ]);
}