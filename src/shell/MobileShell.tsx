import { useMemo, useState, type ReactNode } from "react";
import {
  Archive,
  Check,
  Command,
  Inbox,
  LayoutGrid,
  Monitor,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  User,
} from "lucide-react";
import { APP_REGISTRY, getAppManifest } from "../kernel/AppRegistry";
import { useApprovalsStore } from "../kernel/useApprovalsStore";
import { useWindowManagerStore } from "../kernel/useWindowManagerStore";
import { useCaptureInboxStore } from "../kernel/useCaptureInboxStore";
import { useConnectorMode } from "../kernel/useConnectorMode";
import { SquircleAppIcon } from "./AppIcon";

interface MobileShellProps {
  renderApp: (appId: string) => ReactNode;
  onOpenSpotlight: () => void;
  onTogglePetChat: () => void;
}

type MobileTab = "desktop" | "apps" | "capture" | "approvals";

export function MobileShell({
  renderApp,
  onOpenSpotlight,
  onTogglePetChat,
}: MobileShellProps) {
  const [tab, setTab] = useState<MobileTab>("desktop");
  const [appQuery, setAppQuery] = useState("");
  const [captureText, setCaptureText] = useState("");
  const [inboxFilter, setInboxFilter] = useState<"inbox" | "triaged" | "all">("inbox");

  const activeWorkspace = useWindowManagerStore((s) => s.activeWorkspace);
  const switchWorkspace = useWindowManagerStore((s) => s.switchWorkspace);
  const windows = useWindowManagerStore((s) => s.windows);
  const enabledApps = useWindowManagerStore((s) => s.enabledApps);
  const openApp = useWindowManagerStore((s) => s.openApp);
  const focusWindow = useWindowManagerStore((s) => s.focusWindow);

  const isPreviewMode = useConnectorMode((s) => s.isPreviewMode);
  const proposeAction = useApprovalsStore((s) => s.proposeAction);
  const pendingCount = useApprovalsStore(
    (s) => s.actions.filter((a) => a.status === "awaiting_approval").length,
  );

  const captureItems = useCaptureInboxStore((s) => s.items);
  const submitCapture = useCaptureInboxStore((s) => s.submitCapture);
  const setCaptureStatus = useCaptureInboxStore((s) => s.setStatus);

  const activeWindow =
    windows.find((w) => w.isFocused && w.state !== "minimized") ??
    windows[0];
  const activeAppId = activeWindow?.appId ?? "sat-ghostfolio";
  const activeManifest = getAppManifest(activeAppId);

  const workspaceInbox = useMemo(
    () => captureItems.filter((item) => item.workspaceId === activeWorkspace),
    [captureItems, activeWorkspace],
  );

  const unreadInboxCount = useMemo(
    () => workspaceInbox.filter((item) => item.status === "inbox").length,
    [workspaceInbox],
  );

  const visibleInbox = useMemo(() => {
    if (inboxFilter === "all") return workspaceInbox;
    return workspaceInbox.filter((item) => item.status === inboxFilter);
  }, [workspaceInbox, inboxFilter]);

  const filteredApps = useMemo(() => {
    const q = appQuery.trim().toLowerCase();
    return APP_REGISTRY.filter((app) => {
      if (!(enabledApps[app.id] ?? true)) return false;
      if (!q) return true;
      return (
        app.title.toLowerCase().includes(q) ||
        app.shortTitle.toLowerCase().includes(q) ||
        app.category.toLowerCase().includes(q)
      );
    });
  }, [appQuery, enabledApps]);

  const handleCaptureSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!captureText.trim()) return;
    submitCapture({
      text: captureText,
      source: "mobile_capture",
      workspaceId: activeWorkspace,
    });
    setCaptureText("");
  };

  const handlePromoteCapture = (id: string, text: string) => {
    proposeAction({
      toolName: "core__propose_capture_triage",
      targetAppId: "sat-knowledge-git",
      sourceChannel: "spotlight",
      humanSummary: `File mobile capture: "${text}"`,
      payload: { captureId: id, text, workspace: activeWorkspace },
      diffPreview: { before: null, after: { captureId: id, text } },
    });
    setCaptureStatus(id, "triaged");
  };

  const headerTitle =
    tab === "desktop"
      ? activeManifest?.shortTitle ?? "Desktop"
      : tab === "apps"
        ? "Apps"
        : tab === "capture"
          ? "Capture"
          : "Approvals";

  return (
    <div className="flex h-full flex-col kore-wallpaper">
      {/* Compact Adaptive Header (44px) */}
      <header
        className="kore-glass-menubar flex h-11 shrink-0 items-center justify-between gap-2 px-3 select-none"
        style={{ color: "var(--kore-text-primary)" }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-white"
            style={{ background: "var(--kore-accent)" }}
          >
            <Command size={13} strokeWidth={2.5} />
          </span>
          <span className="truncate text-[14px] font-semibold tracking-tight">
            {headerTitle}
          </span>
          <span
            className="text-[10px] font-semibold shrink-0"
            style={{
              color: isPreviewMode ? "var(--kore-warning)" : "var(--kore-success)",
            }}
          >
            {isPreviewMode ? "Preview" : "Live"}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() =>
              switchWorkspace(activeWorkspace === "personal" ? "shared" : "personal")
            }
            aria-label="Switch Workspace"
            className="flex min-h-[34px] items-center gap-1 rounded-lg px-2 text-[11px] font-medium whitespace-nowrap cursor-pointer"
            style={{
              background: "var(--kore-surface-2)",
              color: "var(--kore-text-secondary)",
            }}
          >
            {activeWorkspace === "shared" ? <Users size={12} /> : <User size={12} />}
            <span className="capitalize">{activeWorkspace}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSpotlight}
            aria-label="Open Spotlight Search"
            className="flex h-9 w-9 items-center justify-center rounded-lg cursor-pointer"
            style={{
              background: "var(--kore-surface-2)",
              color: "var(--kore-text-secondary)",
            }}
          >
            <Search size={15} />
          </button>

          <button
            type="button"
            onClick={onTogglePetChat}
            aria-label="Open AI Pet Command Sheet"
            className="flex min-h-[34px] items-center gap-1 rounded-lg px-2.5 text-[11px] font-semibold whitespace-nowrap cursor-pointer"
            style={{
              background: "var(--kore-accent-soft)",
              color: "var(--kore-accent)",
            }}
          >
            <Sparkles size={13} />
            <span>Pet</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="kore-scroll flex-1 overflow-auto min-h-0 p-2.5">
        {tab === "desktop" && (
          <div className="flex h-full flex-col gap-2">
            {windows.length > 1 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 shrink-0">
                {windows.map((win) => {
                  const isCurrent = win.windowId === activeWindow?.windowId;
                  const m = getAppManifest(win.appId);
                  return (
                    <button
                      key={win.windowId}
                      type="button"
                      onClick={() => focusWindow(win.windowId)}
                      className="flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 text-[12px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                      style={{
                        background: isCurrent
                          ? "var(--kore-accent)"
                          : "var(--kore-surface-2)",
                        color: isCurrent ? "#FFFFFF" : "var(--kore-text-secondary)",
                      }}
                    >
                      <span>{m?.shortTitle ?? win.title}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <section
              aria-label={activeManifest?.title ?? "Active App"}
              className="kore-glass-window kore-scroll flex-1 overflow-auto min-h-0"
            >
              {renderApp(activeAppId)}
            </section>
          </div>
        )}

        {tab === "apps" && (
          <div className="space-y-4 p-2">
            <div
              className="flex items-center gap-2 rounded-xl px-3 py-2.5"
              style={{
                background: "var(--kore-window-bg)",
                border: "1px solid var(--kore-border)",
              }}
            >
              <Search size={15} style={{ color: "var(--kore-text-muted)" }} />
              <input
                value={appQuery}
                onChange={(e) => setAppQuery(e.target.value)}
                placeholder="Search apps..."
                className="w-full bg-transparent text-[13px] outline-none"
              />
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
              {filteredApps.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => {
                    openApp(app.id);
                    setTab("desktop");
                  }}
                  className="kore-hover-surface flex min-h-[88px] flex-col items-center justify-center gap-2 rounded-2xl p-3 cursor-pointer"
                  style={{
                    background: "var(--kore-window-bg)",
                    border: "1px solid var(--kore-border)",
                  }}
                >
                  <SquircleAppIcon
                    name={app.icon}
                    accentColor={app.accentColor}
                    size="lg"
                  />
                  <span className="text-[11px] font-medium text-center leading-tight">
                    {app.shortTitle}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === "capture" && (
          <div className="kore-glass-window flex h-full flex-col overflow-hidden p-4 gap-4">
            <form onSubmit={handleCaptureSubmit} className="space-y-2.5 shrink-0">
              <div className="flex items-center justify-between">
                <h2 className="text-[14px] font-semibold">Quick Capture</h2>
                <span
                  className="kore-tabular text-[11px]"
                  style={{ color: "var(--kore-text-muted)" }}
                >
                  {unreadInboxCount} in {activeWorkspace} inbox
                </span>
              </div>
              <textarea
                value={captureText}
                onChange={(e) => setCaptureText(e.target.value)}
                rows={3}
                placeholder="Capture a thought, expense, link, or reminder into capture_inbox..."
                className="w-full rounded-xl p-3 text-[13px] outline-none resize-none"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                  color: "var(--kore-text-primary)",
                }}
              />
              <button
                type="submit"
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl text-[13px] font-semibold text-white cursor-pointer"
                style={{ background: "var(--kore-accent)" }}
              >
                <Plus size={16} />
                <span>Save to Capture Inbox</span>
              </button>
            </form>

            {/* Filter Tabs */}
            <div
              className="flex items-center gap-1 rounded-lg p-1 shrink-0"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
              }}
            >
              {(
                [
                  { id: "inbox", label: "Inbox" },
                  { id: "triaged", label: "Triaged" },
                  { id: "all", label: "All" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setInboxFilter(f.id)}
                  className="flex-1 rounded-md py-1.5 text-[12px] font-medium cursor-pointer"
                  style={{
                    background:
                      inboxFilter === f.id ? "var(--kore-accent)" : "transparent",
                    color:
                      inboxFilter === f.id ? "#FFFFFF" : "var(--kore-text-secondary)",
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Capture List */}
            <div className="kore-scroll flex-1 space-y-2 overflow-y-auto min-h-0">
              {visibleInbox.length === 0 ? (
                <div
                  className="rounded-xl p-6 text-center text-[12px]"
                  style={{
                    background: "var(--kore-surface-1)",
                    color: "var(--kore-text-muted)",
                  }}
                >
                  No items in this view.
                </div>
              ) : (
                visibleInbox.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl p-3 space-y-2"
                    style={{
                      background: "var(--kore-surface-1)",
                      border: "1px solid var(--kore-border)",
                    }}
                  >
                    <p className="text-[13px] leading-snug">{item.text}</p>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="kore-tabular text-[11px]"
                        style={{ color: "var(--kore-text-muted)" }}
                      >
                        {item.source.replace("_", " ")} ·{" "}
                        {new Date(item.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                      <div className="flex items-center gap-1">
                        {item.status === "inbox" && (
                          <button
                            type="button"
                            onClick={() => handlePromoteCapture(item.id, item.text)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[11px] font-medium cursor-pointer"
                            style={{
                              background: "var(--kore-accent-soft)",
                              color: "var(--kore-accent)",
                            }}
                          >
                            <Send size={11} />
                            <span>Propose</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setCaptureStatus(
                              item.id,
                              item.status === "triaged" ? "inbox" : "triaged",
                            )
                          }
                          aria-label="Mark triaged"
                          className="flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer"
                          style={{ color: "var(--kore-success)" }}
                        >
                          <Check size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setCaptureStatus(item.id, "archived")}
                          aria-label="Archive"
                          className="flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer"
                          style={{ color: "var(--kore-text-muted)" }}
                        >
                          <Archive size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === "approvals" && (
          <section className="kore-glass-window kore-scroll h-full overflow-auto">
            {renderApp("system-approvals")}
          </section>
        )}
      </main>

      {/* Ergonomic 4-Tab Bottom Bar (Desktop, Apps, Capture, Approvals) */}
      <nav
        aria-label="Mobile Navigation"
        className="kore-glass-menubar grid h-14 shrink-0 grid-cols-4 items-center border-t border-b-0 px-1"
        style={{ borderColor: "var(--kore-border)" }}
      >
        {(
          [
            { id: "desktop", label: "Desktop", icon: Monitor, badge: 0 },
            { id: "apps", label: "Apps", icon: LayoutGrid, badge: 0 },
            { id: "capture", label: "Capture", icon: Inbox, badge: unreadInboxCount },
            { id: "approvals", label: "Approvals", icon: ShieldCheck, badge: pendingCount },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              aria-current={active ? "page" : undefined}
              className="relative flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer"
              style={{
                color: active ? "var(--kore-accent)" : "var(--kore-text-secondary)",
              }}
            >
              <div className="relative">
                <Icon size={19} />
                {item.badge > 0 && (
                  <span
                    className="kore-tabular absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold text-white"
                    style={{
                      background:
                        item.id === "approvals"
                          ? "var(--kore-warning)"
                          : "var(--kore-accent)",
                    }}
                  >
                    {item.badge}
                  </span>
                )}
              </div>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
