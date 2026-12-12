"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
    TrendingUp,
    TrendingDown,
    Activity,
    RefreshCw,
    ArrowUpRight,
    Rocket,
    BarChart3,
} from "lucide-react";

interface AssetConfig {
    id: string; // Coinbase product ID
    pair: string;
    symbol: string;
    name: string;
    accent: string;
}

const ASSETS: AssetConfig[] = [
    { id: "BTC-USD", pair: "BTC/USD", symbol: "BTC", name: "Bitcoin", accent: "#f59e0b" },
    { id: "ETH-USD", pair: "ETH/USD", symbol: "ETH", name: "Ethereum", accent: "#818cf8" },
    { id: "SOL-USD", pair: "SOL/USD", symbol: "SOL", name: "Solana", accent: "#34d399" },
    { id: "XRP-USD", pair: "XRP/USD", symbol: "XRP", name: "Ripple", accent: "#38bdf8" },
    { id: "LTC-USD", pair: "LTC/USD", symbol: "LTC", name: "Litecoin", accent: "#a1a1aa" },
    { id: "BCH-USD", pair: "BCH/USD", symbol: "BCH", name: "Bitcoin Cash", accent: "#4ade80" },
];

type Timeframe = "1H" | "24H" | "7D" | "30D";

const TIMEFRAME_CONFIG: Record<Timeframe, { granularity: number; limit: number }> = {
    "1H": { granularity: 60, limit: 60 },      // 1-min candles (60 pts)
    "24H": { granularity: 900, limit: 96 },    // 15-min candles (96 pts)
    "7D": { granularity: 3600, limit: 168 },   // 1-hr candles (168 pts)
    "30D": { granularity: 21600, limit: 120 }, // 6-hr candles (120 pts)
};

interface TickerStats {
    price: number;
    open24h: number;
    high24h: number;
    low24h: number;
    volume24h: number;
    changePct: number;
}

interface CandlePoint {
    timestamp: number;
    close: number;
}

