import { useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { LayoutGrid, Maximize2 } from "lucide-react";
import { APP_REGISTRY, getAppManifest } from "../kernel/AppRegistry";
import { useWindowManagerStore } from "../kernel/useWindowManagerStore";
import { useApprovalsStore } from "../kernel/useApprovalsStore";
import {
  useEffectiveReducedMotion,
  useThemeStore,
  type DockSizePreset,
} from "../kernel/useThemeStore";
import { PixelPet } from "../companion/pet/PixelPet";
import { AppIcon, SquircleAppIcon } from "./AppIcon";

interface FloatingDockProps {
  onOpenLaunchpad: () => void;
}

interface DockItemProps {
  id: string;
  mouseX: MotionValue<number>;
  isOpen: boolean;
  isFocused: boolean;
  badge: number;
  iconSize: DockSizePreset;
  magnifyEnabled: boolean;
  onOpen: (id: string) => void;
}

function DockItem({
  id,
  mouseX,
  isOpen,
  isFocused,
  badge,
  iconSize,
  magnifyEnabled,
  onOpen,
}: DockItemProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const [hovered, setHovered] = useState(false);
  const manifest = getAppManifest(id);

  const distance = useTransform(mouseX, (val) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect || val === Infinity) return 220;
    return val - (rect.x + rect.width / 2);
  });

  const scaleRaw = useTransform(distance, [-125, 0, 125], [1, magnifyEnabled ? 1.26 : 1, 1]);
  const yRaw = useTransform(distance, [-125, 0, 125], [0, magnifyEnabled ? -8 : 0, 0]);
  const springConfig = { mass: 0.12, stiffness: 280, damping: 20 };
  const scale = useSpring(scaleRaw, springConfig);
  const y = useSpring(yRaw, springConfig);

  if (!manifest) return null;

  return (
    <motion.button
      ref={ref}
      type="button"
      onClick={() => onOpen(id)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      whileTap={magnifyEnabled ? { scale: 0.92 } : undefined}
      style={
        magnifyEnabled
          ? { scale, y, transformOrigin: "bottom center" }
          : undefined
      }
      className="relative flex flex-col items-center cursor-pointer focus-visible:outline-none"
      aria-label={manifest.title}
    >
      <AnimatePresence>
        {hovered && (
          <motion.span
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 3 }}
            transition={{ duration: 0.14 }}
            className="kore-glass-popover absolute -top-9 whitespace-nowrap rounded-lg px-2 py-0.5 text-[10px] font-medium pointer-events-none"
            style={{ color: "var(--kore-text-primary)" }}
          >
            {manifest.shortTitle}
          </motion.span>
        )}
      </AnimatePresence>

      <div className="relative">
        <SquircleAppIcon name={manifest.icon} accentColor={manifest.accentColor} size={iconSize} />
        {badge > 0 && (
          <span
            className="kore-tabular absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold text-white shadow"
            style={{ background: "var(--kore-warning)" }}
          >
            {badge}
          </span>
        )}
      </div>

      <span
        className="mt-1 h-1 w-1 rounded-full transition-opacity"
        style={{
          opacity: isOpen ? 1 : 0,
          background: isFocused ? "var(--kore-accent)" : "var(--kore-text-secondary)",
        }}
      />
    </motion.button>
  );
}

