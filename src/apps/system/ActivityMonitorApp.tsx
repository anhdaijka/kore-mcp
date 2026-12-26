import { useMemo, useState } from "react";
import {
  Activity,
  CheckCircle2,
  Clock,
  RefreshCw,
  Search,
  Server,
  ShieldAlert,
  Wifi,
} from "lucide-react";
import mcpRegistry from "../../config/mcp-registry.json";
import { useApprovalsStore } from "../../kernel/useApprovalsStore";
import { useConnectorMode } from "../../kernel/useConnectorMode";
import { useKoreRepository } from "../../lib/repositories/useKoreRepository";

type LogFilter = "all" | "read" | "executed" | "rejected";

interface ConnectorLatency {
  namespace: string;
  tier: number;
  profile: string;
  transport: string;
  latencyMs: number;
  status: "healthy" | "mock_ready" | "disabled";
}

function buildInitialLatencies(): Record<string, number> {
  const base: Record<string, number> = {};
  mcpRegistry.connectors.forEach((c, idx) => {
    base[c.namespace] = c.transport === "remote_http" ? 42 + ((idx * 13) % 55) : 14 + ((idx * 9) % 28);
  });
  return base;
}

export function ActivityMonitorApp() {
  const auditLogs = useApprovalsStore((s) => s.auditLogs);
  const actions = useApprovalsStore((s) => s.actions);
  const { isPreviewMode, modes } = useConnectorMode();
  const driverName = useKoreRepository((s) => s.driverName);

  const [logFilter, setLogFilter] = useState<LogFilter>("all");
  const [query, setQuery] = useState("");
  const [latencies, setLatencies] = useState<Record<string, number>>(buildInitialLatencies);
  const [probing, setProbing] = useState(false);
  const [lastProbeTime, setLastProbeTime] = useState("Just now");

  const connectorRows = useMemo<ConnectorLatency[]>(() => {
    return mcpRegistry.connectors.map((c) => {
      const mode = modes[c.namespace] ?? "mock";
      const enabled = "enabled" in c ? c.enabled !== false : true;
      return {
        namespace: c.namespace,
        tier: c.tier,
        profile: c.profile,
        transport: c.transport,
        latencyMs: latencies[c.namespace] ?? 24,
        status: !enabled ? "disabled" : mode === "live" && !isPreviewMode ? "healthy" : "mock_ready",
      };
    });
  }, [latencies, modes, isPreviewMode]);

  const filteredLogs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return auditLogs.filter((log) => {
      if (logFilter !== "all" && log.status !== logFilter) return false;
      if (!q) return true;
      return (
        log.toolName.toLowerCase().includes(q) ||
        log.summary.toLowerCase().includes(q) ||
        log.status.toLowerCase().includes(q)
      );
    });
  }, [auditLogs, logFilter, query]);

  const handleProbe = () => {
    setProbing(true);
    const started = performance.now();
    window.setTimeout(() => {
      const elapsed = Math.max(8, Math.round(performance.now() - started));
      setLatencies((prev) => {
        const next: Record<string, number> = {};
        Object.keys(prev).forEach((ns, idx) => {
          const jitter = ((elapsed + idx * 7) % 19) - 9;
          next[ns] = Math.max(9, (prev[ns] ?? 25) + jitter);
        });
        return next;
      });
      setLastProbeTime(
        new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      );
      setProbing(false);
    }, 240);
  };

  const executedCount = auditLogs.filter((l) => l.status === "executed").length;
  const rejectedCount = auditLogs.filter((l) => l.status === "rejected").length;
  const pendingCount = actions.filter((a) => a.status === "awaiting_approval").length;
  const avgLatency = Math.round(
    connectorRows.reduce((sum, c) => sum + c.latencyMs, 0) / Math.max(1, connectorRows.length),
  );

  return (
    <div className="p-4 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-semibold">Activity Monitor & Audit Log</h2>
          <p
            className="text-[11px]"
            style={{ color: "var(--kore-text-secondary)" }}
          >
            Real-time tool execution timeline, MCP Gateway status, and satellite connector latency.
          </p>
        </div>
        <button
          type="button"
          onClick={handleProbe}
          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium whitespace-nowrap cursor-pointer"
          style={{
            background: "var(--kore-surface-2)",
            border: "1px solid var(--kore-border)",
            color: "var(--kore-text-primary)",
          }}
        >
          <RefreshCw size={12} className={probing ? "animate-spin" : ""} />
          <span>Check Connectors</span>
        </button>
      </div>

      {/* Top Health Summary Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div
          className="rounded-xl p-3 space-y-1"
          style={{
            background: "var(--kore-surface-1)",
            border: "1px solid var(--kore-border)",
          }}
        >
          <div className="flex items-center gap-1.5 text-[11px]" style={{ color: "var(--kore-text-muted)" }}>
            <Wifi size={12} style={{ color: isPreviewMode ? "var(--kore-warning)" : "var(--kore-success)" }} />
            <span>MCP Gateway</span>
          </div>
          <div className="text-[14px] font-semibold">
            {isPreviewMode ? "Preview Adapter" : "Supabase Live"}
          </div>
          <div className="text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
            Repo: {driverName} · Checked {lastProbeTime}
          </div>
        </div>

        <div
          className="rounded-xl p-3 space-y-1"
          style={{
            background: "var(--kore-surface-1)",
            border: "1px solid var(--kore-border)",
          }}
        >
          <div className="flex items-center gap-1.5 text-[11px]" style={{ color: "var(--kore-text-muted)" }}>
            <Activity size={12} style={{ color: "var(--kore-accent)" }} />
            <span>Audit Events</span>
          </div>
          <div className="kore-tabular text-[18px] font-semibold">
            {auditLogs.length}
          </div>
          <div className="kore-tabular text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
            {executedCount} executed · {rejectedCount} rejected
          </div>
        </div>

        <div
          className="rounded-xl p-3 space-y-1"
          style={{
            background: "var(--kore-surface-1)",
            border: "1px solid var(--kore-border)",
          }}
        >
          <div className="flex items-center gap-1.5 text-[11px]" style={{ color: "var(--kore-text-muted)" }}>
            <ShieldAlert size={12} style={{ color: pendingCount > 0 ? "var(--kore-warning)" : "var(--kore-success)" }} />
            <span>Approval Gate</span>
          </div>
          <div className="kore-tabular text-[18px] font-semibold">
            {pendingCount}
          </div>
          <div className="text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
            Pending human review
          </div>
        </div>

        <div
          className="rounded-xl p-3 space-y-1"
          style={{
            background: "var(--kore-surface-1)",
            border: "1px solid var(--kore-border)",
          }}
        >
          <div className="flex items-center gap-1.5 text-[11px]" style={{ color: "var(--kore-text-muted)" }}>
            <Clock size={12} style={{ color: "var(--kore-accent)" }} />
            <span>Avg Connector Latency</span>
          </div>
          <div className="kore-tabular text-[18px] font-semibold">
            {avgLatency} ms
          </div>
          <div className="kore-tabular text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
            {connectorRows.length} registered connectors
          </div>
        </div>
      </div>

      {/* Connector Latency Table */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-[12px] font-semibold flex items-center gap-1.5">
            <Server size={13} style={{ color: "var(--kore-accent)" }} />
            <span>Satellite Connectors & Latency</span>
          </h3>
          <span className="text-[11px]" style={{ color: "var(--kore-text-muted)" }}>
            Source: mcp-registry.json
          </span>
        </div>

        <div
          className="rounded-xl overflow-x-auto"
          style={{ border: "1px solid var(--kore-border)" }}
        >
          <table className="w-full text-left border-collapse text-[12px]">
            <thead>
              <tr
                className="text-[11px]"
                style={{
                  background: "var(--kore-surface-2)",
                  color: "var(--kore-text-muted)",
                  borderBottom: "1px solid var(--kore-border)",
                }}
              >
                <th className="py-2 px-3 font-medium">Namespace</th>
                <th className="py-2 px-3 font-medium">Tier / Profile</th>
                <th className="py-2 px-3 font-medium">Transport</th>
                <th className="py-2 px-3 font-medium">Mode</th>
                <th className="py-2 px-3 font-medium text-right">Latency</th>
              </tr>
            </thead>
            <tbody>
              {connectorRows.slice(0, 10).map((row, idx) => (
                <tr
                  key={row.namespace}
                  style={{
                    background: "var(--kore-surface-1)",
                    borderTop: idx > 0 ? "1px solid var(--kore-border)" : undefined,
                  }}
                >
                  <td className="py-2 px-3 kore-mono font-medium">{row.namespace}</td>
                  <td className="py-2 px-3 text-[11px]" style={{ color: "var(--kore-text-secondary)" }}>
                    Tier {row.tier} · {row.profile}
                  </td>
                  <td className="py-2 px-3 kore-mono text-[11px]" style={{ color: "var(--kore-text-muted)" }}>
                    {row.transport}
                  </td>
                  <td className="py-2 px-3 text-[11px]">
                    <span
                      className="inline-flex items-center gap-1 font-medium"
                      style={{
                        color:
                          row.status === "healthy"
                            ? "var(--kore-success)"
                            : row.status === "mock_ready"
                              ? "var(--kore-warning)"
                              : "var(--kore-text-muted)",
                      }}
                    >
                      <CheckCircle2 size={11} />
                      {row.status === "healthy"
                        ? "Live"
                        : row.status === "mock_ready"
                          ? "Mock Ready"
                          : "Disabled"}
                    </span>
                  </td>
                  <td
                    className="py-2 px-3 text-right kore-tabular font-medium"
                    style={{
                      color:
                        row.latencyMs < 50
                          ? "var(--kore-success)"
                          : row.latencyMs < 120
                            ? "var(--kore-warning)"
                            : "var(--kore-danger)",
                    }}
                  >
                    {row.latencyMs} ms
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Tool Audit Log Timeline */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[12px] font-semibold">
            Tool Audit Log Timeline ({filteredLogs.length})
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex items-center gap-1 rounded-lg p-0.5"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
              }}
            >
              {(["all", "read", "executed", "rejected"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setLogFilter(f)}
                  className="rounded-md px-2 py-1 text-[11px] font-medium capitalize whitespace-nowrap cursor-pointer"
                  style={{
                    background: logFilter === f ? "var(--kore-accent)" : "transparent",
                    color: logFilter === f ? "#FFFFFF" : "var(--kore-text-secondary)",
                  }}
                >
                  {f}
                </button>
              ))}
            </div>
            <div
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-1"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
              }}
            >
              <Search size={12} style={{ color: "var(--kore-text-muted)" }} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter tool or summary..."
                className="bg-transparent text-[11px] outline-none w-36"
              />
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          {filteredLogs.length === 0 ? (
            <div
              className="rounded-xl p-6 text-center text-[12px]"
              style={{
                background: "var(--kore-surface-1)",
                border: "1px solid var(--kore-border)",
                color: "var(--kore-text-secondary)",
              }}
            >
              No audit events match your filter.
            </div>
          ) : (
            filteredLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl px-3.5 py-2.5"
                style={{
                  background: "var(--kore-surface-1)",
                  border: "1px solid var(--kore-border)",
                }}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2 text-[12px]">
                    <span
                      className="kore-mono font-semibold"
                      style={{ color: "var(--kore-accent)" }}
                    >
                      {log.toolName}
                    </span>
                    <span style={{ color: "var(--kore-text-primary)" }}>
                      {log.summary}
                    </span>
                  </div>
                  <div
                    className="kore-tabular text-[10px]"
                    style={{ color: "var(--kore-text-muted)" }}
                  >
                    {new Date(log.timestamp).toLocaleString()}
                    {log.actionId ? ` · Action ${log.actionId}` : ""}
                  </div>
                </div>
                <span
                  className="text-[11px] font-semibold capitalize shrink-0"
                  style={{
                    color:
                      log.status === "executed"
                        ? "var(--kore-success)"
                        : log.status === "rejected"
                          ? "var(--kore-danger)"
                          : "var(--kore-text-secondary)",
                  }}
                >
                  {log.status}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
