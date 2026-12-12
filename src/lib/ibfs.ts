export interface TokenMetadataInput {
    file: File;
    name: string;
    symbol: string;
    description?: string;
    website?: string;
    twitter?: string;
    telegram?: string;
}

export async function uploadTokenMetadataToIpfs({
    file,
    name,
    symbol,
    description = '',
    website = '',
    twitter = '',
    telegram = '',
}: TokenMetadataInput): Promise<{ metadataUri: string }> {
    const jwt = process.env.NEXT_PUBLIC_PINATA_JWT;
    if (!jwt) {
        throw new Error('Missing NEXT_PUBLIC_PINATA_JWT environment variable.');
    }

    // 1. Upload image file to Pinata
    const imageFormData = new FormData();
    imageFormData.append('file', file);

    const imgRes = await fetch('https://pinata.cloud', {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${jwt}`,
        },
        body: imageFormData,
    });

    if (!imgRes.ok) {
        const errText = await imgRes.text();
        throw new Error(`Failed to upload token logo to Pinata: ${errText}`);
    }

    const imgData = await imgRes.json();
    const imageUri = `https://pinata.cloud{imgData.IpfsHash}`;

    // 2. Upload Metaplex-standard JSON metadata
    const metadata = {
        name,
        symbol,
        description,
        image: imageUri,
        external_url: website || undefined,
        extensions: {
            website: website || undefined,
            twitter: twitter || undefined,
            telegram: telegram || undefined,
        },
    };

    const jsonRes = await fetch('https://pinata.cloud', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${jwt}`,
        },
        body: JSON.stringify({
            pinataContent: metadata,
            pinataMetadata: { name: `${symbol}-metadata.json` },
        }),
    });

    if (!jsonRes.ok) {
        const errText = await jsonRes.text();
        throw new Error(`Failed to upload metadata JSON to Pinata: ${errText}`);
    }

    const jsonData = await jsonRes.json();
    return {
        metadataUri: `https://pinata.cloud{jsonData.IpfsHash}`,
    };
}
