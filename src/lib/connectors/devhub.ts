import type { SatelliteAdapter } from "./types";

export interface DevHubSnapshot {
  prs: Array<{ id: number; repo: string; title: string; status: "review" | "approved" | "checks_failing"; author: string }>;
  deployments: Array<{ id: string; project: string; env: string; status: "ready" | "building" | "error"; age: string }>;
  supabase: Array<{ project: string; region: string; advisors: string; status: "healthy" | "warning" }>;
}

export const MOCK_DEVHUB_DATA: DevHubSnapshot = {
  prs: [
    { id: 42, repo: "kore-mcp", title: "feat: Apple HIG floating dock magnification", status: "review", author: "you" },
    { id: 39, repo: "kore-mcp", title: "feat: OpenCode-style live /models discovery", status: "approved", author: "you" },
    { id: 18, repo: "mcp-gateway", title: "fix: enforce kmcp_* read-only tool stripping", status: "checks_failing", author: "bot" },
  ],
  deployments: [
    { id: "dpl-1", project: "koremcp-web-os", env: "production", status: "ready", age: "14m ago" },
    { id: "dpl-2", project: "koremcp-web-os", env: "preview", status: "building", age: "2m ago" },
    { id: "dpl-3", project: "kore-landing", env: "production", status: "error", age: "3h ago" },
  ],
  supabase: [
    { project: "koremcp-core", region: "ap-southeast-1", advisors: "0 security warnings", status: "healthy" },
    { project: "side-project-crm", region: "ap-southeast-1", advisors: "1 missing index", status: "warning" },
  ],
};

export const devHubAdapter: SatelliteAdapter<DevHubSnapshot> = {
  id: "github",
  fetch: async () => ({
    data: MOCK_DEVHUB_DATA,
    source: "mock",
    asOf: "2026-12-26T15:00:00Z",
  }),
};
