import { Pin } from "lucide-react";
import { APP_REGISTRY } from "../../kernel/AppRegistry";
import { useWindowManagerStore } from "../../kernel/useWindowManagerStore";
import { useConnectorMode } from "../../kernel/useConnectorMode";
import { SquircleAppIcon } from "../../shell/AppIcon";

export function AppStoreApp() {
  const { pinnedDockApps, enabledApps, togglePinDockApp, toggleEnabledApp, openApp } =
    useWindowManagerStore();
  const { modes, setMode } = useConnectorMode();

  return (
    <div className="p-4 space-y-4">
      <div>
        <h2 className="text-[15px] font-semibold">App Store & Module Registry</h2>
        <p className="text-[11px]" style={{ color: "var(--kore-text-secondary)" }}>
          Enable OS modules, pin Dock icons, and toggle Mock vs. Live satellite connectors.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {APP_REGISTRY.map((app) => {
          const isPinned = pinnedDockApps.includes(app.id);
          const isEnabled = enabledApps[app.id] ?? true;
          const connectorId = app.satelliteConnectorId;
          const mode = connectorId ? (modes[connectorId] ?? "mock") : undefined;

          return (
            <div
              key={app.id}
              className="rounded-xl p-3.5 flex flex-col gap-2.5"
              style={{ background: "var(--kore-surface-1)", border: "1px solid var(--kore-border)" }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <SquircleAppIcon name={app.icon} accentColor={app.accentColor} size="md" />
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-semibold">{app.title}</div>
                    <div className="text-[10px] uppercase" style={{ color: "var(--kore-text-muted)" }}>
                      {app.kind} · {app.category}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openApp(app.id)}
                  className="rounded-lg px-2 py-1 text-[10px] font-medium cursor-pointer"
                  style={{ background: "var(--kore-accent-soft)", color: "var(--kore-accent)" }}
                >
                  Open
                </button>
              </div>

              <p className="text-[11px]" style={{ color: "var(--kore-text-secondary)" }}>
                {app.description}
              </p>

              <div className="flex items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleEnabledApp(app.id)}
                    className="rounded-md px-2 py-1 text-[10px] font-medium cursor-pointer"
                    style={{
                      background: isEnabled ? "rgba(48,209,88,0.16)" : "var(--kore-surface-2)",
                      color: isEnabled ? "var(--kore-success)" : "var(--kore-text-muted)",
                    }}
                  >
                    {isEnabled ? "Enabled" : "Disabled"}
                  </button>
                  <button
                    type="button"
                    onClick={() => togglePinDockApp(app.id)}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-medium cursor-pointer"
                    style={{
                      background: isPinned ? "var(--kore-accent-soft)" : "var(--kore-surface-2)",
                      color: isPinned ? "var(--kore-accent)" : "var(--kore-text-secondary)",
                    }}
                  >
                    <Pin size={10} /> {isPinned ? "Pinned" : "Pin"}
                  </button>
                </div>

                {connectorId && mode && (
                  <button
                    type="button"
                    onClick={() => setMode(connectorId, mode === "mock" ? "live" : "mock")}
                    className="rounded-md px-2 py-1 text-[10px] font-semibold uppercase cursor-pointer"
                    style={{
                      background:
                        mode === "live" ? "rgba(48,209,88,0.18)" : "rgba(255,159,10,0.16)",
                      color: mode === "live" ? "var(--kore-success)" : "var(--kore-warning)",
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
