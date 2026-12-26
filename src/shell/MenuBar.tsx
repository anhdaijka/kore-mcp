import { useEffect, useState } from "react";
import { Moon, Search, ShieldAlert, Sun, Sparkles } from "lucide-react";
import { useThemeStore } from "../kernel/useThemeStore";
import { useWindowManagerStore } from "../kernel/useWindowManagerStore";
import { useApprovalsStore } from "../kernel/useApprovalsStore";
import { useConnectorMode } from "../kernel/useConnectorMode";
import { getAppManifest } from "../kernel/AppRegistry";

interface MenuBarProps {
  onOpenSpotlight: () => void;
  onTogglePetChat: () => void;
}

export function MenuBar({ onOpenSpotlight, onTogglePetChat }: MenuBarProps) {
  const [clock, setClock] = useState(() => formatClock(new Date()));
  const { theme, toggleTheme } = useThemeStore();
  const isPreviewMode = useConnectorMode((s) => s.isPreviewMode);
  const windows = useWindowManagerStore((s) => s.windows);
  const openApp = useWindowManagerStore((s) => s.openApp);
  const pendingCount = useApprovalsStore(
    (s) => s.actions.filter((a) => a.status === "awaiting_approval").length,
  );

  const focusedWindow = windows.find((w) => w.isFocused && w.state !== "minimized");
  const focusedManifest = focusedWindow ? getAppManifest(focusedWindow.appId) : undefined;

  useEffect(() => {
    const timer = window.setInterval(() => setClock(formatClock(new Date())), 15000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <header
      className="kore-glass-menubar fixed top-0 left-0 right-0 z-50 flex h-7 items-center justify-between px-3 text-[12px] select-none"
      style={{ color: "var(--kore-text-primary)" }}
    >
      {/* Left: Brand & Active App */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => openApp("system-finder")}
          className="flex items-center gap-1.5 font-semibold tracking-tight hover:opacity-80 cursor-pointer"
        >
          <span
            className="inline-block h-2.5 w-2.5 rounded-full"
            style={{ background: "var(--kore-accent)" }}
          />
          <span>KoreMCP</span>
        </button>

        <span
          className="font-medium truncate max-w-[180px]"
          style={{ color: "var(--kore-text-secondary)" }}
        >
          {focusedManifest?.shortTitle ?? "Desktop"}
        </span>

        <span
          className="hidden sm:inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-medium"
          style={{
            background: "var(--kore-surface-2)",
            color: "var(--kore-text-secondary)",
          }}
        >
          Personal
        </span>

        {isPreviewMode && (
          <span
            className="hidden md:inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium"
            style={{
              background: "rgba(255, 159, 10, 0.16)",
              color: "var(--kore-warning)",
            }}
            title="Supabase env not configured — using localStorage & Mock Satellite Adapters"
          >
            Preview Mode
          </span>
        )}
      </div>

      {/* Right: System Controls */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => openApp("system-approvals")}
          className="flex items-center gap-1 rounded px-1.5 py-0.5 hover:opacity-90 cursor-pointer transition-colors"
          style={{
            background: pendingCount > 0 ? "rgba(255, 159, 10, 0.18)" : "transparent",
            color: pendingCount > 0 ? "var(--kore-warning)" : "var(--kore-text-secondary)",
          }}
          title="Approval Center"
        >
          <ShieldAlert size={13} />
          <span className="kore-tabular text-[11px] font-medium">{pendingCount}</span>
        </button>

        <button
          type="button"
          onClick={onTogglePetChat}
          className="flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-white/10 cursor-pointer"
          style={{ color: "var(--kore-text-secondary)" }}
          title="Toggle Pet Command Sheet (Cmd/Ctrl+J)"
        >
          <Sparkles size={13} />
        </button>

        <button
          type="button"
          onClick={onOpenSpotlight}
          className="flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-white/10 cursor-pointer"
          style={{ color: "var(--kore-text-secondary)" }}
          title="Spotlight Search (Cmd/Ctrl+K)"
        >
          <Search size={13} />
          <span className="hidden sm:inline text-[10px] opacity-75">⌘K</span>
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          className="flex items-center justify-center rounded px-1.5 py-0.5 hover:bg-white/10 cursor-pointer"
          style={{ color: "var(--kore-text-secondary)" }}
          title={`Switch to ${theme === "dark_sapphire" ? "Light" : "Dark Sapphire"} theme`}
        >
          {theme === "dark_sapphire" ? <Sun size={13} /> : <Moon size={13} />}
        </button>

        <span
          className="kore-tabular pl-1.5 text-[11px] font-medium"
          style={{ color: "var(--kore-text-primary)" }}
        >
          {clock}
        </span>
      </div>
    </header>
  );
}

function formatClock(date: Date): string {
  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}
