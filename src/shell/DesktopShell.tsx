import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { MenuBar } from "./MenuBar";
import { FloatingDock } from "./FloatingDock";
import { LaunchpadOverlay } from "./LaunchpadOverlay";
import { WindowFrame } from "./WindowFrame";
import { SpotlightCmdK } from "./SpotlightCmdK";
import { MobileShell } from "./MobileShell";
import { PixelPet } from "../companion/pet/PixelPet";
import { CommandChatSheet } from "../companion/chat/CommandChatSheet";
import {
  DOCK_SAFE_MARGIN,
  MENU_BAR_HEIGHT,
  useWindowManagerStore,
} from "../kernel/useWindowManagerStore";
import { usePetStore } from "../companion/pet/usePetStore";
import {
  applyAppearanceToDocument,
  useEffectiveReducedMotion,
  useThemeStore,
} from "../kernel/useThemeStore";
import { kernelBus } from "../kernel/kernelBus";
import { APP_REGISTRY } from "../kernel/AppRegistry";
import { SquircleAppIcon } from "./AppIcon";

const AmbientWallpaperCanvas = lazy(() =>
  import("./AmbientWallpaperCanvas").then((m) => ({
    default: m.AmbientWallpaperCanvas,
  })),
);

interface DesktopShellProps {
  renderApp: (appId: string) => ReactNode;
}

