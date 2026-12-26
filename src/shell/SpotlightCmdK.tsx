import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Command, Inbox, Search, Sparkles, User, Users } from "lucide-react";
import { APP_REGISTRY } from "../kernel/AppRegistry";
import { useWindowManagerStore } from "../kernel/useWindowManagerStore";
import { useCaptureInboxStore } from "../kernel/useCaptureInboxStore";
import { useEffectiveReducedMotion } from "../kernel/useThemeStore";
import { WORKSPACE_PROFILES, type WorkspaceId } from "../kernel/types";
import { SquircleAppIcon } from "./AppIcon";

interface SpotlightCmdKProps {
  open: boolean;
  onClose: () => void;
  onOpenChatWithPrompt: (prompt: string) => void;
}

interface SlashSkill {
  slug: string;
  title: string;
  hint: string;
}

const SLASH_SKILLS: readonly SlashSkill[] = [
  {
    slug: "/weekly-review",
    title: "Weekly Review",
    hint: "Cross-app summary across wealth, habits & dev",
  },
  {
    slug: "/monthly-close",
    title: "Monthly Close",
    hint: "Reconcile envelopes & net worth snapshot",
  },
  {
    slug: "/pr-audit",
    title: "PR Audit",
    hint: "Summarize open GitHub PRs needing review",
  },
  {
    slug: "/briefing",
    title: "Morning Briefing",
    hint: "Due flashcards, habits & urgent approvals",
  },
] as const;

type SpotlightEntry =
  | { kind: "capture"; key: string; text: string }
  | { kind: "pet"; key: string; text: string }
  | { kind: "workspace"; key: string; workspaceId: WorkspaceId; label: string; description: string }
  | { kind: "app"; key: string; appId: string }
  | { kind: "skill"; key: string; skill: SlashSkill };

