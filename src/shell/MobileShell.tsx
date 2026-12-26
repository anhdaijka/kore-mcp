import { useState, type ReactNode } from "react";
import { Home, LayoutGrid, PlusCircle, ShieldCheck, Sparkles } from "lucide-react";
import { APP_REGISTRY, getAppManifest } from "../kernel/AppRegistry";
import { useApprovalsStore } from "../kernel/useApprovalsStore";
import { SquircleAppIcon } from "./AppIcon";

interface MobileShellProps {
  renderApp: (appId: string) => ReactNode;
  onOpenSpotlight: () => void;
  onTogglePetChat: () => void;
}

export function MobileShell({
  renderApp,
  onOpenSpotlight,
  onTogglePetChat,
}: MobileShellProps) {
  const [tab, setTab] = useState<"desktop" | "apps" | "approvals">("apps");
  const [activeAppId, setActiveAppId] = useState<string>("sat-ghostfolio");
  const pendingCount = useApprovalsStore(
    (s) => s.actions.filter((a) => a.status === "awaiting_approval").length,
  );
  const manifest = getAppManifest(activeAppId);

  return (
    <div className="flex h-full flex-col kore-wallpaper">
      <header
        className="kore-glass-menubar flex h-11 shrink-0 items-center justify-between px-4"
        style={{ color: "var(--kore-text-primary)" }}
      >
        <div className="flex items-center gap-2 font-semibold text-[14px]">
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ background: "var(--kore-accent)" }}
          />
          <span>{tab === "desktop" ? manifest?.shortTitle ?? "KoreMCP" : "KoreMCP"}</span>
        </div>
        <button
          type="button"
          onClick={onTogglePetChat}
          className="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium cursor-pointer"
          style={{ background: "var(--kore-accent-soft)", color: "var(--kore-accent)" }}
        >
          <Sparkles size={13} />
          <span>Pet AI</span>
        </button>
      </header>

      <main className="kore-scroll flex-1 overflow-auto min-h-0">
        {tab === "apps" && (
          <div className="grid grid-cols-3 gap-4 p-5">
            {APP_REGISTRY.map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={() => {
                  setActiveAppId(app.id);
                  setTab("desktop");
                }}
                className="flex flex-col items-center gap-2 rounded-xl p-2 hover:bg-white/10 cursor-pointer"
              >
                <SquircleAppIcon name={app.icon} accentColor={app.accentColor} size="lg" />
                <span className="text-[11px] font-medium text-center leading-tight">
                  {app.shortTitle}
                </span>
              </button>
            ))}
          </div>
        )}

        {tab === "desktop" && (
          <div className="h-full" style={{ background: "var(--kore-window-bg)" }}>
            {renderApp(activeAppId)}
          </div>
        )}

        {tab === "approvals" && (
          <div className="h-full" style={{ background: "var(--kore-window-bg)" }}>
            {renderApp("system-approvals")}
          </div>
        )}
      </main>

      <nav
        className="kore-glass-menubar flex h-14 shrink-0 items-center justify-around border-t border-b-0 px-2"
        style={{ borderColor: "var(--kore-border)" }}
      >
        <button
          type="button"
          onClick={() => setTab("desktop")}
          className="flex flex-col items-center gap-0.5 text-[10px] cursor-pointer"
          style={{ color: tab === "desktop" ? "var(--kore-accent)" : "var(--kore-text-secondary)" }}
        >
          <Home size={18} />
          <span>Active</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("apps")}
          className="flex flex-col items-center gap-0.5 text-[10px] cursor-pointer"
          style={{ color: tab === "apps" ? "var(--kore-accent)" : "var(--kore-text-secondary)" }}
        >
          <LayoutGrid size={18} />
          <span>Apps</span>
        </button>
        <button
          type="button"
          onClick={onOpenSpotlight}
          className="flex flex-col items-center gap-0.5 text-[10px] cursor-pointer"
          style={{ color: "var(--kore-text-secondary)" }}
        >
          <PlusCircle size={18} />
          <span>Capture</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("approvals")}
          className="relative flex flex-col items-center gap-0.5 text-[10px] cursor-pointer"
          style={{ color: tab === "approvals" ? "var(--kore-accent)" : "var(--kore-text-secondary)" }}
        >
          <ShieldCheck size={18} />
          <span>Approvals</span>
          {pendingCount > 0 && (
            <span
              className="kore-tabular absolute -top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold text-white"
              style={{ background: "var(--kore-warning)" }}
            >
              {pendingCount}
            </span>
          )}
        </button>
      </nav>
    </div>
  );
}