export function DesktopShell({ renderApp }: DesktopShellProps) {
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [launchpadOpen, setLaunchpadOpen] = useState(false);
  const [pendingChatPrompt, setPendingChatPrompt] = useState<string | undefined>();
  const [isMobile, setIsMobile] = useState(
    () => (typeof window !== "undefined" ? window.innerWidth < 1024 : false),
  );

  const windows = useWindowManagerStore((s) => s.windows);
  const snapPreview = useWindowManagerStore((s) => s.snapPreview);
  const openApp = useWindowManagerStore((s) => s.openApp);
  const closeWindow = useWindowManagerStore((s) => s.closeWindow);
  const snapWindow = useWindowManagerStore((s) => s.snapWindow);
  const cycleFocus = useWindowManagerStore((s) => s.cycleFocus);
  const toggleChat = usePetStore((s) => s.toggleChat);
  const setChatOpen = usePetStore((s) => s.setChatOpen);
  const theme = useThemeStore((s) => s.theme);
  const accent = useThemeStore((s) => s.accent);
  const wallpaperPreset = useThemeStore((s) => s.wallpaperPreset);
  const ambient3dWallpaper = useThemeStore((s) => s.ambient3dWallpaper);
  const customWallpaperUrl = useThemeStore((s) => s.customWallpaperUrl);
  const wallpaperDim = useThemeStore((s) => s.wallpaperDim);
  const glassBlurPx = useThemeStore((s) => s.glassBlurPx);
  const windowOpacity = useThemeStore((s) => s.windowOpacity);
  const windowRadius = useThemeStore((s) => s.windowRadius);
  const uiDensity = useThemeStore((s) => s.uiDensity);
  const dockSize = useThemeStore((s) => s.dockSize);
  const dockMagnification = useThemeStore((s) => s.dockMagnification);
  const showDesktopIcons = useThemeStore((s) => s.showDesktopIcons);
  const showClockSeconds = useThemeStore((s) => s.showClockSeconds);
  const reducedMotion = useThemeStore((s) => s.reducedMotion);
  const setSystemReducedMotion = useThemeStore((s) => s.setSystemReducedMotion);
  const effectiveReducedMotion = useEffectiveReducedMotion();

  // Sync system prefers-reduced-motion media query
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (event: MediaQueryListEvent) => {
      setSystemReducedMotion(event.matches);
    };
    setSystemReducedMotion(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [setSystemReducedMotion]);

  // Apply full Power-User OS Appearance tokens to document root
  useEffect(() => {
    applyAppearanceToDocument(
      {
        theme,
        accent,
        wallpaperPreset,
        ambient3dWallpaper,
        customWallpaperUrl,
        wallpaperDim,
        glassBlurPx,
        windowOpacity,
        windowRadius,
        uiDensity,
        dockSize,
        dockMagnification,
        showDesktopIcons,
        showClockSeconds,
        reducedMotion,
      },
      effectiveReducedMotion,
    );
  }, [
    theme,
    accent,
    wallpaperPreset,
    ambient3dWallpaper,
    customWallpaperUrl,
    wallpaperDim,
    glassBlurPx,
    windowOpacity,
    windowRadius,
    uiDensity,
    dockSize,
    dockMagnification,
    showDesktopIcons,
    showClockSeconds,
    reducedMotion,
    effectiveReducedMotion,
  ]);

  // Responsive breakpoint listener (< 1024px => MobileShell)
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 1024);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Wire all 5 typed kernelBus events & Sonner notifications
  useEffect(() => {
    const offOpen = kernelBus.on("kore:open-app", ({ appId, params }) => {
      openApp(appId, params);
    });
    const offCapture = kernelBus.on("kore:capture-submitted", ({ text }) => {
      toast.success("Saved to Capture Inbox", {
        description: text,
        action: {
          label: "Open Inbox",
          onClick: () => openApp("system-finder", { tab: "inbox" }),
        },
      });
    });
    const offCreated = kernelBus.on("kore:approval-created", ({ summary }) => {
      toast("Approval required", {
        description: summary,
        action: {
          label: "Review",
          onClick: () => openApp("system-approvals"),
        },
      });
    });
    const offResolved = kernelBus.on("kore:approval-resolved", ({ decision }) => {
      if (decision === "approved") {
        toast.success("Proposal approved & executed", {
          description: "Logged immutably to tool audit log.",
        });
      } else {
        toast.info("Proposal rejected", {
          description: "No changes were written.",
        });
      }
    });
    const offCross = kernelBus.on("kore:cross-action", ({ fromApp, targetApp, action }) => {
      // Dedicated App.tsx handler processes Mealie shopping list dispatches with custom toast
      if (action === "mealie:send-shopping-list") return;
      toast.info(`Action forwarded: ${action}`, {
        description: targetApp ? `${fromApp} → ${targetApp}` : `Triggered from ${fromApp}`,
      });
      if (targetApp) {
        openApp(targetApp);
      }
    });
    return () => {
      offOpen();
      offCapture();
      offCreated();
      offResolved();
      offCross();
    };
  }, [openApp]);

  // Global OS keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setLaunchpadOpen(false);
        setSpotlightOpen((v) => !v);
      } else if (mod && e.key.toLowerCase() === "j") {
        e.preventDefault();
        toggleChat();
      } else if (mod && e.key === ",") {
        e.preventDefault();
        openApp("system-settings");
      } else if (mod && e.key.toLowerCase() === "w") {
        const focused = useWindowManagerStore
          .getState()
          .windows.find((w) => w.isFocused && w.state !== "minimized");
        if (focused) {
          e.preventDefault();
          closeWindow(focused.windowId);
        }
      } else if (e.altKey && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
        const focused = useWindowManagerStore
          .getState()
          .windows.find((w) => w.isFocused && w.state !== "minimized");
        if (focused) {
          e.preventDefault();
          snapWindow(focused.windowId, e.key === "ArrowLeft" ? "left" : "right");
        }
      } else if (e.altKey && e.key === "Tab") {
        e.preventDefault();
        cycleFocus();
      } else if (e.key === "Escape") {
        setSpotlightOpen(false);
        setLaunchpadOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openApp, closeWindow, snapWindow, cycleFocus, toggleChat]);

  const handleOpenChatWithPrompt = (prompt: string) => {
    setPendingChatPrompt(prompt);
    setChatOpen(true);
  };

  if (isMobile) {
    return (
      <div className="h-full w-full relative">
        <MobileShell
          renderApp={renderApp}
          onOpenSpotlight={() => setSpotlightOpen(true)}
          onTogglePetChat={toggleChat}
        />
        <SpotlightCmdK
          open={spotlightOpen}
          onClose={() => setSpotlightOpen(false)}
          onOpenChatWithPrompt={handleOpenChatWithPrompt}
        />
        <CommandChatSheet
          initialPrompt={pendingChatPrompt}
          onConsumeInitialPrompt={() => setPendingChatPrompt(undefined)}
        />
      </div>
    );
  }

  return (
    <div className="kore-wallpaper relative h-full w-full overflow-hidden">
      {customWallpaperUrl ? (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-0 pointer-events-none bg-cover bg-center"
          style={{ backgroundImage: `url(${customWallpaperUrl})` }}
        />
      ) : (
        ambient3dWallpaper &&
        !effectiveReducedMotion && (
          <Suspense fallback={null}>
            <AmbientWallpaperCanvas />
          </Suspense>
        )
      )}

      {/* Wallpaper contrast scrim */}
      {wallpaperDim > 0 && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-0 pointer-events-none transition-opacity duration-200"
          style={{ background: `rgba(0, 0, 0, ${(wallpaperDim / 100).toFixed(2)})` }}
        />
      )}

      <MenuBar
        onOpenSpotlight={() => {
          setLaunchpadOpen(false);
          setSpotlightOpen(true);
        }}
        onOpenLaunchpad={() => {
          setSpotlightOpen(false);
          setLaunchpadOpen((v) => !v);
        }}
      />

      {/* Desktop App Grid (left rail) */}
      {showDesktopIcons && (
        <div className="fixed top-12 left-4 z-10 grid grid-cols-1 gap-3 select-none">
          {APP_REGISTRY.filter((a) => a.kind !== "system")
            .slice(0, 6)
            .map((app) => (
              <motion.button
                key={app.id}
                type="button"
                whileHover={effectiveReducedMotion ? undefined : { scale: 1.06, y: -1 }}
                whileTap={effectiveReducedMotion ? undefined : { scale: 0.94 }}
                transition={{ type: "spring", bounce: 0, duration: 0.2 }}
                onClick={() => openApp(app.id)}
                className="kore-hover-surface flex w-16 flex-col items-center gap-1 rounded-xl p-1.5 cursor-pointer"
              >
                <SquircleAppIcon name={app.icon} accentColor={app.accentColor} size="md" />
                <span
                  className="text-[10px] font-medium text-center leading-tight drop-shadow"
                  style={{ color: "var(--kore-text-primary)" }}
                >
                  {app.shortTitle}
                </span>
              </motion.button>
            ))}
        </div>
      )}

      {/* Translucent Glass Snap Preview Overlay (Left / Right 50%) */}
      <AnimatePresence>
        {snapPreview && (
          <motion.div
            key="snap-preview-overlay"
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            className="kore-snap-preview pointer-events-none fixed z-[35]"
            style={{
              top: MENU_BAR_HEIGHT + 8,
              left: snapPreview === "left" ? 8 : "calc(50vw + 4px)",
              width: "calc(50vw - 12px)",
              height: `calc(100vh - ${MENU_BAR_HEIGHT + DOCK_SAFE_MARGIN + 8}px)`,
            }}
          />
        )}
      </AnimatePresence>

      {/* Multi-Window Workspace */}
      <AnimatePresence>
        {windows.map((win) => (
          <WindowFrame key={win.windowId} win={win}>
            {renderApp(win.appId)}
          </WindowFrame>
        ))}
      </AnimatePresence>

      <FloatingDock
        onOpenLaunchpad={() => {
          setSpotlightOpen(false);
          setLaunchpadOpen((v) => !v);
        }}
      />

      {/* Floating Pet renders only when user switches Pet to Free-Roam mode */}
      <PixelPet placement="floating" />

      <LaunchpadOverlay
        open={launchpadOpen}
        onClose={() => setLaunchpadOpen(false)}
      />

      <CommandChatSheet
        initialPrompt={pendingChatPrompt}
        onConsumeInitialPrompt={() => setPendingChatPrompt(undefined)}
      />

      <SpotlightCmdK
        open={spotlightOpen}
        onClose={() => setSpotlightOpen(false)}
        onOpenChatWithPrompt={handleOpenChatWithPrompt}
      />
    </div>
  );
}
