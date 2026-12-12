import {
    Connection,
    PublicKey,
    SystemProgram,
    Transaction,
    TransactionInstruction,
} from '@solana/web3.js';
import {
    getMint,
    createSetAuthorityInstruction,
    AuthorityType,
    getAssociatedTokenAddressSync,
    createAssociatedTokenAccountInstruction,
    createMintToInstruction,
} from '@solana/spl-token';
import {
    createUpdateMetadataAccountV2Instruction,
    PROGRAM_ID as METADATA_PROGRAM_ID,
} from '@metaplex-foundation/mpl-token-metadata';
import { SOL_PRICING, solToLamports, getRandomTreasuryWallet } from '@/config/pricing';

export interface OnChainTokenDetails {
    mintAddress: string;
    supply: string;
    rawSupply: bigint;
    decimals: number;
    mintAuthority: string | null;
    freezeAuthority: string | null;
    updateAuthority: string | null;
    isMutable: boolean;
    name: string;
    symbol: string;
    uri: string;
    image?: string;
    description?: string;
}

function getMetadataPda(mintPubkey: PublicKey): PublicKey {
    const [pda] = PublicKey.findProgramAddressSync(
        [Buffer.from('metadata'), METADATA_PROGRAM_ID.toBuffer(), mintPubkey.toBuffer()],
        METADATA_PROGRAM_ID
    );
    return pda;
}

