import type { SatelliteAdapter } from "./types";

export interface GhostfolioHolding {
  symbol: string;
  name: string;
  assetClass: "EQUITY" | "ETF" | "CRYPTO" | "COMMODITY" | "CASH";
  currency: string;
  quantity: string;
  marketPrice: string | null; // null if quote missing — never 0
  marketValueUsd: string | null;
  allocationPct: number | null;
  asOf: string | null;
}

export interface AllocationDriftItem {
  name: string;
  actualPct: number;
  targetPct: number;
  color: string;
}

export interface GhostfolioSnapshot {
  netWorthUsd: string;
  ytdReturnPct: string;
  holdings: GhostfolioHolding[];
  allocation: AllocationDriftItem[];
}

export const MOCK_GHOSTFOLIO_DATA: GhostfolioSnapshot = {
  netWorthUsd: "48620.50",
  ytdReturnPct: "14.8",
  holdings: [
    {
      symbol: "VOO",
      name: "Vanguard S&P 500 ETF",
      assetClass: "ETF",
      currency: "USD",
      quantity: "34.5",
      marketPrice: "532.40",
      marketValueUsd: "18367.80",
      allocationPct: 37.8,
      asOf: "2026-12-26T15:00:00Z",
    },
    {
      symbol: "FPT.VN",
      name: "FPT Corporation (HOSE)",
      assetClass: "EQUITY",
      currency: "VND",
      quantity: "2400",
      marketPrice: "148500",
      marketValueUsd: "14080.00",
      allocationPct: 29.0,
      asOf: "2026-12-26T14:30:00Z",
    },
    {
      symbol: "XAU",
      name: "Physical Gold Reserve",
      assetClass: "COMMODITY",
      currency: "USD",
      quantity: "3.2",
      marketPrice: "2640.20",
      marketValueUsd: "8448.64",
      allocationPct: 17.4,
      asOf: "2026-12-26T14:00:00Z",
    },
    {
      symbol: "BTC",
      name: "Bitcoin",
      assetClass: "CRYPTO",
      currency: "USD",
      quantity: "0.05",
      marketPrice: "94200.00",
      marketValueUsd: "4710.00",
      allocationPct: 9.7,
      asOf: "2026-12-26T15:00:00Z",
    },
    {
      symbol: "PRIVATE-SEED",
      name: "Angel Syndicate Note (Unquoted)",
      assetClass: "EQUITY",
      currency: "USD",
      quantity: "1",
      marketPrice: null, // Explicitly null when live quote unavailable
      marketValueUsd: null,
      allocationPct: null,
      asOf: null,
    },
    {
      symbol: "CASH-USD",
      name: "High-Yield Cash Reserve",
      assetClass: "CASH",
      currency: "USD",
      quantity: "3014.06",
      marketPrice: "1.00",
      marketValueUsd: "3014.06",
      allocationPct: 6.1,
      asOf: "2026-12-26T15:00:00Z",
    },
  ],
  allocation: [
    { name: "ETF (US)", actualPct: 37.8, targetPct: 40.0, color: "#0A84FF" },
    { name: "Equities (VN)", actualPct: 29.0, targetPct: 25.0, color: "#30D158" },
    { name: "Gold", actualPct: 17.4, targetPct: 15.0, color: "#FF9F0A" },
    { name: "Crypto", actualPct: 9.7, targetPct: 10.0, color: "#5E5CE6" },
    { name: "Cash", actualPct: 6.1, targetPct: 10.0, color: "#64748B" },
  ],
};

export const ghostfolioAdapter: SatelliteAdapter<GhostfolioSnapshot> = {
  id: "ghostfolio",
  fetch: async (mode, endpointUrl) => {
    if (mode === "live" && endpointUrl) {
      try {
        const res = await fetch(`${endpointUrl.replace(/\/$/, "")}/api/v1/portfolio/holdings`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as GhostfolioSnapshot;
        return { data, source: "live", status: "live", asOf: new Date().toISOString() };
      } catch (err) {
        return {
          data: MOCK_GHOSTFOLIO_DATA,
          source: "mock",
          status: "offline",
          asOf: new Date().toISOString(),
          warning: `Ghostfolio live endpoint unreachable (${err instanceof Error ? err.message : "error"}); showing mock data.`,
        };
      }
    }
    return {
      data: MOCK_GHOSTFOLIO_DATA,
      source: "mock",
      status: "mock",
      asOf: "2026-12-26T15:00:00Z",
    };
  },
};
