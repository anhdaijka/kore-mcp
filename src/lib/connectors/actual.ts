import type { SatelliteAdapter } from "./types";
import { sumExact } from "../utils/finance";

export interface ActualEnvelope {
  id: string;
  category: string;
  budgeted: string;
  spent: string;
  carryover: boolean;
}

export interface ActualTransaction {
  id: string;
  date: string;
  payee: string;
  account: string;
  category: string;
  amount: string;
}

export interface ActualSnapshot {
  month: string;
  currency: string;
  cashBalance: string;
  envelopes: ActualEnvelope[];
  transactions: ActualTransaction[];
}

export const MOCK_ACTUAL_DATA: ActualSnapshot = {
  month: "2026-12",
  currency: "VND",
  cashBalance: sumExact(["42500000", "18350000", "6200000"]),
  envelopes: [
    { id: "env-1", category: "Housing & Utilities", budgeted: "12000000", spent: "-11450000", carryover: true },
    { id: "env-2", category: "Dining Out", budgeted: "4500000", spent: "-3050000", carryover: false },
    { id: "env-3", category: "Groceries", budgeted: "5000000", spent: "-3820000", carryover: true },
    { id: "env-4", category: "Tech & SaaS", budgeted: "2200000", spent: "-1950000", carryover: true },
  ],
  transactions: [
    { id: "tx-1", date: "2026-12-26", payee: "WinMart Express", account: "VCB Main", category: "Groceries", amount: "-420000" },
    { id: "tx-2", date: "2026-12-25", payee: "The Workshop Coffee", account: "VCB Main", category: "Dining Out", amount: "-185000" },
    { id: "tx-3", date: "2026-12-22", payee: "Supabase Pro", account: "Credit Card", category: "Tech & SaaS", amount: "-640000" },
    { id: "tx-4", date: "2026-12-20", payee: "Consulting Retainer", account: "Techcombank", category: "Income", amount: "28500000" },
  ],
};

export const actualAdapter: SatelliteAdapter<ActualSnapshot> = {
  id: "actual",
  fetch: async (mode, endpointUrl) => {
    if (mode === "live" && endpointUrl) {
      try {
        const res = await fetch(`${endpointUrl.replace(/\/$/, "")}/api/summary`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as ActualSnapshot;
        return { data, source: "live", asOf: new Date().toISOString() };
      } catch (err) {
        return {
          data: MOCK_ACTUAL_DATA,
          source: "mock",
          asOf: new Date().toISOString(),
          warning: `Actual live endpoint unreachable (${err instanceof Error ? err.message : "error"}); showing mock data.`,
        };
      }
    }
    return {
      data: MOCK_ACTUAL_DATA,
      source: "mock",
      asOf: "2026-12-26T15:00:00Z",
    };
  },
};
