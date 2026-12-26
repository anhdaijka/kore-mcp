import { useRef, type ReactNode } from "react";
import { motion } from "motion/react";
import { Maximize2, Minus, X, Columns2 } from "lucide-react";
import type { KoreWindowInstance } from "../kernel/types";
import { getAppManifest } from "../kernel/AppRegistry";
import {
  DOCK_SAFE_MARGIN,
  MENU_BAR_HEIGHT,
  useWindowManagerStore,
} from "../kernel/useWindowManagerStore";
import { AppIcon } from "./AppIcon";

interface WindowFrameProps {
  win: KoreWindowInstance;
  children: ReactNode;
}

type ResizeDir = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

export function WindowFrame({ win, children }: WindowFrameProps) {
  const focusWindow = useWindowManagerStore((s) => s.focusWindow);
  const closeWindow = useWindowManagerStore((s) => s.closeWindow);
  const minimizeWindow = useWindowManagerStore((s) => s.minimizeWindow);
  const toggleMaximize = useWindowManagerStore((s) => s.toggleMaximize);
  const snapWindow = useWindowManagerStore((s) => s.snapWindow);
  const moveWindow = useWindowManagerStore((s) => s.moveWindow);
  const resizeWindow = useWindowManagerStore((s) => s.resizeWindow);
  const manifest = getAppManifest(win.appId);
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  if (win.state === "minimized") return null;

  const isMaximized = win.state === "maximized";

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

  const handleTitleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    focusWindow(win.windowId);
    if (isMaximized) return;

    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: win.bounds.x,
      origY: win.bounds.y,
    };

    const onMouseMove = (ev: MouseEvent) => {
      if (!dragRef.current) return;
      const nx = dragRef.current.origX + (ev.clientX - dragRef.current.startX);
      const ny = dragRef.current.origY + (ev.clientY - dragRef.current.startY);
      moveWindow(win.windowId, nx, ny);
    };

    const onMouseUp = (ev: MouseEvent) => {
      dragRef.current = null;
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      if (ev.clientX <= 12) snapWindow(win.windowId, "left");
      else if (ev.clientX >= window.innerWidth - 12) snapWindow(win.windowId, "right");
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  };

  const startResize = (dir: ResizeDir) => (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    focusWindow(win.windowId);

    const startX = e.clientX;
    const startY = e.clientY;
    const orig = { ...win.bounds };
    const minW = manifest?.minSize.width ?? 420;
    const minH = manifest?.minSize.height ?? 300;

    const onMouseMove = (ev: MouseEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      let { x, y, width, height } = orig;

      if (dir.includes("e")) width = Math.max(minW, orig.width + dx);
      if (dir.includes("s")) height = Math.max(minH, orig.height + dy);
      if (dir.includes("w")) {
        const nextW = Math.max(minW, orig.width - dx);
        x = orig.x + (orig.width - nextW);
        width = nextW;
      }
      if (dir.includes("n")) {
        const nextH = Math.max(minH, orig.height - dy);
        y = Math.max(MENU_BAR_HEIGHT + 4, orig.y + (orig.height - nextH));
        height = nextH;
      }

      resizeWindow(win.windowId, { x, y, width, height });
    };

    const onMouseUp = () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  };

  return (
    <motion.section
      role="dialog"
      aria-label={win.title}
      initial={{ opacity: 0, scale: 0.96, y: 10 }}
      animate={{ opacity: win.isFocused ? 1 : 0.94, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: 8 }}
      transition={{ type: "spring", bounce: 0, duration: 0.28 }}
      onMouseDown={() => {
        if (!win.isFocused) focusWindow(win.windowId);
      }}
      className="kore-glass-window fixed flex flex-col overflow-hidden rounded-[14px]"
      style={{
        ...frameStyle,
        borderColor: win.isFocused ? "var(--kore-border-strong)" : "var(--kore-border)",
      }}
    >
      {/* Titlebar */}
      <div
        onMouseDown={handleTitleMouseDown}
        onDoubleClick={() => toggleMaximize(win.windowId)}
        className="group/tb flex h-10 shrink-0 items-center justify-between px-3 select-none cursor-grab active:cursor-grabbing"
        style={{
          background: "var(--kore-window-header-bg)",
          borderBottom: "1px solid var(--kore-border)",
        }}
      >
        {/* macOS Traffic Lights */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => closeWindow(win.windowId)}
            aria-label="Close window"
            className="flex h-3 w-3 items-center justify-center rounded-full bg-[#FF5F57] text-black/70 cursor-pointer active:scale-90 transition-transform"
          >
            <X size={8} className="opacity-0 group-hover/tb:opacity-100 transition-opacity" />
          </button>
          <button
            type="button"
            onClick={() => minimizeWindow(win.windowId)}
            aria-label="Minimize window"
            className="flex h-3 w-3 items-center justify-center rounded-full bg-[#FEBC2E] text-black/70 cursor-pointer active:scale-90 transition-transform"
          >
            <Minus size={8} className="opacity-0 group-hover/tb:opacity-100 transition-opacity" />
          </button>
          <button
            type="button"
            onClick={() => toggleMaximize(win.windowId)}
            aria-label="Maximize window"
            className="flex h-3 w-3 items-center justify-center rounded-full bg-[#28C840] text-black/70 cursor-pointer active:scale-90 transition-transform"
          >
            <Maximize2 size={7} className="opacity-0 group-hover/tb:opacity-100 transition-opacity" />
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
            style={{ color: win.isFocused ? "var(--kore-text-primary)" : "var(--kore-text-secondary)" }}
          >
            {win.title}
          </span>
        </div>

        {/* Quick Snap Controls */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => snapWindow(win.windowId, "left")}
            className="rounded p-1 hover:bg-white/10 active:scale-90 transition-transform cursor-pointer"
            style={{ color: "var(--kore-text-muted)" }}
            title="Snap Left (Alt+Left)"
          >
            <Columns2 size={12} />
          </button>
          <button
            type="button"
            onClick={() => snapWindow(win.windowId, "right")}
            className="rounded p-1 hover:bg-white/10 active:scale-90 transition-transform cursor-pointer scale-x-[-1]"
            style={{ color: "var(--kore-text-muted)" }}
            title="Snap Right (Alt+Right)"
          >
            <Columns2 size={12} />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="kore-scroll flex-1 overflow-auto min-h-0">{children}</div>

      {/* 8-edge / corner resize handles */}
      {!isMaximized && (
        <>
          <div onMouseDown={startResize("n")} className="absolute top-0 left-3 right-3 h-1.5 cursor-ns-resize" />
          <div onMouseDown={startResize("s")} className="absolute bottom-0 left-3 right-3 h-1.5 cursor-ns-resize" />
          <div onMouseDown={startResize("e")} className="absolute top-3 bottom-3 right-0 w-1.5 cursor-ew-resize" />
          <div onMouseDown={startResize("w")} className="absolute top-3 bottom-3 left-0 w-1.5 cursor-ew-resize" />
          <div onMouseDown={startResize("nw")} className="absolute top-0 left-0 h-3 w-3 cursor-nwse-resize" />
          <div onMouseDown={startResize("ne")} className="absolute top-0 right-0 h-3 w-3 cursor-nesw-resize" />
          <div onMouseDown={startResize("sw")} className="absolute bottom-0 left-0 h-3 w-3 cursor-nesw-resize" />
          <div onMouseDown={startResize("se")} className="absolute bottom-0 right-0 h-3 w-3 cursor-nwse-resize" />
        </>
      )}
    </motion.section>
  );
}
