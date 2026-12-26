import { useMemo, useState } from "react";
import { Pin, Search } from "lucide-react";
import osConfig from "../../config/os.config.json";
import mcpRegistry from "../../config/mcp-registry.json";
import { APP_REGISTRY } from "../../kernel/AppRegistry";
import { useWindowManagerStore } from "../../kernel/useWindowManagerStore";
import { useConnectorMode } from "../../kernel/useConnectorMode";
import { SquircleAppIcon } from "../../shell/AppIcon";

type KindFilter = "all" | "system" | "native" | "satellite";

const OS_APPS_META = osConfig.apps as Record<
  string,
  { enabled?: boolean; tier?: number; connector?: string; connectors?: string[] }
>;

export function AppStoreApp() {
  const { pinnedDockApps, enabledApps, togglePinDockApp, toggleEnabledApp, openApp } =
    useWindowManagerStore();
  const { modes, setMode } = useConnectorMode();

  const [filter, setFilter] = useState<KindFilter>("all");
  const [query, setQuery] = useState("");

  const filteredApps = useMemo(() => {
    const q = query.trim().toLowerCase();
    return APP_REGISTRY.filter((app) => {
      if (filter !== "all" && app.kind !== filter) return false;
      if (!q) return true;
      return (
        app.title.toLowerCase().includes(q) ||
        app.description.toLowerCase().includes(q) ||
        app.category.toLowerCase().includes(q)
      );
    });
  }, [filter, query]);

  return (
    <div className="p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-semibold">App Store & Module Registry</h2>
          <p
            className="text-[11px]"
            style={{ color: "var(--kore-text-secondary)" }}
          >
            Driven by <code className="kore-mono">os.config.json</code> &{" "}
            <code className="kore-mono">mcp-registry.json</code> · Enable modules, pin Dock icons, and inspect connector modes.
          </p>
        </div>
        <span
          className="kore-tabular text-[11px]"
          style={{ color: "var(--kore-text-muted)" }}
        >
          {APP_REGISTRY.length} registered modules · {mcpRegistry.connectors.length} MCP connectors
        </span>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="inline-flex items-center gap-1 rounded-lg p-1"
          style={{
            background: "var(--kore-surface-2)",
            border: "1px solid var(--kore-border)",
          }}
        >
          {(
            [
              { id: "all", label: "All" },
              { id: "system", label: "System" },
              { id: "native", label: "Native Mini-Apps" },
              { id: "satellite", label: "Satellites" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className="rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap cursor-pointer"
              style={{
                background: filter === item.id ? "var(--kore-accent)" : "transparent",
                color: filter === item.id ? "#FFFFFF" : "var(--kore-text-secondary)",
              }}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5"
          style={{
            background: "var(--kore-surface-2)",
            border: "1px solid var(--kore-border)",
          }}
        >
          <Search size={13} style={{ color: "var(--kore-text-muted)" }} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter apps..."
            className="bg-transparent text-[12px] outline-none w-40"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {filteredApps.map((app) => {
          const isPinned = pinnedDockApps.includes(app.id);
          const isEnabled = enabledApps[app.id] ?? true;
          const connectorId = app.satelliteConnectorId;
          const mode = connectorId ? (modes[connectorId] ?? "mock") : undefined;
          const osMeta = OS_APPS_META[app.id];
          const registryConnector = connectorId
            ? mcpRegistry.connectors.find((c) => c.namespace === connectorId)
            : undefined;

          return (
            <div
              key={app.id}
              className="rounded-xl p-3.5 flex flex-col gap-2.5"
              style={{
                background: "var(--kore-surface-1)",
                border: "1px solid var(--kore-border)",
                opacity: isEnabled ? 1 : 0.72,
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <SquircleAppIcon
                    name={app.icon}
                    accentColor={app.accentColor}
                    size="md"
                  />
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-semibold">
                      {app.title}
                    </div>
                    <div
                      className="text-[11px] capitalize"
                      style={{ color: "var(--kore-text-muted)" }}
                    >
                      {app.kind} · {app.category}
                      {osMeta?.tier ? ` · Tier ${osMeta.tier}` : ""}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openApp(app.id)}
                  className="rounded-lg px-2.5 py-1 text-[11px] font-medium whitespace-nowrap cursor-pointer"
                  style={{
                    background: "var(--kore-accent-soft)",
                    color: "var(--kore-accent)",
                  }}
                >
                  Open
                </button>
              </div>

              <p
                className="text-[11px] leading-relaxed"
                style={{ color: "var(--kore-text-secondary)" }}
              >
                {app.description}
              </p>

              {registryConnector && (
                <div
                  className="kore-mono text-[10px] truncate"
                  style={{ color: "var(--kore-text-muted)" }}
                >
                  MCP: {registryConnector.namespace} · {registryConnector.transport}
                  {"endpointUrl" in registryConnector && registryConnector.endpointUrl
                    ? ` · ${registryConnector.endpointUrl}`
                    : ""}
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleEnabledApp(app.id)}
                    className="rounded-md px-2 py-1 text-[11px] font-medium whitespace-nowrap cursor-pointer"
                    style={{
                      background: isEnabled
                        ? "rgba(48,209,88,0.16)"
                        : "var(--kore-surface-2)",
                      color: isEnabled
                        ? "var(--kore-success)"
                        : "var(--kore-text-muted)",
                    }}
                  >
                    {isEnabled ? "Enabled" : "Disabled"}
                  </button>
                  <button
                    type="button"
                    onClick={() => togglePinDockApp(app.id)}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium whitespace-nowrap cursor-pointer"
                    style={{
                      background: isPinned
                        ? "var(--kore-accent-soft)"
                        : "var(--kore-surface-2)",
                      color: isPinned
                        ? "var(--kore-accent)"
                        : "var(--kore-text-secondary)",
                    }}
                  >
                    <Pin size={10} /> {isPinned ? "Pinned" : "Pin"}
                  </button>
                </div>

                {connectorId && mode && (
                  <button
                    type="button"
                    onClick={() =>
                      setMode(connectorId, mode === "mock" ? "live" : "mock")
                    }
                    className="rounded-md px-2 py-1 text-[11px] font-semibold capitalize whitespace-nowrap cursor-pointer"
                    style={{
                      background:
                        mode === "live"
                          ? "rgba(48,209,88,0.18)"
                          : "rgba(255,159,10,0.16)",
                      color:
                        mode === "live"
                          ? "var(--kore-success)"
                          : "var(--kore-warning)",
                    }}
                  >
                    {mode}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
