import { NextResponse } from "next/server";

const PAIRS = [
    { id: "BTC-USD", kraken: "XXBTZUSD" },
    { id: "ETH-USD", kraken: "XETHZUSD" },
    { id: "SOL-USD", kraken: "SOLUSD" },
    { id: "XRP-USD", kraken: "XXRPZUSD" },
    { id: "LTC-USD", kraken: "XLTCZUSD" },
    { id: "BCH-USD", kraken: "BCHUSD" },
];

const KRAKEN_HOST = ["https://api", "kraken", "com"].join(".");

export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const asset = searchParams.get("asset") || "SOL-USD";
    const granularity = parseInt(searchParams.get("granularity") || "900", 10);

    const selected = PAIRS.find((p) => p.id === asset) || PAIRS[2];
    const intervalMinutes = Math.max(1, Math.round(granularity / 60));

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
        // 1. Fetch all 6 live tickers from Kraken in one request
        const pairList = PAIRS.map((p) => p.kraken).join(",");
        const tickerRes = await fetch(
            KRAKEN_HOST + "/0/public/Ticker?pair=" + pairList,
            { cache: "no-store" }
        );

        if (tickerRes.ok) {
            const tickerJson = await tickerRes.json();
            const result = tickerJson?.result || {};

            PAIRS.forEach((item) => {
                const info = result[item.kraken];
                if (info && info.c && info.o) {
                    const price = parseFloat(info.c[0]);
                    const open24h = parseFloat(info.o);
                    const high24h = parseFloat(info.h[1]);
                    const low24h = parseFloat(info.l[1]);
                    const volume24h = parseFloat(info.v[1]);
                    const changePct =
                        open24h > 0 ? ((price - open24h) / open24h) * 100 : 0;

                    tickers[item.id] = {
                        price,
                        open24h,
                        high24h,
                        low24h,
                        volume24h,
                        changePct,
                    };
                }
            });
        }

        // 2. Fetch historical OHLC candles for the selected coin
        const ohlcRes = await fetch(
            KRAKEN_HOST +
            "/0/public/OHLC?pair=" +
            selected.kraken +
            "&interval=" +
            intervalMinutes,
            { cache: "no-store" }
        );

        if (ohlcRes.ok) {
            const ohlcJson = await ohlcRes.json();
            const rawCandles = ohlcJson?.result?.[selected.kraken];
            if (Array.isArray(rawCandles)) {
                // Return newest-first so market/page.tsx .slice(0, limit).reverse() renders oldest -> newest
                candles = rawCandles
                    .slice(-170)
                    .reverse()
                    .map((c: [number, string, string, string, string]) => ({
                        timestamp: c[0] * 1000,
                        close: parseFloat(c[4]),
                    }));
            }
        }

        return NextResponse.json({ tickers, candles });
    } catch (err) {
        console.error("Kraken market feed error:", err);
        return NextResponse.json({ tickers, candles }, { status: 200 });
    }
}
