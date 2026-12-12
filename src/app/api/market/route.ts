import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const ASSETS = [
    { id: "BTC-USD", sym: "BTC" },
    { id: "ETH-USD", sym: "ETH" },
    { id: "SOL-USD", sym: "SOL" },
    { id: "XRP-USD", sym: "XRP" },
    { id: "LTC-USD", sym: "LTC" },
    { id: "BCH-USD", sym: "BCH" },
];

export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const asset = searchParams.get("asset") || "SOL-USD";
    const granularity = parseInt(searchParams.get("granularity") || "900", 10);
    const sym = asset.split("-")[0] || "SOL";

    const tickers: Record<
        string,
        {
            price: number;
            open24h: number;
            high24h: number;
            low24h: number;
            volume24h: number;
            changePct: number;
        }
    > = {};

    let candles: { timestamp: number; close: number }[] = [];

    try {
        // 1. Primary Source: CryptoCompare Multi-Symbol Price Full (No API key, zero Vercel IP blocks)
        const fsyms = ASSETS.map((a) => a.sym).join(",");
        const statsUrl =
            "https://cryptocompare.com" +
            fsyms +
            "&tsyms=USD";

        const statsRes = await fetch(statsUrl, { cache: "no-store" });
        if (statsRes.ok) {
            const statsJson = await statsRes.json();
            const rawMap = statsJson?.RAW || {};

            ASSETS.forEach((item) => {
                const usd = rawMap[item.sym]?.USD;
                if (usd && typeof usd.PRICE === "number") {
                    tickers[item.id] = {
                        price: usd.PRICE,
                        open24h: usd.OPEN24HOUR || usd.PRICE,
                        high24h: usd.HIGH24HOUR || usd.PRICE,
                        low24h: usd.LOW24HOUR || usd.PRICE,
                        volume24h: usd.VOLUME24HOUR || 0,
                        changePct: usd.CHANGEPCT24HOUR || 0,
                    };
                }
            });
        }

        // 2. Fetch Historical Candles for Selected Asset based on granularity
        let histEndpoint = "histominute";
        let aggregate = 15;
        let limit = 96;

        if (granularity === 60) {
            histEndpoint = "histominute";
            aggregate = 1;
            limit = 60;
        } else if (granularity === 900) {
            histEndpoint = "histominute";
            aggregate = 15;
            limit = 96;
        } else if (granularity === 3600) {
            histEndpoint = "histohour";
            aggregate = 1;
            limit = 168;
        } else {
            histEndpoint = "histohour";
            aggregate = 6;
            limit = 120;
        }

        const candleUrl =
            "https://cryptocompare.com" +
            histEndpoint +
            "?fsym=" +
            sym +
            "&tsym=USD&limit=" +
            limit +
            "&aggregate=" +
            aggregate;

        const candleRes = await fetch(candleUrl, { cache: "no-store" });
        if (candleRes.ok) {
            const candleJson = await candleRes.json();
            const list = candleJson?.Data?.Data;
            if (Array.isArray(list)) {
                // Return newest-first so page.tsx .slice(0, limit).reverse() orders oldest -> newest
                candles = list
                    .filter((c: { close: number }) => typeof c.close === "number" && c.close > 0)
                    .reverse()
                    .map((c: { time: number; close: number }) => ({
                        timestamp: c.time * 1000,
                        close: c.close,
                    }));
            }
        }

        return NextResponse.json({ tickers, candles });
    } catch (error) {
        console.error("Market API error:", error);
        return NextResponse.json({ tickers, candles }, { status: 200 });
    }
}