export function SpotlightCmdK({
  open,
  onClose,
  onOpenChatWithPrompt,
}: SpotlightCmdKProps) {
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const openApp = useWindowManagerStore((s) => s.openApp);
  const activeWorkspace = useWindowManagerStore((s) => s.activeWorkspace);
  const switchWorkspace = useWindowManagerStore((s) => s.switchWorkspace);
  const enabledApps = useWindowManagerStore((s) => s.enabledApps);
  const submitCapture = useCaptureInboxStore((s) => s.submitCapture);
  const reducedMotion = useEffectiveReducedMotion();

  useEffect(() => {
    if (open) {
      setQuery("");
      setSelectedIndex(0);
      const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
      return () => window.clearTimeout(timer);
    }
  }, [open]);

  const trimmed = query.trim();
  const isSlashQuery = trimmed.startsWith("/");

  const filteredApps = useMemo(() => {
    const q = trimmed.toLowerCase();
    const available = APP_REGISTRY.filter((a) => enabledApps[a.id] ?? true);
    if (!q) return available.slice(0, 8);
    if (isSlashQuery) return [];
    return available
      .filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.shortTitle.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q) ||
          a.description.toLowerCase().includes(q),
      )
      .slice(0, 8);
  }, [trimmed, isSlashQuery, enabledApps]);

  const filteredSkills = useMemo(() => {
    const q = trimmed.toLowerCase();
    if (!q) return [...SLASH_SKILLS];
    return SLASH_SKILLS.filter(
      (s) =>
        s.slug.toLowerCase().includes(q) ||
        s.title.toLowerCase().includes(q) ||
        s.hint.toLowerCase().includes(q),
    );
  }, [trimmed]);

  const filteredWorkspaces = useMemo(() => {
    const q = trimmed.toLowerCase();
    const other = WORKSPACE_PROFILES.filter((p) => p.id !== activeWorkspace);
    if (!q) return other;
    const isWsCommand =
      q.startsWith("/workspace") ||
      q.includes("workspace") ||
      q.includes("switch") ||
      q.includes("personal") ||
      q.includes("shared");
    if (!isWsCommand) return [];
    return WORKSPACE_PROFILES.filter(
      (p) =>
        q.startsWith("/workspace") ||
        q.includes("workspace") ||
        q.includes("switch") ||
        p.id.includes(q) ||
        p.label.toLowerCase().includes(q),
    );
  }, [trimmed, activeWorkspace]);

  const flatEntries = useMemo<SpotlightEntry[]>(() => {
    const list: SpotlightEntry[] = [];
    if (trimmed.length > 0 && !isSlashQuery) {
      list.push({ kind: "capture", key: "quick-capture", text: trimmed });
      list.push({ kind: "pet", key: "ask-pet", text: trimmed });
    }
    if (isSlashQuery) {
      for (const ws of filteredWorkspaces) {
        list.push({
          kind: "workspace",
          key: `ws-${ws.id}`,
          workspaceId: ws.id,
          label: `Switch to ${ws.label} Workspace`,
          description: ws.description,
        });
      }
      for (const skill of filteredSkills) {
        list.push({ kind: "skill", key: `skill-${skill.slug}`, skill });
      }
      return list;
    }
    for (const ws of filteredWorkspaces) {
      list.push({
        kind: "workspace",
        key: `ws-${ws.id}`,
        workspaceId: ws.id,
        label: `Switch to ${ws.label} Workspace`,
        description: ws.description,
      });
    }
    for (const app of filteredApps) {
      list.push({ kind: "app", key: `app-${app.id}`, appId: app.id });
    }
    for (const skill of filteredSkills) {
      list.push({ kind: "skill", key: `skill-${skill.slug}`, skill });
    }
    return list;
  }, [trimmed, isSlashQuery, filteredWorkspaces, filteredApps, filteredSkills]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [trimmed]);

  const executeEntry = (entry: SpotlightEntry | undefined) => {
    if (!entry) return;
    switch (entry.kind) {
      case "capture":
        submitCapture({
          text: entry.text,
          source: "spotlight",
          workspaceId: activeWorkspace,
        });
        onClose();
        break;
      case "pet":
        onOpenChatWithPrompt(entry.text);
        onClose();
        break;
      case "workspace":
        switchWorkspace(entry.workspaceId);
        onClose();
        break;
      case "app":
        openApp(entry.appId);
        onClose();
        break;
      case "skill":
        onOpenChatWithPrompt(`${entry.skill.slug} `);
        onClose();
        break;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (flatEntries.length > 0) {
        setSelectedIndex((i) => (i + 1) % flatEntries.length);
      }
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (flatEntries.length > 0) {
        setSelectedIndex((i) => (i - 1 + flatEntries.length) % flatEntries.length);
      }
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      executeEntry(flatEntries[selectedIndex] ?? flatEntries[0]);
    }
  };

  const getIndexByKey = (key: string): number =>
    flatEntries.findIndex((item) => item.key === key);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="spotlight-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0.1 : 0.16 }}
          className="fixed inset-0 z-[70] flex items-start justify-center bg-black/45 pt-[12vh] px-4 backdrop-blur-[2px]"
          onClick={onClose}
        >
          <motion.div
            key="spotlight-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Spotlight Command Palette"
            initial={
              reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -10 }
            }
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={
              reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -8 }
            }
            transition={
              reducedMotion
                ? { duration: 0.1 }
                : { type: "spring", bounce: 0, duration: 0.22 }
            }
            onClick={(e) => e.stopPropagation()}
            className="kore-glass-popover w-full max-w-[600px] overflow-hidden rounded-[16px]"
          >
            {/* Input Bar + Inline Personal / Shared Workspace Switcher */}
            <div
              className="flex items-center gap-2 px-4 py-3"
              style={{ borderBottom: "1px solid var(--kore-border)" }}
            >
              <Search size={18} className="shrink-0" style={{ color: "var(--kore-text-muted)" }} />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Search apps, /workspace, /skills, or Quick Capture..."
                className="w-full min-w-0 bg-transparent text-[14px] outline-none"
                style={{ color: "var(--kore-text-primary)" }}
              />
              <div
                role="group"
                aria-label="Switch active workspace"
                className="inline-flex shrink-0 items-center rounded-lg p-0.5 text-[10px] font-medium"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                }}
              >
                {(["personal", "shared"] as const).map((ws) => {
                  const active = activeWorkspace === ws;
                  return (
                    <button
                      key={ws}
                      type="button"
                      onClick={() => switchWorkspace(ws)}
                      className="flex items-center gap-1 rounded-md px-2 py-1 capitalize cursor-pointer transition-colors"
                      style={{
                        background: active ? "var(--kore-accent)" : "transparent",
                        color: active ? "#FFFFFF" : "var(--kore-text-secondary)",
                      }}
                    >
                      {ws === "shared" ? <Users size={10} /> : <User size={10} />}
                      <span>{ws}</span>
                    </button>
                  );
                })}
              </div>
              <kbd
                className="rounded px-1.5 py-0.5 text-[10px] font-medium shrink-0"
                style={{
                  background: "var(--kore-surface-2)",
                  color: "var(--kore-text-muted)",
                }}
              >
                ESC
              </kbd>
            </div>

            {/* Results */}
            <div className="kore-scroll max-h-[390px] overflow-y-auto p-2 space-y-3">
              {trimmed.length > 0 && !isSlashQuery && (
                <div className="space-y-1">
                  <div
                    className="px-3 pb-0.5 text-[10px] font-semibold"
                    style={{ color: "var(--kore-text-muted)" }}
                  >
                    Quick Actions
                  </div>
                  {(["quick-capture", "ask-pet"] as const).map((actionKey) => {
                    const idx = getIndexByKey(actionKey);
                    const isSelected = idx === selectedIndex;
                    const isCapture = actionKey === "quick-capture";
                    return (
                      <button
                        key={actionKey}
                        type="button"
                        onMouseEnter={() => setSelectedIndex(idx)}
                        onClick={() => executeEntry(flatEntries[idx])}
                        className="flex w-full items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] cursor-pointer transition-colors"
                        style={{
                          background: isSelected ? "var(--kore-accent-soft)" : "transparent",
                          color: "var(--kore-text-primary)",
                        }}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {isCapture ? (
                            <Inbox
                              size={15}
                              className="shrink-0"
                              style={{ color: "var(--kore-warning)" }}
                            />
                          ) : (
                            <Sparkles
                              size={15}
                              className="shrink-0"
                              style={{ color: "var(--kore-accent)" }}
                            />
                          )}
                          <span className="truncate">
                            {isCapture ? "Capture to Inbox: " : "Ask Pixel Pet: "}
                            <strong>{trimmed}</strong>
                          </span>
                        </div>
                        <span
                          className="text-[10px] shrink-0"
                          style={{ color: "var(--kore-text-muted)" }}
                        >
                          {isCapture ? "capture_inbox" : "⌘J"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {filteredWorkspaces.length > 0 && (
                <div>
                  <div
                    className="px-3 pb-1 text-[10px] font-semibold"
                    style={{ color: "var(--kore-text-muted)" }}
                  >
                    Workspaces (/workspace)
                  </div>
                  {filteredWorkspaces.map((ws) => {
                    const idx = getIndexByKey(`ws-${ws.id}`);
                    const isSelected = idx === selectedIndex;
                    const isCurrent = ws.id === activeWorkspace;
                    return (
                      <button
                        key={ws.id}
                        type="button"
                        onMouseEnter={() => setSelectedIndex(idx)}
                        onClick={() => executeEntry(flatEntries[idx])}
                        className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left cursor-pointer transition-colors"
                        style={{
                          background: isSelected ? "var(--kore-accent-soft)" : "transparent",
                        }}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {ws.id === "shared" ? (
                            <Users size={15} className="shrink-0" style={{ color: "var(--kore-accent)" }} />
                          ) : (
                            <User size={15} className="shrink-0" style={{ color: "var(--kore-accent)" }} />
                          )}
                          <div className="min-w-0">
                            <div className="truncate text-[13px] font-medium">
                              Switch to {ws.label} Workspace
                            </div>
                            <div
                              className="truncate text-[11px]"
                              style={{ color: "var(--kore-text-muted)" }}
                            >
                              {ws.description}
                            </div>
                          </div>
                        </div>
                        <span
                          className="text-[10px] shrink-0"
                          style={{
                            color: isCurrent ? "var(--kore-success)" : "var(--kore-text-muted)",
                          }}
                        >
                          {isCurrent ? "Active" : "Switch ↵"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {filteredApps.length > 0 && (
                <div>
                  <div
                    className="px-3 pb-1 text-[10px] font-semibold"
                    style={{ color: "var(--kore-text-muted)" }}
                  >
                    Applications
                  </div>
                  <div className="grid grid-cols-1 gap-0.5">
                    {filteredApps.map((app) => {
                      const idx = getIndexByKey(`app-${app.id}`);
                      const isSelected = idx === selectedIndex;
                      return (
                        <button
                          key={app.id}
                          type="button"
                          onMouseEnter={() => setSelectedIndex(idx)}
                          onClick={() => executeEntry(flatEntries[idx])}
                          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left cursor-pointer transition-colors"
                          style={{
                            background: isSelected ? "var(--kore-accent-soft)" : "transparent",
                          }}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <SquircleAppIcon
                              name={app.icon}
                              accentColor={app.accentColor}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <div className="truncate text-[13px] font-medium">
                                {app.title}
                              </div>
                              <div
                                className="truncate text-[11px]"
                                style={{ color: "var(--kore-text-muted)" }}
                              >
                                {app.description}
                              </div>
                            </div>
                          </div>
                          <span
                            className="text-[10px] capitalize shrink-0 ml-2"
                            style={{ color: "var(--kore-text-muted)" }}
                          >
                            {app.kind}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {filteredSkills.length > 0 && (
                <div>
                  <div
                    className="px-3 pb-1 text-[10px] font-semibold"
                    style={{ color: "var(--kore-text-muted)" }}
                  >
                    Skills & Workflows
                  </div>
                  {filteredSkills.map((skill) => {
                    const idx = getIndexByKey(`skill-${skill.slug}`);
                    const isSelected = idx === selectedIndex;
                    return (
                      <button
                        key={skill.slug}
                        type="button"
                        onMouseEnter={() => setSelectedIndex(idx)}
                        onClick={() => executeEntry(flatEntries[idx])}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left cursor-pointer transition-colors"
                        style={{
                          background: isSelected ? "var(--kore-accent-soft)" : "transparent",
                        }}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Command
                            size={14}
                            className="shrink-0"
                            style={{ color: "var(--kore-accent)" }}
                          />
                          <div className="min-w-0">
                            <div className="truncate text-[13px] font-medium">
                              <span className="kore-mono">{skill.slug}</span>{" "}
                              <span style={{ color: "var(--kore-text-muted)" }}>
                                · {skill.title}
                              </span>
                            </div>
                            <div
                              className="truncate text-[11px]"
                              style={{ color: "var(--kore-text-muted)" }}
                            >
                              {skill.hint}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {flatEntries.length === 0 && (
                <div
                  className="py-8 text-center text-[12px]"
                  style={{ color: "var(--kore-text-muted)" }}
                >
                  No matching commands or apps.
                </div>
              )}
            </div>

            {/* Subtle Keyboard Footer */}
            <div
              className="flex items-center justify-between px-4 py-2 text-[10px]"
              style={{
                borderTop: "1px solid var(--kore-border)",
                color: "var(--kore-text-muted)",
              }}
            >
              <span>↑↓ Navigate · ↵ Select · / Skills</span>
              <span className="capitalize">Workspace: {activeWorkspace}</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
