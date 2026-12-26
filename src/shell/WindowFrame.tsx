import { memo, useRef, type ReactNode } from "react";
import { motion } from "motion/react";
import { Columns2, Maximize2, Minimize2, Minus, X } from "lucide-react";
import type { KoreWindowInstance, SnapPreviewSide, WindowBounds } from "../kernel/types";
import { getAppManifest } from "../kernel/AppRegistry";
import {
  DOCK_SAFE_MARGIN,
  MENU_BAR_HEIGHT,
  useWindowManagerStore,
} from "../kernel/useWindowManagerStore";
import { useEffectiveReducedMotion } from "../kernel/useThemeStore";
import { AppIcon } from "./AppIcon";

interface WindowFrameProps {
  win: KoreWindowInstance;
  children: ReactNode;
}

type ResizeDir = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

const EDGE_SNAP_THRESHOLD = 18;

export const WindowFrame = memo(function WindowFrame({
  win,
  children,
}: WindowFrameProps) {
  const focusWindow = useWindowManagerStore((s) => s.focusWindow);
  const closeWindow = useWindowManagerStore((s) => s.closeWindow);
  const minimizeWindow = useWindowManagerStore((s) => s.minimizeWindow);
  const toggleMaximize = useWindowManagerStore((s) => s.toggleMaximize);
  const restoreWindow = useWindowManagerStore((s) => s.restoreWindow);
  const snapWindow = useWindowManagerStore((s) => s.snapWindow);
  const moveWindow = useWindowManagerStore((s) => s.moveWindow);
  const resizeWindow = useWindowManagerStore((s) => s.resizeWindow);
  const setSnapPreview = useWindowManagerStore((s) => s.setSnapPreview);
  const reducedMotion = useEffectiveReducedMotion();

  const shellRef = useRef<HTMLElement>(null);
  const manifest = getAppManifest(win.appId);

  if (win.state === "minimized") return null;

  const isMaximized = win.state === "maximized";
  const isSnappedLeft = win.state === "snapped_left";
  const isSnappedRight = win.state === "snapped_right";

  const frameStyle = isMaximized
    ? {
        left: 8,
        top: MENU_BAR_HEIGHT + 6,
        width: "calc(100vw - 16px)",
        height: `calc(100vh - ${MENU_BAR_HEIGHT + DOCK_SAFE_MARGIN}px)`,
        zIndex: win.zIndex,
      }
    : {
        left: win.bounds.x,
        top: win.bounds.y,
        width: win.bounds.width,
        height: win.bounds.height,
        zIndex: win.zIndex,
      };

  // GPU-composited drag: translate3d inside rAF with zero Zustand/localStorage churn until pointerup
  const handleTitlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest("button")) return;
    e.preventDefault();
    if (!win.isFocused) focusWindow(win.windowId);

    const shellEl = shellRef.current;
    if (!shellEl) return;

    const pointerId = e.pointerId;
    const captureTarget = e.currentTarget;
    try {
      captureTarget.setPointerCapture(pointerId);
    } catch {
      // Synthetic pointer events in tests may not support capture
    }

    const startX = e.clientX;
    const startY = e.clientY;
    const restoredW =
      (isMaximized || isSnappedLeft || isSnappedRight) && win.restoreBounds
        ? win.restoreBounds.width
        : win.bounds.width;
    const restoredH =
      (isMaximized || isSnappedLeft || isSnappedRight) && win.restoreBounds
        ? win.restoreBounds.height
        : win.bounds.height;

    const baseLeft = isMaximized
      ? Math.max(8, Math.round(e.clientX - restoredW / 2))
      : win.bounds.x;
    const baseTop = isMaximized ? MENU_BAR_HEIGHT + 6 : win.bounds.y;

    let startedDrag = false;
    let rafId = 0;
    let latestDx = 0;
    let latestDy = 0;
    let activeSnap: SnapPreviewSide = null;

    const flushDragTransform = () => {
      rafId = 0;
      const clampedDy = Math.max(MENU_BAR_HEIGHT + 4 - baseTop, latestDy);
      shellEl.style.transform = `translate3d(${latestDx}px, ${clampedDy}px, 0)`;
    };

    const onPointerMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;

      if (!startedDrag) {
        if (Math.abs(dx) < 3 && Math.abs(dy) < 3) return;
        startedDrag = true;
        shellEl.setAttribute("data-dragging", "true");
        document.documentElement.setAttribute("data-os-dragging", "true");
        // If un-maximizing mid-drag, visually shrink to restored size immediately
        if (isMaximized) {
          shellEl.style.left = `${baseLeft}px`;
          shellEl.style.top = `${baseTop}px`;
          shellEl.style.width = `${restoredW}px`;
          shellEl.style.height = `${restoredH}px`;
        }
      }

      latestDx = dx;
      latestDy = dy;
      if (!rafId) {
        rafId = window.requestAnimationFrame(flushDragTransform);
      }

      let nextSnap: SnapPreviewSide = null;
      if (ev.clientX <= EDGE_SNAP_THRESHOLD) {
        nextSnap = "left";
      } else if (ev.clientX >= window.innerWidth - EDGE_SNAP_THRESHOLD) {
        nextSnap = "right";
      }
      if (nextSnap !== activeSnap) {
        activeSnap = nextSnap;
        setSnapPreview(nextSnap);
      }
    };

    const finishDrag = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", finishDrag);
      window.removeEventListener("pointercancel", finishDrag);
      try {
        if (captureTarget.hasPointerCapture(pointerId)) {
          captureTarget.releasePointerCapture(pointerId);
        }
      } catch {
        // Ignore if capture already released
      }

      shellEl.removeAttribute("data-dragging");
      document.documentElement.removeAttribute("data-os-dragging");
      shellEl.style.transform = "";

      if (startedDrag) {
        if (activeSnap) {
          snapWindow(win.windowId, activeSnap);
        } else {
          setSnapPreview(null);
          const finalX = baseLeft + latestDx;
          const finalY = Math.max(MENU_BAR_HEIGHT + 4, baseTop + latestDy);
          moveWindow(win.windowId, finalX, finalY);
        }
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", finishDrag);
    window.addEventListener("pointercancel", finishDrag);
  };

  // rAF-batched 8-direction resize with single Zustand commit on pointerup
  const startResize = (dir: ResizeDir) => (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    if (!win.isFocused) focusWindow(win.windowId);

    const shellEl = shellRef.current;
    if (!shellEl) return;

    const pointerId = e.pointerId;
    const captureTarget = e.currentTarget;
    try {
      captureTarget.setPointerCapture(pointerId);
    } catch {
      // Ignore synthetic events
    }

    const startX = e.clientX;
    const startY = e.clientY;
    const orig = { ...win.bounds };
    const minW = manifest?.minSize.width ?? 420;
    const minH = manifest?.minSize.height ?? 300;
    const topLimit = MENU_BAR_HEIGHT + 4;

    let rafId = 0;
    let currentBounds: WindowBounds = { ...orig };
    let resized = false;
    shellEl.setAttribute("data-dragging", "true");
    document.documentElement.setAttribute("data-os-dragging", "true");

    const flushResize = () => {
      rafId = 0;
      shellEl.style.left = `${currentBounds.x}px`;
      shellEl.style.top = `${currentBounds.y}px`;
      shellEl.style.width = `${currentBounds.width}px`;
      shellEl.style.height = `${currentBounds.height}px`;
    };

    const onPointerMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      let { x, y, width, height } = orig;

      if (dir.includes("e")) {
        width = Math.max(minW, Math.min(window.innerWidth - orig.x - 8, orig.width + dx));
      }
      if (dir.includes("s")) {
        height = Math.max(minH, Math.min(window.innerHeight - orig.y - 8, orig.height + dy));
      }
      if (dir.includes("w")) {
        const rightEdge = orig.x + orig.width;
        const clampedX = Math.max(0, Math.min(rightEdge - minW, orig.x + dx));
        x = clampedX;
        width = rightEdge - clampedX;
      }
      if (dir.includes("n")) {
        const bottomEdge = orig.y + orig.height;
        const clampedY = Math.max(topLimit, Math.min(bottomEdge - minH, orig.y + dy));
        y = clampedY;
        height = bottomEdge - clampedY;
      }

      resized = true;
      currentBounds = { x, y, width, height };
      if (!rafId) {
        rafId = window.requestAnimationFrame(flushResize);
      }
    };

    const finishResize = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", finishResize);
      window.removeEventListener("pointercancel", finishResize);
      try {
        if (captureTarget.hasPointerCapture(pointerId)) {
          captureTarget.releasePointerCapture(pointerId);
        }
      } catch {
        // Ignore if already released
      }

      shellEl.removeAttribute("data-dragging");
      document.documentElement.removeAttribute("data-os-dragging");
      if (resized) {
        resizeWindow(win.windowId, currentBounds);
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", finishResize);
    window.addEventListener("pointercancel", finishResize);
  };

  const motionProps = reducedMotion
    ? {
        initial: { opacity: 0 },
        animate: { opacity: win.isFocused ? 1 : 0.95 },
        exit: { opacity: 0 },
        transition: { duration: 0.12 },
      }
    : {
        initial: { opacity: 0, scale: 0.96, y: 10 },
        animate: { opacity: win.isFocused ? 1 : 0.94, scale: 1, y: 0 },
        exit: { opacity: 0, scale: 0.96, y: 8 },
        transition: { type: "spring" as const, bounce: 0, duration: 0.22 },
      };

  return (
    <section
      ref={shellRef}
      role="dialog"
      aria-label={win.title}
      onMouseDown={() => {
        if (!win.isFocused) focusWindow(win.windowId);
      }}
      className="kore-window-shell fixed"
      style={frameStyle}
    >
      <motion.div
        data-focused={String(win.isFocused)}
        {...motionProps}
        className="kore-glass-window relative flex h-full w-full flex-col overflow-hidden"
        style={{
          borderColor: win.isFocused ? "var(--kore-border-strong)" : "var(--kore-border)",
        }}
      >
        {/* Titlebar */}
        <div
          onPointerDown={handleTitlePointerDown}
          onDoubleClick={() => toggleMaximize(win.windowId)}
          className="group/tb flex h-10 shrink-0 items-center justify-between px-3 select-none touch-none cursor-grab active:cursor-grabbing"
          style={{
            background: "var(--kore-window-header-bg)",
            borderBottom: "1px solid var(--kore-border)",
          }}
        >
          {/* macOS Traffic Lights */}
          <div className="group/lights flex items-center gap-2">
            <button
              type="button"
              onClick={() => closeWindow(win.windowId)}
              aria-label={`Close ${win.title}`}
              title="Close (Cmd/Ctrl+W)"
              className="flex h-3 w-3 items-center justify-center rounded-full text-black/75 cursor-pointer active:scale-90 transition-transform"
              style={{
                background: win.isFocused ? "#FF5F57" : "var(--kore-traffic-inactive)",
              }}
            >
              <X
                size={8}
                strokeWidth={2.5}
                className="opacity-0 group-hover/lights:opacity-100 group-hover/tb:opacity-100 transition-opacity"
              />
            </button>
            <button
              type="button"
              onClick={() => minimizeWindow(win.windowId)}
              aria-label={`Minimize ${win.title}`}
              title="Minimize to Dock"
              className="flex h-3 w-3 items-center justify-center rounded-full text-black/75 cursor-pointer active:scale-90 transition-transform"
              style={{
                background: win.isFocused ? "#FEBC2E" : "var(--kore-traffic-inactive)",
              }}
            >
              <Minus
                size={8}
                strokeWidth={2.5}
                className="opacity-0 group-hover/lights:opacity-100 group-hover/tb:opacity-100 transition-opacity"
              />
            </button>
            <button
              type="button"
              onClick={() => toggleMaximize(win.windowId)}
              aria-label={isMaximized ? `Restore ${win.title}` : `Maximize ${win.title}`}
              title={isMaximized ? "Restore window" : "Maximize window"}
              className="flex h-3 w-3 items-center justify-center rounded-full text-black/75 cursor-pointer active:scale-90 transition-transform"
              style={{
                background: win.isFocused ? "#28C840" : "var(--kore-traffic-inactive)",
              }}
            >
              {isMaximized ? (
                <Minimize2
                  size={7}
                  strokeWidth={2.5}
                  className="opacity-0 group-hover/lights:opacity-100 group-hover/tb:opacity-100 transition-opacity"
                />
              ) : (
                <Maximize2
                  size={7}
                  strokeWidth={2.5}
                  className="opacity-0 group-hover/lights:opacity-100 group-hover/tb:opacity-100 transition-opacity"
                />
              )}
            </button>
          </div>

          {/* Title */}
          <div className="flex items-center gap-1.5 min-w-0 px-2">
            {manifest && (
              <span style={{ color: manifest.accentColor }}>
                <AppIcon name={manifest.icon} size={13} />
              </span>
            )}
            <span
              className="truncate text-[12px] font-medium"
              style={{
                color: win.isFocused
                  ? "var(--kore-text-primary)"
                  : "var(--kore-text-secondary)",
              }}
            >
              {win.title}
            </span>
          </div>

          {/* 50% Left / Right Snap Controls */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() =>
                isSnappedLeft ? restoreWindow(win.windowId) : snapWindow(win.windowId, "left")
              }
              className="kore-hover-surface rounded p-1 active:scale-90 transition-transform cursor-pointer"
              style={{
                color: isSnappedLeft ? "var(--kore-accent)" : "var(--kore-text-muted)",
                background: isSnappedLeft ? "var(--kore-accent-soft)" : undefined,
              }}
              title={isSnappedLeft ? "Restore size" : "Snap Left 50% (Alt+Left)"}
              aria-label="Snap window left"
            >
              <Columns2 size={12} />
            </button>
            <button
              type="button"
              onClick={() =>
                isSnappedRight ? restoreWindow(win.windowId) : snapWindow(win.windowId, "right")
              }
              className="kore-hover-surface rounded p-1 active:scale-90 transition-transform cursor-pointer scale-x-[-1]"
              style={{
                color: isSnappedRight ? "var(--kore-accent)" : "var(--kore-text-muted)",
                background: isSnappedRight ? "var(--kore-accent-soft)" : undefined,
              }}
              title={isSnappedRight ? "Restore size" : "Snap Right 50% (Alt+Right)"}
              aria-label="Snap window right"
            >
              <Columns2 size={12} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="kore-window-body kore-scroll flex-1 overflow-auto min-h-0">
          {children}
        </div>

        {/* 8-direction edge & corner resize handles */}
        {!isMaximized && (
          <>
            <div onPointerDown={startResize("n")} className="absolute top-0 left-3 right-3 h-1.5 touch-none cursor-ns-resize" />
            <div onPointerDown={startResize("s")} className="absolute bottom-0 left-3 right-3 h-1.5 touch-none cursor-ns-resize" />
            <div onPointerDown={startResize("e")} className="absolute top-3 bottom-3 right-0 w-1.5 touch-none cursor-ew-resize" />
            <div onPointerDown={startResize("w")} className="absolute top-3 bottom-3 left-0 w-1.5 touch-none cursor-ew-resize" />
            <div onPointerDown={startResize("nw")} className="absolute top-0 left-0 h-3 w-3 touch-none cursor-nwse-resize" />
            <div onPointerDown={startResize("ne")} className="absolute top-0 right-0 h-3 w-3 touch-none cursor-nesw-resize" />
            <div onPointerDown={startResize("sw")} className="absolute bottom-0 left-0 h-3 w-3 touch-none cursor-nesw-resize" />
            <div onPointerDown={startResize("se")} className="absolute bottom-0 right-0 h-3 w-3 touch-none cursor-nwse-resize" />
          </>
        )}
      </motion.div>
    </section>
  );
});
