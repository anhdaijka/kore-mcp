import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { MenuBar } from "./MenuBar";
import { FloatingDock } from "./FloatingDock";
import { WindowFrame } from "./WindowFrame";
import { SpotlightCmdK } from "./SpotlightCmdK";
import { MobileShell } from "./MobileShell";
import { PixelPet } from "../companion/pet/PixelPet";
import { CommandChatSheet } from "../companion/chat/CommandChatSheet";
import { useWindowManagerStore } from "../kernel/useWindowManagerStore";
import { usePetStore } from "../companion/pet/usePetStore";
import { useThemeStore } from "../kernel/useThemeStore";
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
  const [pendingChatPrompt, setPendingChatPrompt] = useState<string | undefined>();
  const [isMobile, setIsMobile] = useState(
    () => (typeof window !== "undefined" ? window.innerWidth < 1024 : false),
  );

  const windows = useWindowManagerStore((s) => s.windows);
  const openApp = useWindowManagerStore((s) => s.openApp);
  const closeWindow = useWindowManagerStore((s) => s.closeWindow);
  const snapWindow = useWindowManagerStore((s) => s.snapWindow);
  const toggleChat = usePetStore((s) => s.toggleChat);
  const setChatOpen = usePetStore((s) => s.setChatOpen);
  const theme = useThemeStore((s) => s.theme);
  const reducedMotion = useThemeStore((s) => s.reducedMotion);
  const ambient3dWallpaper = useThemeStore((s) => s.ambient3dWallpaper);

  // Apply theme & reduced-motion attributes to root element
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.setAttribute("data-reduced-motion", String(reducedMotion));
  }, [theme, reducedMotion]);

  // Responsive breakpoint listener (< 1024px => MobileShell)
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 1024);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Wire inter-app events & Sonner glass notifications
  useEffect(() => {
    const offOpen = kernelBus.on("kore:open-app", ({ appId, params }) => {
      openApp(appId, params);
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
    return () => {
      offOpen();
      offCreated();
      offResolved();
    };
  }, [openApp]);

  // Global OS keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "k") {
        e.preventDefault();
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
      } else if (e.key === "Escape") {
        setSpotlightOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openApp, closeWindow, snapWindow, toggleChat]);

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
      {ambient3dWallpaper && (
        <Suspense fallback={null}>
          <AmbientWallpaperCanvas />
        </Suspense>
      )}

      <MenuBar
        onOpenSpotlight={() => setSpotlightOpen(true)}
        onTogglePetChat={toggleChat}
      />

      {/* Desktop App Grid (left rail) */}
      <div className="fixed top-12 left-4 z-10 grid grid-cols-1 gap-3 select-none">
        {APP_REGISTRY.filter((a) => a.kind !== "system")
          .slice(0, 6)
          .map((app) => (
            <motion.button
              key={app.id}
              type="button"
              whileHover={{ scale: 1.06, y: -1 }}
              whileTap={{ scale: 0.94 }}
              transition={{ type: "spring", bounce: 0, duration: 0.2 }}
              onDoubleClick={() => openApp(app.id)}
              onClick={() => openApp(app.id)}
              className="flex w-16 flex-col items-center gap-1 rounded-xl p-1.5 hover:bg-white/10 cursor-pointer"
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

      {/* Multi-Window Workspace */}
      <AnimatePresence>
        {windows.map((win) => (
          <WindowFrame key={win.windowId} win={win}>
            {renderApp(win.appId)}
          </WindowFrame>
        ))}
      </AnimatePresence>

      <FloatingDock onTogglePet={toggleChat} />
      <PixelPet />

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