export async function fetchTokenDetails(
    connection: Connection,
    mintAddressStr: string
): Promise<OnChainTokenDetails> {
    const mintPubkey = new PublicKey(mintAddressStr.trim());
    const mintInfo = await getMint(connection, mintPubkey);
    const metadataPda = getMetadataPda(mintPubkey);
    const accountInfo = await connection.getAccountInfo(metadataPda);

    let name = 'Unknown Token';
    let symbol = 'UNKNOWN';
    let uri = '';
    let updateAuthority: string | null = null;
    let isMutable = false;

    if (accountInfo) {
        const data = accountInfo.data;
        updateAuthority = new PublicKey(data.subarray(1, 33)).toBase58();
        let offset = 65;

        const nameLen = data.readUInt32LE(offset);
        offset += 4;
        name = data.subarray(offset, offset + nameLen).toString('utf8').replace(/\0/g, '').trim();
        offset += nameLen;

        const symbolLen = data.readUInt32LE(offset);
        offset += 4;
        symbol = data.subarray(offset, offset + symbolLen).toString('utf8').replace(/\0/g, '').trim();
        offset += symbolLen;

        const uriLen = data.readUInt32LE(offset);
        offset += 4;
        uri = data.subarray(offset, offset + uriLen).toString('utf8').replace(/\0/g, '').trim();
        offset += uriLen;

        // Skip sellerFeeBasisPoints (2) + creators Option<Vec>
        offset += 2;
        const hasCreators = data[offset] === 1;
        offset += 1;
        if (hasCreators) {
            const creatorsCount = data.readUInt32LE(offset);
            offset += 4 + creatorsCount * 34;
        }
        // Skip primarySaleHappened (1)
        offset += 1;
        isMutable = data[offset] === 1;
    }

    let image = '';
    let description = '';
    if (uri) {
        try {
            const res = await fetch(uri);
            if (res.ok) {
                const json = await res.json();
                image = json.image || '';
                description = json.description || '';
            }
        } catch {
            // Ignore off-chain fetch failures
        }
    }

    const divisor = BigInt(10) ** BigInt(mintInfo.decimals);
    const wholeTokens = mintInfo.supply / divisor;

    return {
        mintAddress: mintPubkey.toBase58(),
        supply: wholeTokens.toLocaleString(),
        rawSupply: mintInfo.supply,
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

async function sendUpchargedTransaction(
    connection: Connection,
    payer: PublicKey,
    signTransaction: (tx: Transaction) => Promise<Transaction>,
    feeSol: number,
    actionInstructions: TransactionInstruction[]
): Promise<string> {
    const treasury = getRandomTreasuryWallet();
    const tx = new Transaction();

    tx.add(
        SystemProgram.transfer({
            fromPubkey: payer,
            toPubkey: treasury,
            lamports: solToLamports(feeSol),
        }),
        ...actionInstructions
    );

    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
    tx.recentBlockhash = blockhash;
    tx.feePayer = payer;

    const signed = await signTransaction(tx);
    const signature = await connection.sendRawTransaction(signed.serialize(), {
        skipPreflight: false,
        preflightCommitment: 'confirmed',
    });

    await connection.confirmTransaction({ signature, blockhash, lastValidBlockHeight }, 'confirmed');
    return signature;
}

export async function revokeTokenAuthority(
    connection: Connection,
    payer: PublicKey,
    signTransaction: (tx: Transaction) => Promise<Transaction>,
    mintAddressStr: string,
    type: 'mint' | 'freeze' | 'update',
    currentToken: OnChainTokenDetails
): Promise<string> {
    const mintPubkey = new PublicKey(mintAddressStr);

    if (type === 'mint') {
        const ix = createSetAuthorityInstruction(mintPubkey, payer, AuthorityType.MintTokens, null);
        return sendUpchargedTransaction(connection, payer, signTransaction, SOL_PRICING.REVOKE_MINT, [ix]);
    }

    if (type === 'freeze') {
        const ix = createSetAuthorityInstruction(mintPubkey, payer, AuthorityType.FreezeAccount, null);
        return sendUpchargedTransaction(connection, payer, signTransaction, SOL_PRICING.REVOKE_FREEZE, [ix]);
    }

    const metadataPda = getMetadataPda(mintPubkey);
    const ix = createUpdateMetadataAccountV2Instruction(
        { metadata: metadataPda, updateAuthority: payer },
        {
            updateMetadataAccountArgsV2: {
                data: {
                    name: currentToken.name,
                    symbol: currentToken.symbol,
                    uri: currentToken.uri,
                    sellerFeeBasisPoints: 0,
                    creators: null,
                    collection: null,
                    uses: null,
                },
                updateAuthority: payer,
                primarySaleHappened: null,
                isMutable: false,
            },
        }
    );
    return sendUpchargedTransaction(connection, payer, signTransaction, SOL_PRICING.REVOKE_UPDATE, [ix]);
}

export async function mintAdditionalSupply(
    connection: Connection,
    payer: PublicKey,
    signTransaction: (tx: Transaction) => Promise<Transaction>,
    mintAddressStr: string,
    amountWholeTokens: number,
    decimals: number
): Promise<string> {
    const mintPubkey = new PublicKey(mintAddressStr);
    const ata = getAssociatedTokenAddressSync(mintPubkey, payer);
    const instructions: TransactionInstruction[] = [];

    const ataInfo = await connection.getAccountInfo(ata);
    if (!ataInfo) {
        instructions.push(createAssociatedTokenAccountInstruction(payer, ata, payer, mintPubkey));
    }

    const rawAmount = BigInt(Math.floor(amountWholeTokens)) * BigInt(10) ** BigInt(decimals);
    instructions.push(createMintToInstruction(mintPubkey, ata, payer, rawAmount));

    return sendUpchargedTransaction(
        connection,
        payer,
        signTransaction,
        SOL_PRICING.MINT_MORE_SUPPLY,
        instructions
    );
}

export async function updateTokenOnChainMetadata(
    connection: Connection,
    payer: PublicKey,
    signTransaction: (tx: Transaction) => Promise<Transaction>,
    mintAddressStr: string,
    newName: string,
    newSymbol: string,
    newUri: string,
    isMutable: boolean
): Promise<string> {
    const mintPubkey = new PublicKey(mintAddressStr);
    const metadataPda = getMetadataPda(mintPubkey);

    const ix = createUpdateMetadataAccountV2Instruction(
        { metadata: metadataPda, updateAuthority: payer },
        {
            updateMetadataAccountArgsV2: {
                data: {
                    name: newName,
                    symbol: newSymbol,
                    uri: newUri,
                    sellerFeeBasisPoints: 0,
                    creators: null,
                    collection: null,
                    uses: null,
                },
                updateAuthority: payer,
                primarySaleHappened: null,
                isMutable,
            },
        }
    );

    return sendUpchargedTransaction(
        connection,
        payer,
        signTransaction,
        SOL_PRICING.UPDATE_METADATA,
        [ix]
    );
}
