import { NextResponse } from "next/server";

const PRODUCTS = ["BTC-USD", "ETH-USD", "SOL-USD", "XRP-USD", "LTC-USD", "BCH-USD"];

export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const asset = searchParams.get("asset") || "SOL-USD";
    const granularity = searchParams.get("granularity") || "900";

    try {
        // 1. Fetch 24h stats for all 6 assets in parallel
        const statsResults = await Promise.all(
            PRODUCTS.map(async (id) => {
                const res = await fetch(
                    "https://coinbase.com" + id + "/stats",
                    { next: { revalidate: 10 } }
                );
                if (!res.ok) return { id, stats: null };
                const data = await res.json();
                const last = parseFloat(data.last);
                const open = parseFloat(data.open);
                const changePct = open > 0 ? ((last - open) / open) * 100 : 0;

                return {
                    id,
                    stats: {
                        price: last,
                        open24h: open,
                        high24h: parseFloat(data.high),
                        low24h: parseFloat(data.low),
                        volume24h: parseFloat(data.volume),
                        changePct,
                    },
                };
            })
        );

        const tickers: Record<string, unknown> = {};
        statsResults.forEach((item) => {
            if (item.stats && !isNaN(item.stats.price)) {
                tickers[item.id] = item.stats;
            }
        });

        // 2. Fetch historical candles for the selected asset
        const candleRes = await fetch(
            "https://coinbase.com" +
            asset +
            "/candles?granularity=" +
            granularity,
            { next: { revalidate: 15 } }
        );

        let candles: { timestamp: number; close: number }[] = [];
        if (candleRes.ok) {
            const raw: number[][] = await candleRes.json();
            if (Array.isArray(raw)) {
                candles = raw.map((c) => ({
                    timestamp: c[0] * 1000,
                    close: c[4],
                }));
            }
        }

        return NextResponse.json({ tickers, candles });
    } catch (error) {
        console.error("Market API proxy error:", error);
        return NextResponse.json(
            { error: "Failed to load market telemetry" },
            { status: 500 }
        );
    }
}
