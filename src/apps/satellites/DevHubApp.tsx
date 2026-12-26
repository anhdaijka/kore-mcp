import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  CircleDot,
  Database,
  GitPullRequest,
  KeyRound,
  Rocket,
  ShieldCheck,
} from "lucide-react";
import { devHubAdapter } from "../../lib/connectors/devhub";
import { useSatelliteQuery } from "../../lib/query/useSatelliteQuery";
import { useConnectorMode } from "../../kernel/useConnectorMode";
import { SatelliteWindowShell } from "./SatelliteWindowShell";

type DevTab = "github" | "vercel" | "supabase" | "env";

export function DevHubApp() {
  const endpoint = useConnectorMode((s) => s.getEndpoint("github"));
  const { data: snapshot, status, asOf, warning, isFetching, refetch } = useSatelliteQuery(
    devHubAdapter,
    "github",
  );
  const [tab, setTab] = useState<DevTab>("github");

  return (
    <SatelliteWindowShell
      icon="code-2"
      accentColor="#38BDF8"
      title="Dev Workspace Hub"
      subtitle="GitHub PRs & Issues · Vercel Deployments · Supabase Advisors · .env Key Inventory"
      status={status}
      asOf={asOf}
      originalAppUrl={endpoint || "https://github.com"}
      onRefresh={() => void refetch()}
      isFetching={isFetching}
      warning={warning}
    >
      <div className="p-4 space-y-4">
        {/* Segmented Tabs */}
        <div
          className="inline-flex flex-wrap gap-1 rounded-xl p-1"
          style={{
            background: "var(--kore-surface-2)",
            border: "1px solid var(--kore-border)",
          }}
        >
          {(
            [
              { id: "github", label: "GitHub Inbox", Icon: GitPullRequest },
              { id: "vercel", label: "Vercel", Icon: Rocket },
              { id: "supabase", label: "Supabase Ext", Icon: Database },
              { id: "env", label: ".env Inventory", Icon: KeyRound },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium transition-colors cursor-pointer"
                style={{
                  background: active ? "var(--kore-accent)" : "transparent",
                  color: active ? "#FFFFFF" : "var(--kore-text-secondary)",
                }}
              >
                <Icon size={12} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* GitHub PRs + Assigned Issues */}
        {tab === "github" && (
          <div className="space-y-4">
            <section className="space-y-2">
              <h3 className="text-[12px] font-semibold" style={{ color: "var(--kore-text-secondary)" }}>
                Open Pull Requests ({snapshot?.prs.length ?? 0})
              </h3>
              <div className="space-y-2">
                {snapshot?.prs.map((pr) => (
                  <div
                    key={pr.id}
                    className="rounded-xl p-3 flex flex-wrap items-center justify-between gap-2"
                    style={{
                      background: "var(--kore-surface-2)",
                      border: "1px solid var(--kore-border)",
                    }}
                  >
                    <div className="min-w-0">
                      <div className="text-[12px] font-medium truncate">
                        <span
                          className="kore-tabular mr-1.5"
                          style={{ color: "var(--kore-text-muted)" }}
                        >
                          #{pr.id}
                        </span>
                        {pr.title}
                      </div>
                      <div className="text-[10px] mt-0.5" style={{ color: "var(--kore-text-muted)" }}>
                        {pr.repo} · by {pr.author}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                        style={{
                          background:
                            pr.ci === "passing"
                              ? "rgba(48, 209, 88, 0.14)"
                              : "rgba(255, 69, 58, 0.14)",
                          color:
                            pr.ci === "passing" ? "var(--kore-success)" : "var(--kore-danger)",
                        }}
                      >
                        CI: {pr.ci}
                      </span>
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                        style={{
                          background:
                            pr.status === "approved"
                              ? "rgba(48, 209, 88, 0.16)"
                              : pr.status === "checks_failing"
                                ? "rgba(255, 69, 58, 0.16)"
                                : "rgba(255, 159, 10, 0.16)",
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
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-2">
              <h3 className="text-[12px] font-semibold" style={{ color: "var(--kore-text-secondary)" }}>
                Assigned Issues ({snapshot?.issues.length ?? 0})
              </h3>
              <div className="space-y-2">
                {snapshot?.issues.map((issue) => (
                  <div
                    key={issue.id}
                    className="rounded-xl p-3 flex flex-wrap items-center justify-between gap-2"
                    style={{
                      background: "var(--kore-surface-2)",
                      border: "1px solid var(--kore-border)",
                    }}
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <CircleDot
                        size={13}
                        className="mt-0.5 shrink-0"
                        style={{ color: "var(--kore-success)" }}
                      />
                      <div className="min-w-0">
                        <div className="text-[12px] font-medium">
                          <span
                            className="kore-tabular mr-1.5"
                            style={{ color: "var(--kore-text-muted)" }}
                          >
                            #{issue.id}
                          </span>
                          {issue.title}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <span
                            className="text-[10px]"
                            style={{ color: "var(--kore-text-muted)" }}
                          >
                            {issue.repo}
                          </span>
                          {issue.labels.map((label) => (
                            <span
                              key={label}
                              className="rounded px-1.5 py-0.5 text-[10px]"
                              style={{
                                background: "var(--kore-surface-3)",
                                color: "var(--kore-text-secondary)",
                              }}
                            >
                              {label}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase"
                      style={{
                        background:
                          issue.priority === "high"
                            ? "rgba(255, 69, 58, 0.14)"
                            : "rgba(10, 132, 255, 0.14)",
                        color:
                          issue.priority === "high"
                            ? "var(--kore-danger)"
                            : "var(--kore-accent)",
                      }}
                    >
                      {issue.priority}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* Vercel Deployments */}
        {tab === "vercel" && (
          <div className="space-y-2">
            {snapshot?.deployments.map((d) => (
              <div
                key={d.id}
                className="rounded-xl p-3 flex flex-wrap items-center justify-between gap-2"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                }}
              >
                <div>
                  <div className="text-[12px] font-semibold">{d.project}</div>
                  <div className="text-[11px] mt-0.5" style={{ color: "var(--kore-text-muted)" }}>
                    {d.env} · branch <span className="font-mono">{d.branch}</span> · {d.age}
                  </div>
                </div>
                <span
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase"
                  style={{
                    background:
                      d.status === "ready"
                        ? "rgba(48, 209, 88, 0.16)"
                        : d.status === "error"
                          ? "rgba(255, 69, 58, 0.16)"
                          : "rgba(255, 159, 10, 0.16)",
                    color:
                      d.status === "ready"
                        ? "var(--kore-success)"
                        : d.status === "error"
                          ? "var(--kore-danger)"
                          : "var(--kore-warning)",
                  }}
                >
                  {d.status === "ready" ? <CheckCircle2 size={10} /> : <AlertCircle size={10} />}
                  <span>{d.status}</span>
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Supabase External Advisors */}
        {tab === "supabase" && (
          <div className="space-y-2">
            {snapshot?.supabase.map((s) => (
              <div
                key={s.project}
                className="rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                }}
              >
                <div>
                  <div className="text-[12px] font-semibold">{s.project}</div>
                  <div className="text-[11px] mt-0.5" style={{ color: "var(--kore-text-secondary)" }}>
                    {s.advisors}
                  </div>
                  <div className="text-[10px] mt-0.5" style={{ color: "var(--kore-text-muted)" }}>
                    Region: {s.region}
                  </div>
                </div>
                <span
                  className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase"
                  style={{
                    background:
                      s.status === "healthy"
                        ? "rgba(48, 209, 88, 0.16)"
                        : "rgba(255, 159, 10, 0.16)",
                    color:
                      s.status === "healthy" ? "var(--kore-success)" : "var(--kore-warning)",
                  }}
                >
                  {s.status}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* .env Key Name Inventory (Zero Secret Values) */}
        {tab === "env" && (
          <div className="space-y-3">
            <div
              className="rounded-xl px-3 py-2 flex items-center gap-2 text-[11px]"
              style={{
                background: "rgba(48, 209, 88, 0.12)",
                color: "var(--kore-success)",
              }}
            >
              <ShieldCheck size={14} className="shrink-0" />
              <span>
                Zero-secret inventory: displays environment key names & scope only. Secret values
                stay encrypted in Supabase Vault.
              </span>
            </div>

            <div
              className="rounded-xl overflow-hidden"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
              }}
            >
              <table className="w-full text-left text-[12px]">
                <thead style={{ borderBottom: "1px solid var(--kore-border)" }}>
                  <tr style={{ color: "var(--kore-text-secondary)" }}>
                    <th className="px-3 py-2 font-medium">Key Name</th>
                    <th className="px-3 py-2 font-medium">Project</th>
                    <th className="px-3 py-2 font-medium">Scope</th>
                    <th className="px-3 py-2 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {snapshot?.envInventory.map((env) => (
                    <tr key={env.keyName} style={{ borderTop: "1px solid var(--kore-border)" }}>
                      <td className="px-3 py-2 font-mono text-[11px]">{env.keyName}</td>
                      <td
                        className="px-3 py-2 text-[11px]"
                        style={{ color: "var(--kore-text-secondary)" }}
                      >
                        {env.project}
                      </td>
                      <td className="px-3 py-2">
                        <span
                          className="rounded-md px-1.5 py-0.5 text-[10px]"
                          style={{ background: "var(--kore-surface-3)" }}
                        >
                          {env.scope}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right">
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                          style={{
                            background: env.configured
                              ? "rgba(48, 209, 88, 0.16)"
                              : "rgba(255, 159, 10, 0.16)",
                            color: env.configured
                              ? "var(--kore-success)"
                              : "var(--kore-warning)",
                          }}
                        >
                          {env.configured ? "Vault Sealed" : "Preview Unset"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </SatelliteWindowShell>
  );
}
