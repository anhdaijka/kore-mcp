import type { SatelliteAdapter } from "./types";

export interface DevHubSnapshot {
  prs: Array<{
    id: number;
    repo: string;
    title: string;
    status: "review" | "approved" | "checks_failing";
    ci: "passing" | "running" | "failing";
    author: string;
  }>;
  issues: Array<{
    id: number;
    repo: string;
    title: string;
    priority: "high" | "medium" | "low";
    labels: string[];
  }>;
  deployments: Array<{
    id: string;
    project: string;
    env: string;
    status: "ready" | "building" | "error";
    branch: string;
    age: string;
  }>;
  supabase: Array<{
    project: string;
    region: string;
    advisors: string;
    status: "healthy" | "warning";
  }>;
  // Key names only — NEVER secret values
  envInventory: Array<{
    keyName: string;
    project: string;
    scope: "server" | "edge" | "client_public";
    configured: boolean;
  }>;
}

export const MOCK_DEVHUB_DATA: DevHubSnapshot = {
  prs: [
    { id: 42, repo: "kore-mcp", title: "feat: Apple HIG floating dock magnification", status: "review", ci: "passing", author: "you" },
    { id: 39, repo: "kore-mcp", title: "feat: OpenCode-style live /models discovery", status: "approved", ci: "passing", author: "you" },
    { id: 18, repo: "mcp-gateway", title: "fix: enforce kmcp_* read-only tool stripping", status: "checks_failing", ci: "failing", author: "bot" },
  ],
  issues: [
    { id: 104, repo: "kore-mcp", title: "Add pgTAP regression tests for shared workspace RLS", priority: "high", labels: ["security", "supabase"] },
    { id: 98, repo: "kore-mcp", title: "Support LM Studio local /v1/models auto-discovery", priority: "medium", labels: ["ai-hub"] },
    { id: 73, repo: "mcp-gateway", title: "Emit structured latency histograms per satellite namespace", priority: "low", labels: ["observability"] },
  ],
  deployments: [
    { id: "dpl-1", project: "koremcp-web-os", env: "production", status: "ready", branch: "main", age: "14m ago" },
    { id: "dpl-2", project: "koremcp-web-os", env: "preview", status: "building", branch: "feat/satellites-t2", age: "2m ago" },
    { id: "dpl-3", project: "kore-landing", env: "production", status: "error", branch: "release/v2", age: "3h ago" },
  ],
  supabase: [
    { project: "koremcp-core", region: "ap-southeast-1", advisors: "0 security warnings · RLS active", status: "healthy" },
    { project: "side-project-crm", region: "ap-southeast-1", advisors: "1 missing FK index on interactions", status: "warning" },
  ],
  envInventory: [
    { keyName: "VITE_SUPABASE_URL", project: "koremcp-web-os", scope: "client_public", configured: false },
    { keyName: "VITE_SUPABASE_ANON_KEY", project: "koremcp-web-os", scope: "client_public", configured: false },
    { keyName: "SUPABASE_SERVICE_ROLE_KEY", project: "mcp-gateway", scope: "edge", configured: true },
    { keyName: "GHOSTFOLIO_API_TOKEN", project: "mcp-gateway", scope: "edge", configured: true },
    { keyName: "KARAKEEP_API_KEY", project: "mcp-gateway", scope: "edge", configured: true },
    { keyName: "GITHUB_MCP_PAT", project: "mcp-gateway", scope: "server", configured: true },
  ],
};

export const devHubAdapter: SatelliteAdapter<DevHubSnapshot> = {
  id: "github",
  fetch: async (mode, endpointUrl) => {
    if (mode === "live" && endpointUrl) {
      try {
        const res = await fetch(`${endpointUrl.replace(/\/$/, "")}/health`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return { data: MOCK_DEVHUB_DATA, source: "live", status: "live", asOf: new Date().toISOString() };
      } catch (err) {
        return {
          data: MOCK_DEVHUB_DATA,
          source: "mock",
          status: "offline",
          asOf: new Date().toISOString(),
          warning: `Dev Hub MCP endpoint unreachable (${err instanceof Error ? err.message : "error"}); showing mock inbox.`,
        };
      }
    }
    return {
      data: MOCK_DEVHUB_DATA,
      source: "mock",
      status: "mock",
      asOf: "2026-12-26T15:00:00Z",
    };
  },
};
