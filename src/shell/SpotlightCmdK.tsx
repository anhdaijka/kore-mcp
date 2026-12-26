import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Command, PlusCircle, Search, Sparkles } from "lucide-react";
import { APP_REGISTRY } from "../kernel/AppRegistry";
import { useWindowManagerStore } from "../kernel/useWindowManagerStore";
import { useApprovalsStore } from "../kernel/useApprovalsStore";
import { kernelBus } from "../kernel/kernelBus";
import { SquircleAppIcon } from "./AppIcon";

interface SpotlightCmdKProps {
  open: boolean;
  onClose: () => void;
  onOpenChatWithPrompt: (prompt: string) => void;
}

const SLASH_SKILLS = [
  { slug: "/weekly-review", title: "Weekly Review", hint: "Cross-app summary across wealth, habits & dev" },
  { slug: "/monthly-close", title: "Monthly Close", hint: "Reconcile envelopes & net worth snapshot" },
  { slug: "/pr-audit", title: "PR Audit", hint: "Summarize open GitHub PRs needing review" },
  { slug: "/briefing", title: "Morning Briefing", hint: "Due flashcards, habits & urgent approvals" },
];

export function SpotlightCmdK({
  open,
  onClose,
  onOpenChatWithPrompt,
}: SpotlightCmdKProps) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const openApp = useWindowManagerStore((s) => s.openApp);
  const proposeAction = useApprovalsStore((s) => s.proposeAction);

  useEffect(() => {
    if (open) {
      setQuery("");
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const filteredApps = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return APP_REGISTRY;
    return APP_REGISTRY.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q),
    );
  }, [query]);

  const filteredSkills = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SLASH_SKILLS;
    return SLASH_SKILLS.filter(
      (s) => s.slug.includes(q) || s.title.toLowerCase().includes(q),
    );
  }, [query]);

  const handleQuickCapture = () => {
    const text = query.trim();
    if (!text) return;
    proposeAction({
      toolName: "core__propose_capture",
      targetAppId: "system-finder",
      sourceChannel: "spotlight",
      humanSummary: `Quick capture: "${text}"`,
      payload: { rawText: text, createdAt: new Date().toISOString() },
      diffPreview: { before: null, after: { inbox: text } },
    });
    kernelBus.emit("kore:capture-submitted", { text, source: "spotlight" });
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="spotlight-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-[70] flex items-start justify-center bg-black/45 pt-[14vh] px-4 backdrop-blur-[2px]"
          onClick={onClose}
        >
          <motion.div
            key="spotlight-panel"
            initial={{ opacity: 0, scale: 0.96, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ type: "spring", bounce: 0, duration: 0.22 }}
            onClick={(e) => e.stopPropagation()}
            className="kore-glass-popover w-full max-w-[600px] overflow-hidden rounded-[16px]"
          >
            <div
              className="flex items-center gap-2.5 px-4 py-3"
              style={{ borderBottom: "1px solid var(--kore-border)" }}
            >
              <Search size={18} style={{ color: "var(--kore-text-muted)" }} />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") onClose();
                  if (e.key === "Enter" && filteredApps.length > 0 && !query.startsWith("/")) {
                    openApp(filteredApps[0].id);
                    onClose();
                  }
                }}
                placeholder="Search apps, type / for skills, or capture a note..."
                className="w-full bg-transparent text-[15px] outline-none"
                style={{ color: "var(--kore-text-primary)" }}
              />
              <kbd
                className="rounded px-1.5 py-0.5 text-[10px] font-medium"
                style={{
                  background: "var(--kore-surface-2)",
                  color: "var(--kore-text-muted)",
                }}
              >
                ESC
              </kbd>
            </div>

            <div className="kore-scroll max-h-[380px] overflow-y-auto p-2 space-y-3">
              {query.trim().length > 0 && (
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={handleQuickCapture}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] hover:bg-white/10 active:scale-[0.99] transition-transform cursor-pointer"
                  >
                    <PlusCircle size={16} style={{ color: "var(--kore-warning)" }} />
                    <span>
                      Quick Capture to Approval Center: <strong>{query.trim()}</strong>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenChatWithPrompt(query.trim());
                      onClose();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] hover:bg-white/10 active:scale-[0.99] transition-transform cursor-pointer"
                  >
                    <Sparkles size={16} style={{ color: "var(--kore-accent)" }} />
                    <span>
                      Ask Pixel Pet: <strong>{query.trim()}</strong>
                    </span>
                  </button>
                </div>
              )}

              {filteredApps.length > 0 && (
                <div>
                  <div
                    className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider"
                    style={{ color: "var(--kore-text-muted)" }}
                  >
                    Applications
                  </div>
                  <div className="grid grid-cols-1 gap-0.5">
                    {filteredApps.slice(0, 8).map((app) => (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => {
                          openApp(app.id);
                          onClose();
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left hover:bg-white/10 active:scale-[0.99] transition-transform cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <SquircleAppIcon name={app.icon} accentColor={app.accentColor} size="sm" />
                          <div className="min-w-0">
                            <div className="truncate text-[13px] font-medium">{app.title}</div>
                            <div
                              className="truncate text-[11px]"
                              style={{ color: "var(--kore-text-muted)" }}
                            >
                              {app.description}
                            </div>
                          </div>
                        </div>
                        <span
                          className="rounded px-1.5 py-0.5 text-[10px] capitalize"
                          style={{
                            background: "var(--kore-surface-2)",
                            color: "var(--kore-text-secondary)",
                          }}
                        >
                          {app.kind}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {filteredSkills.length > 0 && (
                <div>
                  <div
                    className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider"
                    style={{ color: "var(--kore-text-muted)" }}
                  >
                    Skills & Workflows
                  </div>
                  {filteredSkills.map((skill) => (
                    <button
                      key={skill.slug}
                      type="button"
                      onClick={() => {
                        onOpenChatWithPrompt(`${skill.slug} `);
                        onClose();
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left hover:bg-white/10 active:scale-[0.99] transition-transform cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <Command size={14} style={{ color: "var(--kore-accent)" }} />
                        <div>
                          <div className="text-[13px] font-medium">
                            {skill.slug}{" "}
                            <span style={{ color: "var(--kore-text-muted)" }}>— {skill.title}</span>
                          </div>
                          <div className="text-[11px]" style={{ color: "var(--kore-text-muted)" }}>
                            {skill.hint}
                          </div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
