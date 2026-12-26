import { useState } from "react";
import { GitPullRequest, Globe, Database } from "lucide-react";
import { devHubAdapter } from "../../lib/connectors/devhub";
import { useSatelliteQuery } from "../../lib/query/useSatelliteQuery";
import { SatelliteHeader } from "./SatelliteHeader";

export function DevHubApp() {
  const [tab, setTab] = useState<"github" | "vercel" | "supabase">("github");
  const { data, source, warning, isFetching, refetch } = useSatelliteQuery(
    devHubAdapter,
    "github",
  );

  const originalUrl =
    tab === "github"
      ? "https://github.com"
      : tab === "vercel"
        ? "https://vercel.com"
        : "https://supabase.com/dashboard";

  return (
    <div className="flex h-full flex-col">
      <SatelliteHeader
        title="Dev Hub"
        subtitle="Unified GitHub PRs, Vercel deploys & Supabase external projects"
        mode={source}
        originalAppUrl={originalUrl}
        onRefresh={() => void refetch()}
        isFetching={isFetching}
        warning={warning}
      />

      <div className="p-4 space-y-3">
        <div
          className="inline-flex rounded-xl p-1 gap-1"
          style={{ background: "var(--kore-surface-2)" }}
        >
          <button
            type="button"
            onClick={() => setTab("github")}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-[12px] font-medium cursor-pointer"
            style={{
              background: tab === "github" ? "var(--kore-accent)" : "transparent",
              color: tab === "github" ? "#FFFFFF" : "var(--kore-text-secondary)",
            }}
          >
            <GitPullRequest size={13} /> GitHub PRs
          </button>
          <button
            type="button"
            onClick={() => setTab("vercel")}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-[12px] font-medium cursor-pointer"
            style={{
              background: tab === "vercel" ? "var(--kore-accent)" : "transparent",
              color: tab === "vercel" ? "#FFFFFF" : "var(--kore-text-secondary)",
            }}
          >
            <Globe size={13} /> Vercel
          </button>
          <button
            type="button"
            onClick={() => setTab("supabase")}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-[12px] font-medium cursor-pointer"
            style={{
              background: tab === "supabase" ? "var(--kore-accent)" : "transparent",
              color: tab === "supabase" ? "#FFFFFF" : "var(--kore-text-secondary)",
            }}
          >
            <Database size={13} /> Supabase
          </button>
        </div>

        {data && tab === "github" && (
          <div className="space-y-2">
            {data.prs.map((pr) => (
              <div
                key={`${pr.repo}-${pr.id}`}
                className="flex items-center justify-between rounded-xl p-3 text-[12px]"
                style={{ background: "var(--kore-surface-1)", border: "1px solid var(--kore-border)" }}
              >
                <div>
                  <div className="font-semibold">
                    {pr.title} <span style={{ color: "var(--kore-text-muted)" }}>#{pr.id}</span>
                  </div>
                  <div className="text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
                    {pr.repo} · by {pr.author}
                  </div>
                </div>
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-medium capitalize"
                  style={{
                    background:
                      pr.status === "approved"
                        ? "rgba(48,209,88,0.16)"
                        : pr.status === "checks_failing"
                          ? "rgba(255,69,58,0.16)"
                          : "rgba(255,159,10,0.16)",
                    color:
                      pr.status === "approved"
                        ? "var(--kore-success)"
                        : pr.status === "checks_failing"
                          ? "var(--kore-danger)"
                          : "var(--kore-warning)",
                  }}
                >
                  {pr.status.replace("_", " ")}
                </span>
              </div>
            ))}
          </div>
        )}

        {data && tab === "vercel" && (
          <div className="space-y-2">
            {data.deployments.map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between rounded-xl p-3 text-[12px]"
                style={{ background: "var(--kore-surface-1)", border: "1px solid var(--kore-border)" }}
              >
                <div>
                  <div className="font-semibold">{d.project}</div>
                  <div className="text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
                    {d.env} · {d.age}
                  </div>
                </div>
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-medium uppercase"
                  style={{
                    background:
                      d.status === "ready"
                        ? "rgba(48,209,88,0.16)"
                        : d.status === "error"
                          ? "rgba(255,69,58,0.16)"
                          : "rgba(10,132,255,0.16)",
                    color:
                      d.status === "ready"
                        ? "var(--kore-success)"
                        : d.status === "error"
                          ? "var(--kore-danger)"
                          : "var(--kore-accent)",
                  }}
                >
                  {d.status}
                </span>
              </div>
            ))}
          </div>
        )}

        {data && tab === "supabase" && (
          <div className="space-y-2">
            {data.supabase.map((s) => (
              <div
                key={s.project}
                className="flex items-center justify-between rounded-xl p-3 text-[12px]"
                style={{ background: "var(--kore-surface-1)", border: "1px solid var(--kore-border)" }}
              >
                <div>
                  <div className="font-semibold">{s.project}</div>
                  <div className="text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
                    {s.region} · {s.advisors}
                  </div>
                </div>
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-medium uppercase"
                  style={{
                    background:
                      s.status === "healthy" ? "rgba(48,209,88,0.16)" : "rgba(255,159,10,0.16)",
                    color: s.status === "healthy" ? "var(--kore-success)" : "var(--kore-warning)",
                  }}
                >
                  {s.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
