import { useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { APP_REGISTRY, getAppManifest } from "../kernel/AppRegistry";
import { useWindowManagerStore } from "../kernel/useWindowManagerStore";
import { useApprovalsStore } from "../kernel/useApprovalsStore";
import { SquircleAppIcon } from "./AppIcon";

interface FloatingDockProps {
  onTogglePet?: () => void;
}

interface DockItemProps {
  id: string;
  mouseX: MotionValue<number>;
  isOpen: boolean;
  isFocused: boolean;
  badge: number;
  onOpen: (id: string) => void;
}

function DockItem({ id, mouseX, isOpen, isFocused, badge, onOpen }: DockItemProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const [hovered, setHovered] = useState(false);
  const manifest = getAppManifest(id);

  const distance = useTransform(mouseX, (val) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect || val === Infinity) return 220;
    return val - (rect.x + rect.width / 2);
  });

  const scaleRaw = useTransform(distance, [-130, 0, 130], [1, 1.32, 1]);
  const yRaw = useTransform(distance, [-130, 0, 130], [0, -10, 0]);
  const springConfig = { mass: 0.12, stiffness: 260, damping: 18 };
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
      whileTap={{ scale: 0.92 }}
      style={{ scale, y, transformOrigin: "bottom center" }}
      className="relative flex flex-col items-center cursor-pointer focus:outline-none"
      aria-label={manifest.title}
    >
      <AnimatePresence>
        {hovered && (
          <motion.span
            initial={{ opacity: 0, y: 4, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 3, scale: 0.94 }}
            transition={{ type: "spring", bounce: 0, duration: 0.18 }}
            className="kore-glass-popover absolute -top-9 whitespace-nowrap rounded-lg px-2 py-0.5 text-[10px] font-medium pointer-events-none"
            style={{ color: "var(--kore-text-primary)" }}
          >
            {manifest.shortTitle}
          </motion.span>
        )}
      </AnimatePresence>

      <div className="relative">
        <SquircleAppIcon name={manifest.icon} accentColor={manifest.accentColor} size="md" />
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

export function FloatingDock({ onTogglePet }: FloatingDockProps) {
  const mouseX = useMotionValue(Infinity);
  const pinnedDockApps = useWindowManagerStore((s) => s.pinnedDockApps);
  const enabledApps = useWindowManagerStore((s) => s.enabledApps);
  const windows = useWindowManagerStore((s) => s.windows);
  const openApp = useWindowManagerStore((s) => s.openApp);
  const pendingCount = useApprovalsStore(
    (s) => s.actions.filter((a) => a.status === "awaiting_approval").length,
  );

  const openAppIds = Array.from(new Set(windows.map((w) => w.appId)));
  const dockIds = Array.from(new Set([...pinnedDockApps, ...openAppIds])).filter((id) => {
    const manifest = getAppManifest(id);
    if (!manifest) return false;
    return enabledApps[id] ?? true;
  });

  const visibleIds = dockIds.length > 0 ? dockIds : APP_REGISTRY.slice(0, 6).map((a) => a.id);

  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 flex items-end gap-2">
      <nav
        aria-label="Application Dock"
        onMouseMove={(e) => mouseX.set(e.clientX)}
        onMouseLeave={() => mouseX.set(Infinity)}
        className="kore-glass-dock flex items-end gap-2 rounded-[18px] px-3 py-2"
      >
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
              onOpen={openApp}
            />
          );
        })}

        {onTogglePet && (
          <div
            className="mx-0.5 h-8 w-px self-center"
            style={{ background: "var(--kore-border-strong)" }}
          />
        )}
      </nav>
    </div>
  );
}
