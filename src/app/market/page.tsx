"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
    TrendingUp,
    TrendingDown,
    RefreshCw,
    ArrowUpRight,
    Rocket,
    BarChart3,
} from "lucide-react";

interface AssetConfig {
    id: string;
    pair: string;
    symbol: string;
    name: string;
}

const ASSETS: AssetConfig[] = [
    { id: "BTC-USD", pair: "BTC/USD", symbol: "BTC", name: "Bitcoin" },
    { id: "ETH-USD", pair: "ETH/USD", symbol: "ETH", name: "Ethereum" },
    { id: "SOL-USD", pair: "SOL/USD", symbol: "SOL", name: "Solana" },
    { id: "XRP-USD", pair: "XRP/USD", symbol: "XRP", name: "Ripple" },
    { id: "LTC-USD", pair: "LTC/USD", symbol: "LTC", name: "Litecoin" },
    { id: "BCH-USD", pair: "BCH/USD", symbol: "BCH", name: "Bitcoin Cash" },
];

type Timeframe = "1H" | "24H" | "7D" | "30D";

const TIMEFRAME_CONFIG: Record<Timeframe, { granularity: number; limit: number }> = {
    "1H": { granularity: 60, limit: 60 },
    "24H": { granularity: 900, limit: 96 },
    "7D": { granularity: 3600, limit: 168 },
    "30D": { granularity: 21600, limit: 120 },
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
    const [selectedAsset, setSelectedAsset] = useState<AssetConfig>(ASSETS[2]);
    const [timeframe, setTimeframe] = useState<Timeframe>("24H");
    const [tickers, setTickers] = useState<Record<string, TickerStats>>({});
    const [candles, setCandles] = useState<CandlePoint[]>([]);
    const [hoverIndex, setHoverIndex] = useState<number | null>(null);
    const [loadingChart, setLoadingChart] = useState<boolean>(true);
    const [lastUpdated, setLastUpdated] = useState<string>("");

    const fetchAllTickers = async () => {
        try {
            const results = await Promise.all(
                ASSETS.map(async (asset) => {
                    const url = "https://coinbase.com" + asset.id + "/stats";
                    const res = await fetch(url);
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
            setLastUpdated(
                new Date().toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                })
            );
        } catch (err) {
            console.error("Failed to fetch market tickers:", err);
        }
    };

    const fetchChartCandles = async (assetId: string, tf: Timeframe) => {
        setLoadingChart(true);
        try {
            const { granularity, limit } = TIMEFRAME_CONFIG[tf];
            const url =
                "https://coinbase.com" +
                assetId +
                "/candles?granularity=" +
                granularity;
            const res = await fetch(url);
            const raw: number[][] = await res.json();

            if (Array.isArray(raw)) {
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

    useEffect(() => {
        fetchAllTickers();
        const interval = setInterval(fetchAllTickers, 15000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        fetchChartCandles(selectedAsset.id, timeframe);
    }, [selectedAsset, timeframe]);

    const activeStats = tickers[selectedAsset.id];

    const formatPrice = (val?: number) => {
        if (val === undefined || isNaN(val)) return "---";
        return val >= 100
            ? val.toLocaleString("en-US", {
                style: "currency",
                currency: "USD",
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
            })
            : val.toLocaleString("en-US", {
                style: "currency",
                currency: "USD",
                minimumFractionDigits: 3,
                maximumFractionDigits: 4,
            });
    };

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
            .map((p, i) => (i === 0 ? "M " : "L ") + p.x.toFixed(2) + " " + p.y.toFixed(2))
            .join(" ");

        const areaPath = linePath + " L " + width + " " + height + " L 0 " + height + " Z";
        const isPositive = candles[candles.length - 1].close >= candles[0].close;

        return {
            width,
            height,
            points,
            linePath,
            areaPath,
            minPrice,
            maxPrice,
            isPositive,
        };
    }, [candles]);

    const hoveredPoint =
        hoverIndex !== null && chartGeometry ? chartGeometry.points[hoverIndex] : null;

    const displayPrice = hoveredPoint ? hoveredPoint.close : activeStats?.price;
    const isPositiveTrend = chartGeometry
        ? chartGeometry.isPositive
        : (activeStats?.changePct ?? 0) >= 0;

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
                            SYNCED:{" "}
                            <span className="text-zinc-200">{lastUpdated || "CONNECTING..."}</span>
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

                        const cardClass = isSelected
                            ? "group flex flex-col justify-between rounded-xl border border-emerald-500/60 bg-zinc-900 p-4 text-left transition-all shadow-[0_0_20px_rgba(16,185,129,0.08)]"
                            : "group flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 text-left transition-all hover:border-zinc-700 hover:bg-zinc-900";

                        const badgeClass = isUp
                            ? "inline-flex items-center gap-0.5 rounded bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[11px] font-medium text-emerald-400"
                            : "inline-flex items-center gap-0.5 rounded bg-rose-500/10 px-1.5 py-0.5 font-mono text-[11px] font-medium text-rose-400";

                        return (
                            <button
                                key={asset.id}
                                onClick={() => setSelectedAsset(asset)}
                                className={cardClass}
                            >
                                <div className="flex items-center justify-between">
                                    <span className="font-mono text-xs font-bold tracking-wider text-zinc-200">
                                        {asset.pair}
                                    </span>
                                    {stats && (
                                        <span className={badgeClass}>
                                            {isUp ? "+" : ""}
                                            {stats.changePct.toFixed(2)}%
                                        </span>
                                    )}
                                </div>

                                <div className="mt-3">
                                    <div className="font-mono text-lg font-semibold text-white">
                                        {formatPrice(stats?.price)}
                                    </div>
                                    <div className="mt-0.5 text-xs text-zinc-500">{asset.name}</div>
                                </div>
                            </button>
                        );
                    })}
                </div>

                {/* Main Stock-Style Interactive Chart & Market Depth Panel */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    {/* Left 2 Columns: Primary Price Chart */}
                    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 backdrop-blur-md lg:col-span-2">
                        {/* Chart Header & Timeframe Switcher */}
                        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                            <div>
                                <div className="flex items-center gap-2">
                                    <h2 className="text-lg font-bold text-white">
                                        {selectedAsset.name}
                                    </h2>
                                    <span className="rounded border border-zinc-700 bg-zinc-800 px-2 py-0.5 font-mono text-xs text-zinc-300">
                                        {selectedAsset.pair}
                                    </span>
                                </div>

                                <div className="mt-2 flex items-baseline gap-3">
                                    <div className="font-mono text-3xl font-bold text-white sm:text-4xl">
                                        {formatPrice(displayPrice)}
                                    </div>

                                    {activeStats && !hoveredPoint && (
                                        <div
                                            className={
                                                activeStats.changePct >= 0
                                                    ? "flex items-center gap-1 font-mono text-sm font-semibold text-emerald-400"
                                                    : "flex items-center gap-1 font-mono text-sm font-semibold text-rose-400"
                                            }
                                        >
                                            {activeStats.changePct >= 0 ? (
                                                <TrendingUp className="h-4 w-4" />
                                            ) : (
                                                <TrendingDown className="h-4 w-4" />
                                            )}
                                            {activeStats.changePct >= 0 ? "+" : ""}
                                            {activeStats.changePct.toFixed(2)}% (24H)
                                        </div>
                                    )}

                                    {hoveredPoint && (
                                        <div className="font-mono text-xs text-zinc-400">
                                            {new Date(hoveredPoint.timestamp).toLocaleString([], {
                                                month: "short",
                                                day: "numeric",
                                                hour: "2-digit",
                                                minute: "2-digit",
                                            })}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Timeframe Selector Buttons */}
                            <div className="flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-950 p-1">
                                {(["1H", "24H", "7D", "30D"] as Timeframe[]).map((tf) => (
                                    <button
                                        key={tf}
                                        onClick={() => setTimeframe(tf)}
                                        className={
                                            timeframe === tf
                                                ? "rounded-md bg-zinc-800 px-3 py-1 font-mono text-xs font-semibold text-emerald-400 transition"
                                                : "rounded-md px-3 py-1 font-mono text-xs font-semibold text-zinc-400 transition hover:text-zinc-200"
                                        }
                                    >
                                        {tf}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Interactive SVG Area Chart */}
                <div className="relative mt-6 h-[320px] w-full select-none">
                    {loadingChart || !chartGeometry ? (
                        <div className="flex h-full items-center justify-center font-mono text-xs uppercase tracking-wider text-zinc-500">
                            Loading {selectedAsset.pair} Market Data...
                        </div>
                    ) : (
                        <svg

                            viewBox={"0 0 " + chartGeometry.width + " " + chartGeometry.height}
                            className="h-full w-full overflow-visible"
                            preserveAspectRatio="none"
                            onMouseLeave={() => setHoverIndex(null)}
                            onMouseMove={(e) => {
                                const rect = e.currentTarget.getBoundingClientRect();
                                const relX = Math.max(
                                    0,
                                    Math.min(1, (e.clientX - rect.left) / rect.width)
                                );
                                const idx = Math.round(
                                    relX * (chartGeometry.points.length - 1)
                                );
                                setHoverIndex(idx);
                            }}
                        >
                            <defs>
                                <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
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
                                </linearGradient>
                            </defs>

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

                            <path d={chartGeometry.areaPath} fill="url(#chartGradient)" />

                            <path
                                d={chartGeometry.linePath}
                                fill="none"
                                stroke={isPositiveTrend ? "#10b981" : "#f43f5e"}
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />

                            {hoveredPoint && (
                                <g>
                                    <line
                                        x1={hoveredPoint.x}
                                        y1={0}
                                        x2={hoveredPoint.x}
                                        y2={chartGeometry.height}
                                        stroke="#52525b"
                                        strokeDasharray="3 3"
                                        strokeWidth="1"
                                    />
                                    <circle
                                        cx={hoveredPoint.x}
                                        cy={hoveredPoint.y}
                                        r="5"
                                        fill={isPositiveTrend ? "#10b981" : "#f43f5e"}
                                        stroke="#09090b"
                                        strokeWidth="2"
                                    />
                                </g>
                            )}
                        </svg>
                    )}
                </div>

                {/* Chart Range Footer */}
                {chartGeometry && (
                    <div className="mt-4 flex items-center justify-between border-t border-zinc-800/80 pt-3 font-mono text-xs text-zinc-400">
                        <span>
                            PERIOD LOW:{" "}
                            <strong className="text-zinc-200">
                                {formatPrice(chartGeometry.minPrice)}
                            </strong>
                        </span>
                        <span>
                            PERIOD HIGH:{" "}
                            <strong className="text-zinc-200">
                                {formatPrice(chartGeometry.maxPrice)}
                            </strong>
                        </span>
                    </div>
                )}
            </div>

            {/* Right Column: Stock-Style Key Statistics & Token Launch CTA */}
            <div className="flex flex-col justify-between gap-6">
                {/* Key Telemetry Panel */}
                <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
                    <div className="flex items-center gap-2 border-b border-zinc-800 pb-4">
                        <BarChart3 className="h-4 w-4 text-emerald-400" />
                        <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                            24H Market Telemetry ({selectedAsset.symbol})
                        </h3>
                    </div>

                    <div className="mt-4 space-y-3.5 font-mono text-xs">
                        <div className="flex items-center justify-between border-b border-zinc-800/60 pb-2.5">
                            <span className="text-zinc-400">24H OPEN</span>
                            <span className="font-semibold text-zinc-100">
                                {formatPrice(activeStats?.open24h)}
                            </span>
                        </div>
                        <div className="flex items-center justify-between border-b border-zinc-800/60 pb-2.5">
                            <span className="text-zinc-400">24H HIGH</span>
                            <span className="font-semibold text-emerald-400">
                                {formatPrice(activeStats?.high24h)}
                            </span>
                        </div>
                        <div className="flex items-center justify-between border-b border-zinc-800/60 pb-2.5">
                            <span className="text-zinc-400">24H LOW</span>
                            <span className="font-semibold text-rose-400">
                                {formatPrice(activeStats?.low24h)}
                            </span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-zinc-400">
                                24H VOLUME ({selectedAsset.symbol})
                            </span>
                            <span className="font-semibold text-zinc-100">
                                {activeStats
                                    ? activeStats.volume24h.toLocaleString("en-US", {
                                        maximumFractionDigits: 2,
                                    })
                                    : "---"}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Integrated Ecosystem Call-To-Action Card */}
                <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-b from-emerald-500/10 to-zinc-900/80 p-6">
                    <span className="inline-block rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-wider text-emerald-400">
                        Solana SPL Engine
                    </span>
                    <h3 className="mt-3 text-lg font-bold text-white">
                        Ready to Launch Your Own SPL Token?
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                        Deploy a custom Solana token with instant IPFS metadata, authority
                        locks, and full Command Center control in under 60 seconds.
                    </p>
                    <Link
                        href="/create"
                        className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-xs font-bold uppercase tracking-wider text-zinc-950 transition hover:bg-emerald-400"
                    >
                        <Rocket className="h-4 w-4" />
                        Launch Token Creator
                        <ArrowUpRight className="h-4 w-4" />
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </main>
    );
}
