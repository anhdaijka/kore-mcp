import type { SatelliteAdapter } from "./types";

export interface VaultNote {
  id: string;
  title: string;
  path: string;
  updatedAt: string;
  tags: string[];
  excerpt: string;
  body: string;
  links: string[];
}

export const MOCK_KNOWLEDGE_NOTES: VaultNote[] = [
  {
    id: "kb-1",
    title: "Q1 2027 Architecture Roadmap",
    path: "vault/architecture/q1-roadmap.md",
    updatedAt: "2026-12-25",
    tags: ["architecture", "koremcp"],
    excerpt: "Composable Web OS kernel with Supabase-first MCP Gateway and satellite adapters.",
    body: "Core priorities for Q1:\n- Finalize [[Supabase Vault]] encryption for BYOK providers\n- Roll out [[Ghostfolio Contract]] live polling\n- Connect [[Learning FSRS]] daily streak notifications to Pixel Pet",
    links: ["Supabase Vault", "Ghostfolio Contract", "Learning FSRS"],
  },
  {
    id: "kb-2",
    title: "Apple HIG Materials Checklist",
    path: "vault/design/apple-hig-materials.md",
    updatedAt: "2026-12-22",
    tags: ["design", "hig"],
    excerpt: "Hairline specular borders, tabular numerals, and restrained Sapphire Blue accents.",
    body: "Use `backdrop-filter: blur(28px) saturate(180%)` on floating OS windows. Keep borders hairline (`rgba(255,255,255,0.10)`). Pair with [[Q1 2027 Architecture Roadmap]].",
    links: ["Q1 2027 Architecture Roadmap"],
  },
  {
    id: "kb-3",
    title: "Finance Decimal Invariant",
    path: "vault/wealth/decimal-invariant.md",
    updatedAt: "2026-12-18",
    tags: ["finance", "engineering"],
    excerpt: "All monetary totals use decimal.js / NUMERIC(18,6). Missing quotes return null.",
    body: "Never sum currency values with IEEE-754 floating point. See [[Q1 2027 Architecture Roadmap]] and use integer minor-unit scaling for group splits.",
    links: ["Q1 2027 Architecture Roadmap"],
  },
];

export const knowledgeAdapter: SatelliteAdapter<VaultNote[]> = {
  id: "kb_git",
  fetch: async () => ({
    data: MOCK_KNOWLEDGE_NOTES,
    source: "mock",
    asOf: "2026-12-26T15:00:00Z",
  }),
};
