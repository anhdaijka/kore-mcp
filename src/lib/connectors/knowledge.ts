import type { SatelliteAdapter } from "./types";

export interface VaultNote {
  id: string;
  title: string;
  path: string;
  updatedAt: string;
  tags: string[];
  frontmatter: Record<string, string | string[]>;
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
    frontmatter: {
      status: "active",
      owner: "Minh",
      area: "KoreMCP Core",
      review_cycle: "monthly",
      aliases: ["Q1 Roadmap", "OS Kernel Plan"],
    },
    excerpt: "Composable Web OS kernel with Supabase-first MCP Gateway and satellite adapters.",
    body: `# Q1 2027 Architecture Roadmap

Core priorities for Q1:
- Finalize [[Supabase Vault]] encryption for BYOK providers
- Roll out [[Finance Decimal Invariant]] audit checks across all wealth connectors
- Pair UI polish with [[Apple HIG Materials Checklist]]`,
    links: ["Supabase Vault", "Finance Decimal Invariant", "Apple HIG Materials Checklist"],
  },
  {
    id: "kb-2",
    title: "Apple HIG Materials Checklist",
    path: "vault/design/apple-hig-materials.md",
    updatedAt: "2026-12-22",
    tags: ["design", "hig"],
    frontmatter: {
      status: "reference",
      standard: "Apple HIG macOS 26",
      theme: "dark_sapphire",
      tags: ["design", "hig", "vibrancy"],
    },
    excerpt: "Hairline specular borders, tabular numerals, and restrained Sapphire Blue accents.",
    body: `# Apple HIG Materials Checklist

Use \`backdrop-filter: blur(28px) saturate(180%)\` on floating OS windows. Keep borders hairline (\`1px\`), enforce \`tabular-nums\` on numeric columns, and connect visual reviews back to [[Q1 2027 Architecture Roadmap]].`,
    links: ["Q1 2027 Architecture Roadmap"],
  },
  {
    id: "kb-3",
    title: "Finance Decimal Invariant",
    path: "vault/wealth/decimal-invariant.md",
    updatedAt: "2026-12-18",
    tags: ["finance", "engineering"],
    frontmatter: {
      status: "locked-invariant",
      library: "decimal.js",
      sql_type: "NUMERIC(18,6)",
      related: ["Ghostfolio", "Actual Budget"],
    },
    excerpt: "All monetary totals use decimal.js / NUMERIC(18,6). Missing quotes return null.",
    body: `# Finance Decimal Invariant

Never sum currency values with IEEE-754 floating point. Missing market quotes MUST return \`null\` + \`as_of_timestamp\`, never \`0\`. See [[Q1 2027 Architecture Roadmap]] for deployment gates.`,
    links: ["Q1 2027 Architecture Roadmap"],
  },
  {
    id: "kb-4",
    title: "Supabase Vault",
    path: "vault/security/supabase-vault.md",
    updatedAt: "2026-12-20",
    tags: ["security", "supabase"],
    frontmatter: {
      status: "design-approved",
      schema: "vault.secrets",
      isolation: "Edge Function only",
    },
    excerpt: "Encrypting BYOK API keys and 3rd-party PATs strictly inside Supabase Vault.",
    body: `# Supabase Vault Strategy

In Preview Mode, keys remain ephemeral in browser \`localStorage\`. In Production Mode, every BYOK secret and satellite PAT is encrypted inside \`vault.secrets\` and read exclusively by stateless Edge Functions. Referenced by [[Q1 2027 Architecture Roadmap]].`,
    links: ["Q1 2027 Architecture Roadmap"],
  },
];

export const knowledgeAdapter: SatelliteAdapter<VaultNote[]> = {
  id: "kb_git",
  fetch: async (mode, endpointUrl) => {
    if (mode === "live" && endpointUrl) {
      try {
        const res = await fetch(`${endpointUrl.replace(/\/$/, "")}/notes.json`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as VaultNote[];
        return { data, source: "live", status: "live", asOf: new Date().toISOString() };
      } catch (err) {
        return {
          data: MOCK_KNOWLEDGE_NOTES,
          source: "mock",
          status: "offline",
          asOf: new Date().toISOString(),
          warning: `Git vault unreachable (${err instanceof Error ? err.message : "error"}); showing local mock vault.`,
        };
      }
    }
    return {
      data: MOCK_KNOWLEDGE_NOTES,
      source: "mock",
      status: "mock",
      asOf: "2026-12-26T15:00:00Z",
    };
  },
};
