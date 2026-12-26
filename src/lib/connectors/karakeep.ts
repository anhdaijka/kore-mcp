import type { SatelliteAdapter } from "./types";

export interface KarakeepItem {
  id: string;
  title: string;
  url: string;
  type: "link" | "pdf" | "youtube";
  tags: string[];
  summary: string;
  highlight: string;
  createdAt: string;
}

export const MOCK_KARAKEEP_ITEMS: KarakeepItem[] = [
  {
    id: "kk-1",
    title: "Apple Human Interface Guidelines — Materials",
    url: "https://developer.apple.com/design/human-interface-guidelines/materials",
    type: "link",
    tags: ["design", "apple-hig"],
    summary: "Reference guide for layered vibrancy, depth, and legible dark-mode glass.",
    highlight: "Translucency helps people maintain a sense of place inside layered windows.",
    createdAt: "2026-12-24",
  },
  {
    id: "kk-2",
    title: "Model Context Protocol — Streamable HTTP Spec",
    url: "https://modelcontextprotocol.io",
    type: "pdf",
    tags: ["mcp", "backend"],
    summary: "Stateless Streamable HTTP transport for edge-hosted MCP gateways.",
    highlight: "Each request validates bearer auth and scopes active tool namespaces.",
    createdAt: "2026-12-21",
  },
  {
    id: "kk-3",
    title: "FSRS Algorithm Deep Dive (Spaced Repetition)",
    url: "https://github.com/open-spaced-repetition/ts-fsrs",
    type: "youtube",
    tags: ["learning", "fsrs"],
    summary: "Explains memory stability, difficulty, and retrievability curves.",
    highlight: "Target retention 0.90 balances review load against long-term recall.",
    createdAt: "2026-12-19",
  },
];

export const karakeepAdapter: SatelliteAdapter<KarakeepItem[]> = {
  id: "karakeep",
  fetch: async (mode, endpointUrl) => {
    if (mode === "live" && endpointUrl) {
      try {
        const res = await fetch(`${endpointUrl.replace(/\/$/, "")}/bookmarks`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as KarakeepItem[];
        return { data, source: "live", status: "live", asOf: new Date().toISOString() };
      } catch (err) {
        return {
          data: MOCK_KARAKEEP_ITEMS,
          source: "mock",
          status: "offline",
          asOf: new Date().toISOString(),
          warning: `Karakeep unreachable (${err instanceof Error ? err.message : "error"}); showing mock data.`,
        };
      }
    }
    return {
      data: MOCK_KARAKEEP_ITEMS,
      source: "mock",
      status: "mock",
      asOf: "2026-12-26T15:00:00Z",
    };
  },
};