export default function MarketTerminalPage() {
    const [selectedAsset, setSelectedAsset] = useState<AssetConfig>(ASSETS[2]); // Default to SOL/USD
    const [timeframe, setTimeframe] = useState<Timeframe>("24H");
    const [tickers, setTickers] = useState<Record<string, TickerStats>>({});
    const [candles, setCandles] = useState<CandlePoint[]>([]);
    const [hoverIndex, setHoverIndex] = useState<number | null>(null);
    const [loadingChart, setLoadingChart] = useState<boolean>(true);
    const [lastUpdated, setLastUpdated] = useState<string>("");

    // Fetch live 24h ticker stats for all 6 pairs
    const fetchAllTickers = async () => {
        try {
            const results = await Promise.all(
                ASSETS.map(async (asset) => {
                    const res = await fetch(
                        `https://coinbase.com{asset.id}/stats`
                    );
                    const data = await res.json();
                    const last = parseFloat(data.last);
                    const open = parseFloat(data.open);
                    const changePct = open > 0 ? ((last - open) / open) * 100 : 0;

                    return {
                        id: asset.id,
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

            const map: Record<string, TickerStats> = {};
            results.forEach((r) => {
                if (!isNaN(r.stats.price)) map[r.id] = r.stats;
            });
            setTickers(map);
            setLastUpdated(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
        } catch (err) {
            console.error("Failed to fetch market tickers:", err);
        }
    };

    // Fetch historical candles for the active chart
    const fetchChartCandles = async (assetId: string, tf: Timeframe) => {
        setLoadingChart(true);
        try {
            const { granularity, limit } = TIMEFRAME_CONFIG[tf];
            const res = await fetch(
                `https://coinbase.com{assetId}/candles?granularity=${granularity}`
            );
            const raw: number[][] = await res.json();

            if (Array.isArray(raw)) {
                // Coinbase returns [time, low, high, open, close, volume] newest first
                const formatted = raw
                    .slice(0, limit)
                    .reverse()
                    .map((c) => ({
                        timestamp: c[0] * 1000,
                        close: c[4],
                    }));
                setCandles(formatted);
            }
        } catch (err) {
            console.error("Failed to fetch chart candles:", err);
        } finally {
            setLoadingChart(false);
        }
    };

    // Initial load + 15-second live ticker polling
    useEffect(() => {
        fetchAllTickers();
        const interval = setInterval(fetchAllTickers, 15000);
        return () => clearInterval(interval);
    }, []);

    // Reload chart when asset or timeframe changes
    useEffect(() => {
        fetchChartCandles(selectedAsset.id, timeframe);
    }, [selectedAsset, timeframe]);

    const activeStats = tickers[selectedAsset.id];

    // Format currency cleanly based on asset price magnitude
    const formatPrice = (val?: number) => {
        if (val === undefined || isNaN(val)) return "---";
        return val >= 100
            ? val.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 })
            : val.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 3, maximumFractionDigits: 4 });
    };

    // SVG Chart Geometry Calculations
    const chartGeometry = useMemo(() => {
        if (candles.length < 2) return null;
        const width = 900;
        const height = 320;
        const padTop = 24;
        const padBottom = 24;

        const prices = candles.map((c) => c.close);
        const minPrice = Math.min(...prices);
        const maxPrice = Math.max(...prices);
        const range = maxPrice - minPrice || 1;

        const points = candles.map((c, idx) => {
            const x = (idx / (candles.length - 1)) * width;
            const y =
                padTop +
                (1 - (c.close - minPrice) / range) * (height - padTop - padBottom);
            return { x, y, ...c };
        });

        const linePath = points
            .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
            .join(" ");

        const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;
        const isPositive = candles[candles.length - 1].close >= candles[0].close;

        return { width, height, points, linePath, areaPath, minPrice, maxPrice, isPositive };
    }, [candles]);

    const hoveredPoint =
        hoverIndex !== null && chartGeometry ? chartGeometry.points[hoverIndex] : null;

    const displayPrice = hoveredPoint ? hoveredPoint.close : activeStats?.price;
    const isPositiveTrend = chartGeometry ? chartGeometry.isPositive : (activeStats?.changePct ?? 0) >= 0;

    return (
        <main className="min-h-screen bg-[#09090b] text-zinc-100 pb-20">
            <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
                {/* Top Terminal Banner */}
                <div className="mb-8 flex flex-col justify-between gap-4 border-b border-zinc-800 pb-6 sm:flex-row sm:items-center">
                    <div>
                        <div className="flex items-center gap-2.5">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-xs text-emerald-400">
                                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                                LIVE FEED
                            </span>
                            <span className="font-mono text-xs uppercase tracking-wider text-zinc-500">
                                SPOT MARKET TELEMETRY
                            </span>
                        </div>
                        <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                            Crypto Market Terminal
                        </h1>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="rounded-lg border border-zinc-800 bg-zinc-900/70 px-3 py-2 font-mono text-xs text-zinc-400">
                            SYNCED: <span className="text-zinc-200">{lastUpdated || "CONNECTING..."}</span>
                        </div>
                        <button
                            onClick={() => {
                                fetchAllTickers();
                                fetchChartCandles(selectedAsset.id, timeframe);
                            }}
                            className="flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-300 transition hover:border-zinc-700 hover:text-white"
                        >
                            <RefreshCw className="h-3.5 w-3.5" />
                            Refresh
                        </button>
                    </div>
                </div>

                {/* 6-Asset Stock-Style Watchlist Grid */}
                <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    {ASSETS.map((asset) => {
                        const stats = tickers[asset.id];
                        const isSelected = selectedAsset.id === asset.id;
                        const isUp = (stats?.changePct ?? 0) >= 0;

                        return (
                            <button
                                key={asset.id}
                                onClick={() => setSelectedAsset(asset)}
                                className={`group flex flex-col justify-between rounded-xl border p-4 text-left transition-all ${isSelected
                                        ? "border-emerald-500/60 bg-zinc-900 shadow-[0_0_20px_rgba(16,185,129,0.08)]"
                                        : "border-zinc-800 bg-zinc-900/50 hover:border-zinc-700 hover:bg-zinc-900"
                                    }`}
                            >
                                <div className="flex items-center justify-between">
                                    <span className="font-mono text-xs font-bold tracking-wider text-zinc-200">
                                        {asset.pair}
                                    </span>
                                    {stats && (
                                        <span
                                            className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 font-mono text-[11px] font-medium ${isUp
                                                    ? "bg-emerald-500/10 text-emerald-400"
                                                    : "bg-rose-500/10 text-rose-400"
                                                }`}
                                        >
                                            {isUp ? "+" : ""}
                                            {stats.changePct.toFixed(2)}%
                                        </span>
                                    )}
                                </div>

                                <div className="mt-3">
                                    <div className="font-mono text-lg font-semibold text-white">
                                        {formatPrice(stats?.price)}
                                        {asset.name}


                                        );
})}
                                        {/* Main Stock-Style Interactive Chart & Market Depth Panel /}

{/ Left 2 Columns: Primary Price Chart /}

{/ Chart Header & Timeframe Switcher */}



                                        {selectedAsset.name}

                                        {selectedAsset.pair}

                                        {formatPrice(displayPrice)}

                                        {activeStats && !hoveredPoint && (
                                            <span
                                                className={flex items-center gap-1 font-mono text-sm font-semibold ${ activeStats.changePct >= 0 ? "text-emerald-400" : "text-rose-400"}}
>
                                        {activeStats.changePct >= 0 ? (

                                        ): (

                                            )}
                                        {activeStats.changePct >= 0 ? "+" : ""}
                                        {activeStats.changePct.toFixed(2)}% (24H)

)}
                                        {hoveredPoint && (

                                            {
                                                new Date(hoveredPoint.timestamp).toLocaleString([], {
                                                    month: "short",
                                                    day: "numeric",
                                                    hour: "2-digit",
                                                    minute: "2-digit",
                                                })
                                            }

                                        )}

                                        {/* Timeframe Selector Buttons */}

                                        {(["1H", "24H", "7D", "30D"] as Timeframe[]).map((tf) => (
                                            <button
                                                key={tf}
                                                onClick={() => setTimeframe(tf)}
                                                className={rounded - md px-3 py-1 font-mono text-xs font-semibold transition ${ timeframe === tf ? "bg-zinc-800 text-emerald-400" : "text-zinc-400 hover:text-zinc-200"}}
>
                                        {tf}

))}

                                        {/* Interactive SVG Area Chart */}

                                        {loadingChart || !chartGeometry ? (


                                            Loading {selectedAsset.pair} Market Data...

                                        ) : (
                                        <svg
                                            viewBox={0 0 ${chartGeometry.width} ${chartGeometry.height}}
                                        className="h-full w-full overflow-visible"
                                        preserveAspectRatio="none"
                                        onMouseLeave={() => setHoverIndex(null)}
                                        onMouseMove={(e) => {
                                            const rect = e.currentTarget.getBoundingClientRect();
                                            const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                                            const idx = Math.round(relX * (chartGeometry.points.length - 1));
                                            setHoverIndex(idx);
                                        }}
>


                                        <stop
                                            offset="0%"
                                            stopColor={isPositiveTrend ? "#10b981" : "#f43f5e"}
                                            stopOpacity="0.28"
                                        />
                                        <stop
                                            offset="100%"
                                            stopColor={isPositiveTrend ? "#10b981" : "#f43f5e"}
                                            stopOpacity="0.0"
                                        />

                                        {/* Subtle Horizontal Grid Lines */}
                                        {[0.2, 0.5, 0.8].map((ratio) => (
                                            <line
                                                key={ratio}
                                                x1={0}
                                                y1={chartGeometry.height * ratio}
                                                x2={chartGeometry.width}
                                                y2={chartGeometry.height * ratio}
                                                stroke="#27272a"
                                                strokeDasharray="4 4"
                                                strokeWidth="1"
                                            />
                                        ))}
                                        {/* Shaded Area Under Curve */}
                                        {/* Main Price Line */}
                                        <path
                                            d={chartGeometry.linePath}
                                            fill="none"
                                            stroke={isPositiveTrend ? "#10b981" : "#f43f5e"}
                                            strokeWidth="2.5"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        />
                                        {/* Interactive Hover Crosshair & Dot */}
                                        {hoveredPoint && (


                                            <circle
                                                cx={hoveredPoint.x}
                                                cy={hoveredPoint.y}
                                                r="5"
                                                fill={isPositiveTrend ? "#10b981" : "#f43f5e"}
                                                stroke="#09090b"
                                                strokeWidth="2"
                                            />

                                        )}

)}
                                        {/* Chart Range Footer */}
                                        {chartGeometry && (


                                            PERIOD LOW:{" "}
                                        {formatPrice(chartGeometry.minPrice)}


                                        PERIOD HIGH:{" "}
                                        {formatPrice(chartGeometry.maxPrice)}


)}
                                        {/* Right Column: Stock-Style Key Statistics & Token Launch CTA /}

{/ Key Telemetry Panel */}




                                        24H Market Telemetry ({selectedAsset.symbol})

                                        24H OPEN

                                        {formatPrice(activeStats?.open24h)}



                                        24H HIGH

                                        {formatPrice(activeStats?.high24h)}



                                        24H LOW

                                        {formatPrice(activeStats?.low24h)}



                                        24H VOLUME ({selectedAsset.symbol})

                                        {activeStats
                                            ? activeStats.volume24h.toLocaleString("en-US", {
                                                maximumFractionDigits: 2,
                                            })
                                            : "---"}



                                        {/* Integrated Ecosystem Call-To-Action Card */}


                                        Solana SPL Engine


                                        Ready to Launch Your Own SPL Token?
                                        Deploy a custom Solana token with instant IPFS metadata, authority locks, and full Command Center control in under 60 seconds.
                                        Launch Token Creator
                                        );
}