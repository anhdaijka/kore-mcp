import type { SatelliteAdapter } from "./types";

export type PlaneIssueStatus = "backlog" | "in_progress" | "review" | "done";
export type PlaneIssuePriority = "urgent" | "high" | "medium" | "low";

export interface PlaneIssue {
  id: string;
  key: string;
  title: string;
  status: PlaneIssueStatus;
  priority: PlaneIssuePriority;
  assignee: string;
  points: number;
  label: string;
}

export interface PlaneSprintSnapshot {
  cycleName: string;
  workspaceName: string;
  startDate: string;
  endDate: string;
  issues: PlaneIssue[];
}

export const MOCK_PLANE_SNAPSHOT: PlaneSprintSnapshot = {
  cycleName: "Cycle 14 · Q4 Household & OS Ship",
  workspaceName: "Shared Workspace",
  startDate: "2026-12-16",
  endDate: "2026-12-31",
  issues: [
    {
      id: "pl-1",
      key: "KORE-141",
      title: "Wire Satellite Window Chrome across Tier-2/3 Connectors",
      status: "in_progress",
      priority: "high",
      assignee: "Alex",
      points: 5,
      label: "OS Shell",
    },
    {
      id: "pl-2",
      key: "KORE-142",
      title: "Finalize Tet Family Travel Budget Split in Quick Finance",
      status: "review",
      priority: "urgent",
      assignee: "Linh",
      points: 3,
      label: "Shared Finance",
    },
    {
      id: "pl-3",
      key: "KORE-143",
      title: "Renew Bao Viet Motorbike Policy before Dec 31",
      status: "backlog",
      priority: "urgent",
      assignee: "Alex",
      points: 2,
      label: "Admin",
    },
    {
      id: "pl-4",
      key: "KORE-144",
      title: "Audit Supabase RLS Policies with pgTAP Suite",
      status: "done",
      priority: "high",
      assignee: "Alex",
      points: 5,
      label: "Security",
    },
    {
      id: "pl-5",
      key: "KORE-145",
      title: "Organize Shared Mealie Weekly Grocery Rotation",
      status: "in_progress",
      priority: "medium",
      assignee: "Linh",
      points: 2,
      label: "Home Ops",
    },
    {
      id: "pl-6",
      key: "KORE-146",
      title: "Archive FY2025 Receipts into Paperless-ngx Vault",
      status: "done",
      priority: "low",
      assignee: "Alex",
      points: 3,
      label: "Documents",
    },
  ],
};

export const planeAdapter: SatelliteAdapter<PlaneSprintSnapshot> = {
  id: "plane",
  fetch: async (mode, endpointUrl) => {
    if (mode === "live" && endpointUrl) {
      try {
        const res = await fetch(`${endpointUrl.replace(/\/$/, "")}/api/v1/workspaces/shared/issues/`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as PlaneSprintSnapshot;
        return { data, source: "live", status: "live", asOf: new Date().toISOString() };
      } catch (err) {
        return {
          data: MOCK_PLANE_SNAPSHOT,
          source: "mock",
          status: "offline",
          asOf: new Date().toISOString(),
          warning: `Plane unreachable (${err instanceof Error ? err.message : "error"}); showing mock data.`,
        };
      }
    }
    return {
      data: MOCK_PLANE_SNAPSHOT,
      source: "mock",
      status: "mock",
      asOf: "2026-12-26T15:00:00Z",
    };
  },
};
