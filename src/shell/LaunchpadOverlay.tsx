import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Pin, Search, X } from "lucide-react";
import { APP_REGISTRY } from "../kernel/AppRegistry";
import type { AppCategory } from "../kernel/types";
import { useWindowManagerStore } from "../kernel/useWindowManagerStore";
import { useEffectiveReducedMotion } from "../kernel/useThemeStore";
import { SquircleAppIcon } from "./AppIcon";

interface LaunchpadOverlayProps {
  open: boolean;
  onClose: () => void;
}

type CategoryFilter = "all" | AppCategory;

const CATEGORY_TABS: readonly { id: CategoryFilter; label: string }[] = [
  { id: "all", label: "All Apps" },
  { id: "system", label: "System" },
  { id: "wealth", label: "Wealth" },
  { id: "mind", label: "Mind" },
  { id: "craft", label: "Craft" },
  { id: "life", label: "Life" },
] as const;

export function LaunchpadOverlay({ open, onClose }: LaunchpadOverlayProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const inputRef = useRef<HTMLInputElement>(null);

  const openApp = useWindowManagerStore((s) => s.openApp);
  const windows = useWindowManagerStore((s) => s.windows);
  const pinnedDockApps = useWindowManagerStore((s) => s.pinnedDockApps);
  const enabledApps = useWindowManagerStore((s) => s.enabledApps);
  const togglePinDockApp = useWindowManagerStore((s) => s.togglePinDockApp);
  const activeWorkspace = useWindowManagerStore((s) => s.activeWorkspace);
  const reducedMotion = useEffectiveReducedMotion();

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setCategory("all");
    const timer = window.setTimeout(() => inputRef.current?.focus(), 30);
    return () => window.clearTimeout(timer);
  }, [open]);

  const filteredApps = useMemo(() => {
    const q = query.trim().toLowerCase();
    return APP_REGISTRY.filter((app) => {
      if (!(enabledApps[app.id] ?? true)) return false;
      if (category !== "all" && app.category !== category) return false;
      if (!q) return true;
      return (
        app.title.toLowerCase().includes(q) ||
        app.shortTitle.toLowerCase().includes(q) ||
        app.description.toLowerCase().includes(q) ||
        app.category.toLowerCase().includes(q)
      );
    });
  }, [query, category, enabledApps]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="launchpad-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="App Launcher"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0.12 : 0.2 }}
          onClick={onClose}
          className="kore-glass-launchpad fixed inset-0 z-[65] flex flex-col items-center px-6 pt-16 pb-24"
        >
          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 8 }}
            transition={
              reducedMotion
                ? { duration: 0.12 }
                : { type: "spring", bounce: 0, duration: 0.24 }
            }
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-[880px] flex-col items-center gap-6"
          >
            {/* Header & Search */}
            <div className="flex w-full max-w-[460px] items-center gap-2">
              <div
                className="kore-glass-popover flex flex-1 items-center gap-2.5 rounded-xl px-3.5 py-2.5"
                style={{ borderColor: "var(--kore-border-strong)" }}
              >
                <Search size={15} style={{ color: "var(--kore-text-muted)" }} />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") onClose();
                    if (e.key === "Enter" && filteredApps.length > 0) {
                      openApp(filteredApps[0].id);
                      onClose();
                    }
                  }}
                  placeholder={`Search ${activeWorkspace === "shared" ? "Shared" : "Personal"} apps...`}
                  className="w-full bg-transparent text-[13px] outline-none"
                  style={{ color: "var(--kore-text-primary)" }}
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Clear search"
                    className="rounded p-0.5 cursor-pointer"
                    style={{ color: "var(--kore-text-muted)" }}
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close App Launcher"
                className="kore-glass-popover flex h-10 w-10 items-center justify-center rounded-xl cursor-pointer"
                style={{ color: "var(--kore-text-secondary)" }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Category Segmented Filter */}
            <div
              className="flex flex-wrap items-center justify-center gap-1 rounded-xl p-1"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
              }}
            >
              {CATEGORY_TABS.map((tab) => {
                const active = category === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCategory(tab.id)}
                    className="rounded-lg px-3 py-1.5 text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors"
                    style={{
                      background: active ? "var(--kore-accent)" : "transparent",
                      color: active ? "#FFFFFF" : "var(--kore-text-secondary)",
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* App Grid */}
            <div className="kore-scroll grid w-full max-h-[60vh] grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-4 overflow-y-auto p-2">
              {filteredApps.map((app) => {
                const isOpen = windows.some((w) => w.appId === app.id);
                const isPinned = pinnedDockApps.includes(app.id);
                return (
                  <div
                    key={app.id}
                    className="group relative flex flex-col items-center gap-2 rounded-2xl p-3.5 transition-colors"
                    style={{
                      background: "var(--kore-surface-1)",
                      border: "1px solid var(--kore-border)",
                    }}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        togglePinDockApp(app.id);
                      }}
                      title={isPinned ? "Unpin from Dock" : "Pin to Dock"}
                      aria-label={isPinned ? `Unpin ${app.title}` : `Pin ${app.title}`}
                      className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-md opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
                      style={{
                        background: isPinned
                          ? "var(--kore-accent-soft)"
                          : "var(--kore-surface-2)",
                        color: isPinned ? "var(--kore-accent)" : "var(--kore-text-muted)",
                      }}
                    >
                      <Pin size={11} />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        openApp(app.id);
                        onClose();
                      }}
                      className="flex w-full flex-col items-center gap-2.5 cursor-pointer focus:outline-none"
                    >
                      <div className="transition-transform duration-150 group-hover:scale-105">
                        <SquircleAppIcon
                          name={app.icon}
                          accentColor={app.accentColor}
                          size="lg"
                        />
                      </div>
                      <div className="text-center">
                        <div
                          className="text-[12px] font-medium leading-tight"
                          style={{ color: "var(--kore-text-primary)" }}
                        >
                          {app.shortTitle}
                        </div>
                        <div
                          className="mt-0.5 text-[10px]"
                          style={{ color: "var(--kore-text-muted)" }}
                        >
                          {app.kind === "satellite"
                            ? "Satellite"
                            : app.kind === "native"
                              ? "Native"
                              : "System"}
                        </div>
                      </div>
                    </button>

                    <span
                      className="h-1 w-1 rounded-full"
                      style={{
                        opacity: isOpen ? 1 : 0,
                        background: "var(--kore-accent)",
                      }}
                    />
                  </div>
                );
              })}
            </div>

            {filteredApps.length === 0 && (
              <div className="py-10 text-[13px]" style={{ color: "var(--kore-text-secondary)" }}>
                No matching apps found.
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
