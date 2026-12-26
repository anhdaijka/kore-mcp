import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  ChevronDown,
  Command,
  Moon,
  Music,
  Pause,
  Play,
  Search,
  ShieldAlert,
  Sun,
  Users,
  User,
} from "lucide-react";
import { useThemeStore } from "../kernel/useThemeStore";
import { useWindowManagerStore } from "../kernel/useWindowManagerStore";
import { useApprovalsStore } from "../kernel/useApprovalsStore";
import { useConnectorMode } from "../kernel/useConnectorMode";
import { getAppManifest } from "../kernel/AppRegistry";
import { WORKSPACE_PROFILES, type WorkspaceId } from "../kernel/types";
import { useOsAudioStore } from "../lib/audio/osAudioEngine";

interface MenuBarProps {
  onOpenSpotlight: () => void;
  onOpenLaunchpad: () => void;
}

export function MenuBar({ onOpenSpotlight, onOpenLaunchpad }: MenuBarProps) {
  const { theme, toggleTheme, showClockSeconds } = useThemeStore();
  const [clock, setClock] = useState(() => formatClock(new Date(), showClockSeconds));
  const [wsMenuOpen, setWsMenuOpen] = useState(false);
  const wsMenuRef = useRef<HTMLDivElement>(null);

  const isPreviewMode = useConnectorMode((s) => s.isPreviewMode);
  const activeWorkspace = useWindowManagerStore((s) => s.activeWorkspace);
  const workspaces = useWindowManagerStore((s) => s.workspaces);
  const switchWorkspace = useWindowManagerStore((s) => s.switchWorkspace);
  const windows = useWindowManagerStore((s) => s.windows);
  const openApp = useWindowManagerStore((s) => s.openApp);

  const isPlaying = useOsAudioStore((s) => s.isPlaying);
  const currentTrackId = useOsAudioStore((s) => s.currentTrackId);
  const tracks = useOsAudioStore((s) => s.tracks);
  const togglePlay = useOsAudioStore((s) => s.togglePlay);
  const activeTrack = tracks.find((t) => t.id === currentTrackId) ?? tracks[0];

  const pendingCount = useApprovalsStore(
    (s) => s.actions.filter((a) => a.status === "awaiting_approval").length,
  );

  const focusedWindow = windows.find((w) => w.isFocused && w.state !== "minimized");
  const focusedManifest = focusedWindow ? getAppManifest(focusedWindow.appId) : undefined;
  const activeProfile =
    WORKSPACE_PROFILES.find((p) => p.id === activeWorkspace) ?? WORKSPACE_PROFILES[0];

  useEffect(() => {
    setClock(formatClock(new Date(), showClockSeconds));
    const timer = window.setInterval(
      () => setClock(formatClock(new Date(), showClockSeconds)),
      showClockSeconds ? 1000 : 15000,
    );
    return () => window.clearInterval(timer);
  }, [showClockSeconds]);

  useEffect(() => {
    if (!wsMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (wsMenuRef.current && !wsMenuRef.current.contains(e.target as Node)) {
        setWsMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setWsMenuOpen(false);
    };
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [wsMenuOpen]);

  const handleSelectWorkspace = (id: WorkspaceId) => {
    switchWorkspace(id);
    setWsMenuOpen(false);
  };

  return (
    <header
      className="kore-glass-menubar fixed top-0 left-0 right-0 z-50 flex h-7 items-center justify-between px-3 text-[12px] select-none"
      style={{ color: "var(--kore-text-primary)" }}
    >
      {/* Left: KoreMCP Icon, Active App, Workspace Switcher, Preview/Live Pill */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenLaunchpad}
          className="kore-hover-surface flex items-center gap-1.5 rounded px-1.5 py-0.5 font-semibold tracking-tight whitespace-nowrap shrink-0 cursor-pointer"
          title="KoreMCP App Launcher"
        >
          <span
            className="flex h-4 w-4 items-center justify-center rounded-[4px] text-white"
            style={{ background: "var(--kore-accent)" }}
          >
            <Command size={10} strokeWidth={2.5} />
          </span>
          <span>KoreMCP</span>
        </button>

        <span
          aria-hidden="true"
          className="text-[11px]"
          style={{ color: "var(--kore-text-muted)" }}
        >
          /
        </span>

        <span
          className="font-medium truncate max-w-[160px] whitespace-nowrap"
          style={{ color: "var(--kore-text-primary)" }}
        >
          {focusedManifest?.shortTitle ?? "Desktop"}
        </span>

        {/* Personal / Shared Workspace Switcher */}
        <div ref={wsMenuRef} className="relative">
          <button
            type="button"
            onClick={() => setWsMenuOpen((v) => !v)}
            aria-expanded={wsMenuOpen}
            aria-haspopup="menu"
            className="kore-hover-surface flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
            style={{
              background: wsMenuOpen ? "var(--kore-accent-soft)" : "var(--kore-surface-2)",
              color: wsMenuOpen ? "var(--kore-accent)" : "var(--kore-text-secondary)",
            }}
            title="Switch Workspace (Personal / Shared)"
          >
            {activeWorkspace === "shared" ? <Users size={11} /> : <User size={11} />}
            <span>{activeProfile.label}</span>
            <ChevronDown size={10} />
          </button>

          <AnimatePresence>
            {wsMenuOpen && (
              <motion.div
                role="menu"
                initial={{ opacity: 0, y: -4, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.97 }}
                transition={{ duration: 0.14 }}
                className="kore-glass-popover absolute left-0 top-7 z-50 w-64 rounded-[12px] p-1.5"
              >
                <div
                  className="px-2.5 py-1 text-[10px] font-medium"
                  style={{ color: "var(--kore-text-muted)" }}
                >
                  Workspaces
                </div>
                {WORKSPACE_PROFILES.map((profile) => {
                  const isActive = profile.id === activeWorkspace;
                  const winCount = workspaces[profile.id]?.windows.length ?? 0;
                  return (
                    <button
                      key={profile.id}
                      role="menuitemradio"
                      aria-checked={isActive}
                      type="button"
                      onClick={() => handleSelectWorkspace(profile.id)}
                      className="kore-hover-surface flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left cursor-pointer"
                      style={{
                        background: isActive ? "var(--kore-accent-soft)" : undefined,
                      }}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[12px] font-medium">
                          {profile.id === "shared" ? (
                            <Users size={12} style={{ color: "var(--kore-accent)" }} />
                          ) : (
                            <User size={12} style={{ color: "var(--kore-accent)" }} />
                          )}
                          <span style={{ color: "var(--kore-text-primary)" }}>
                            {profile.label}
                          </span>
                          <span
                            className="kore-tabular text-[10px]"
                            style={{ color: "var(--kore-text-muted)" }}
                          >
                            · {winCount} {winCount === 1 ? "win" : "wins"}
                          </span>
                        </div>
                        <div
                          className="mt-0.5 text-[10px] leading-snug"
                          style={{ color: "var(--kore-text-secondary)" }}
                        >
                          {profile.description}
                        </div>
                      </div>
                      {isActive && (
                        <Check
                          size={13}
                          className="mt-0.5 shrink-0"
                          style={{ color: "var(--kore-accent)" }}
                        />
                      )}
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Preview / Live Status Pill */}
        <button
          type="button"
          onClick={() => openApp("system-app-store")}
          className="hidden md:inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-85"
          style={{
            background: isPreviewMode ? "var(--kore-warning-soft)" : "var(--kore-success-soft)",
            color: isPreviewMode ? "var(--kore-warning)" : "var(--kore-success)",
          }}
          title={
            isPreviewMode
              ? "Preview Mode: localStorage + Mock Satellite Adapters. Click to manage connectors."
              : "Live Mode: Connected to Supabase & live satellite endpoints."
          }
        >
          <span>{isPreviewMode ? "Preview" : "Live"}</span>
        </button>
      </div>

      {/* Right: Now Playing, Approvals Badge, Spotlight Trigger, Theme Toggle, Tabular Clock */}
      <div className="flex items-center gap-1 shrink-0">
        {/* Compact Menu Bar Now Playing Controller */}
        <div
          className="hidden sm:flex items-center gap-1 rounded-md px-1.5 py-0.5 transition-colors"
          style={{
            background: isPlaying ? "var(--kore-accent-soft)" : "transparent",
            color: isPlaying ? "var(--kore-accent)" : "var(--kore-text-secondary)",
          }}
        >
          <button
            type="button"
            onClick={togglePlay}
            className="flex items-center justify-center rounded p-0.5 cursor-pointer hover:opacity-80"
            title={isPlaying ? `Pause ${activeTrack?.title ?? "Music"}` : `Play ${activeTrack?.title ?? "Music"}`}
            aria-label={isPlaying ? "Pause OS Music" : "Play OS Music"}
          >
            {isPlaying ? <Pause size={11} /> : <Play size={11} />}
          </button>
          <button
            type="button"
            onClick={() => openApp("native-music-player")}
            className="flex items-center gap-1 text-[11px] font-medium cursor-pointer hover:opacity-85"
            title="Open Music & Soundscapes"
          >
            <Music size={11} />
            {isPlaying && activeTrack && (
              <span className="max-w-[110px] truncate">{activeTrack.title}</span>
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={() => openApp("system-approvals")}
          className="flex items-center gap-1 rounded-md px-1.5 py-0.5 whitespace-nowrap cursor-pointer transition-colors"
          style={{
            background: pendingCount > 0 ? "var(--kore-warning-soft)" : "transparent",
            color: pendingCount > 0 ? "var(--kore-warning)" : "var(--kore-text-secondary)",
          }}
          title={`Pending Approvals (${pendingCount})`}
          aria-label={`Pending Approvals: ${pendingCount}`}
        >
          <ShieldAlert size={13} />
          <span className="kore-tabular text-[11px] font-semibold">{pendingCount}</span>
        </button>

        <button
          type="button"
          onClick={onOpenSpotlight}
          className="kore-hover-surface flex items-center gap-1 rounded-md px-1.5 py-0.5 whitespace-nowrap cursor-pointer"
          style={{ color: "var(--kore-text-secondary)" }}
          title="Spotlight Search (Cmd/Ctrl+K)"
          aria-label="Open Spotlight Search"
        >
          <Search size={13} />
          <span className="hidden sm:inline text-[10px] font-medium opacity-80">⌘K</span>
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          className="kore-hover-surface flex items-center justify-center rounded-md px-1.5 py-0.5 cursor-pointer"
          style={{ color: "var(--kore-text-secondary)" }}
          title={`Switch to ${theme === "dark_sapphire" ? "Light Clean" : "Dark Sapphire"} theme`}
          aria-label="Toggle color theme"
        >
          {theme === "dark_sapphire" ? <Sun size={13} /> : <Moon size={13} />}
        </button>

        <time
          className="kore-tabular pl-1.5 text-[11px] font-medium whitespace-nowrap"
          style={{ color: "var(--kore-text-primary)" }}
        >
          {clock}
        </time>
      </div>
    </header>
  );
}

function formatClock(date: Date, includeSeconds: boolean): string {
  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    ...(includeSeconds ? { second: "2-digit" } : {}),
  });
}