export function FloatingDock({ onOpenLaunchpad }: FloatingDockProps) {
  const mouseX = useMotionValue(Infinity);
  const [launcherHovered, setLauncherHovered] = useState(false);

  const pinnedDockApps = useWindowManagerStore((s) => s.pinnedDockApps);
  const enabledApps = useWindowManagerStore((s) => s.enabledApps);
  const windows = useWindowManagerStore((s) => s.windows);
  const openApp = useWindowManagerStore((s) => s.openApp);
  const restoreWindow = useWindowManagerStore((s) => s.restoreWindow);
  const reducedMotion = useEffectiveReducedMotion();
  const dockSize = useThemeStore((s) => s.dockSize);
  const dockMagnification = useThemeStore((s) => s.dockMagnification);
  const magnifyEnabled = dockMagnification && !reducedMotion;

  const pendingCount = useApprovalsStore(
    (s) => s.actions.filter((a) => a.status === "awaiting_approval").length,
  );

  const openAppIds = Array.from(new Set(windows.map((w) => w.appId)));
  const dockIds = Array.from(new Set([...pinnedDockApps, ...openAppIds])).filter((id) => {
    const manifest = getAppManifest(id);
    if (!manifest) return false;
    return enabledApps[id] ?? true;
  });

  const visibleIds =
    dockIds.length > 0 ? dockIds : APP_REGISTRY.slice(0, 6).map((a) => a.id);

  const minimizedWindows = windows.filter((w) => w.state === "minimized");

  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-24px)]">
      <nav
        aria-label="Application Dock"
        onMouseMove={(e) => {
          if (magnifyEnabled) mouseX.set(e.clientX);
        }}
        onMouseLeave={() => mouseX.set(Infinity)}
        className={`kore-glass-dock flex items-end ${
          dockSize === "sm" ? "gap-1.5 px-2.5 py-1.5" : dockSize === "lg" ? "gap-2.5 px-3.5 py-2.5" : "gap-2 px-3 py-2"
        }`}
      >
        {/* App Launcher (Launchpad) Button */}
        <button
          type="button"
          onClick={onOpenLaunchpad}
          onMouseEnter={() => setLauncherHovered(true)}
          onMouseLeave={() => setLauncherHovered(false)}
          aria-label="Open App Launcher"
          className="relative flex flex-col items-center cursor-pointer"
        >
          <AnimatePresence>
            {launcherHovered && (
              <motion.span
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 3 }}
                transition={{ duration: 0.14 }}
                className="kore-glass-popover absolute -top-9 whitespace-nowrap rounded-lg px-2 py-0.5 text-[10px] font-medium pointer-events-none"
                style={{ color: "var(--kore-text-primary)" }}
              >
                Launchpad
              </motion.span>
            )}
          </AnimatePresence>
          <div
            className="flex h-9 w-9 items-center justify-center rounded-[10px] transition-transform hover:scale-105"
            style={{
              background: "var(--kore-surface-2)",
              border: "1px solid var(--kore-border-strong)",
              color: "var(--kore-text-primary)",
            }}
          >
            <LayoutGrid size={17} />
          </div>
          <span className="mt-1 h-1 w-1 rounded-full opacity-0" />
        </button>

        {/* Divider */}
        <div
          aria-hidden="true"
          className="mx-0.5 mb-2 h-7 w-px shrink-0"
          style={{ background: "var(--kore-border-strong)" }}
        />

        {/* Pinned & Running Apps */}
        <div className="flex items-end gap-2">
          {visibleIds.map((id) => {
            const isOpen = windows.some((w) => w.appId === id);
            const isFocused = windows.some(
              (w) => w.appId === id && w.isFocused && w.state !== "minimized",
            );
            const badge = id === "system-approvals" && pendingCount > 0 ? pendingCount : 0;

            return (
              <DockItem
                key={id}
                id={id}
                mouseX={mouseX}
                isOpen={isOpen}
                isFocused={isFocused}
                badge={badge}
                iconSize={dockSize}
                magnifyEnabled={magnifyEnabled}
                onOpen={openApp}
              />
            );
          })}
        </div>

        {/* Minimized Windows Tray */}
        <AnimatePresence>
          {minimizedWindows.length > 0 && (
            <motion.div
              key="minimized-tray"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              transition={{ duration: 0.16 }}
              className="flex items-end gap-1.5"
            >
              <div
                aria-hidden="true"
                className="mx-0.5 mb-2 h-7 w-px shrink-0"
                style={{ background: "var(--kore-border-strong)" }}
              />
              {minimizedWindows.map((win) => {
                const manifest = getAppManifest(win.appId);
                return (
                  <button
                    key={win.windowId}
                    type="button"
                    onClick={() => restoreWindow(win.windowId)}
                    title={`Restore ${win.title}`}
                    aria-label={`Restore minimized window ${win.title}`}
                    className="group relative mb-1 flex h-9 items-center gap-1.5 rounded-[10px] px-2.5 text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors"
                    style={{
                      background: "var(--kore-surface-2)",
                      border: "1px solid var(--kore-border)",
                      color: "var(--kore-text-primary)",
                    }}
                  >
                    {manifest && (
                      <span style={{ color: manifest.accentColor }}>
                        <AppIcon name={manifest.icon} size={13} />
                      </span>
                    )}
                    <span className="max-w-[78px] truncate">{manifest?.shortTitle ?? win.title}</span>
                    <Maximize2
                      size={10}
                      className="opacity-60 group-hover:opacity-100"
                      style={{ color: "var(--kore-accent)" }}
                    />
                  </button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Dedicated AI Pet Perch Slot */}
        <div
          aria-hidden="true"
          className="mx-0.5 mb-2 h-7 w-px shrink-0"
          style={{ background: "var(--kore-border-strong)" }}
        />
        <div
          className="relative flex items-center justify-center self-center"
          aria-label="AI Pet Perch"
        >
          <PixelPet placement="dock-perch" />
        </div>
      </nav>
    </div>
  );
}
