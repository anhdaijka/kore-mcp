import { AnimatePresence, motion } from "motion/react";
import { Maximize2, RotateCcw, Sparkles, X } from "lucide-react";
import { usePetStore } from "../pet/usePetStore";
import { useWindowManagerStore } from "../../kernel/useWindowManagerStore";
import { useEffectiveReducedMotion } from "../../kernel/useThemeStore";
import { useCompanionChatStore } from "./useCompanionChatStore";
import { CompanionChatPanel } from "./CompanionChatPanel";

interface CommandChatSheetProps {
  initialPrompt?: string;
  onConsumeInitialPrompt?: () => void;
}

export function CommandChatSheet({
  initialPrompt,
  onConsumeInitialPrompt,
}: CommandChatSheetProps) {
  const chatOpen = usePetStore((s) => s.chatOpen);
  const setChatOpen = usePetStore((s) => s.setChatOpen);
  const setFsmState = usePetStore((s) => s.setFsmState);
  const openApp = useWindowManagerStore((s) => s.openApp);
  const resetSession = useCompanionChatStore((s) => s.resetSession);
  const reducedMotion = useEffectiveReducedMotion();

  const handleExpandToWindow = () => {
    setChatOpen(false);
    openApp("system-companion");
  };

  return (
    <AnimatePresence>
      {chatOpen && (
        <motion.aside
          key="command-chat-sheet"
          aria-label="KoreMCP Command and Chat Sheet"
          initial={
            reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 14 }
          }
          animate={reducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
          exit={
            reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 12 }
          }
          transition={
            reducedMotion
              ? { duration: 0.12 }
              : { type: "spring", bounce: 0, duration: 0.22 }
          }
          className="kore-glass-popover fixed bottom-20 right-5 z-50 flex h-[520px] w-[440px] max-w-[calc(100vw-24px)] max-h-[calc(100vh-110px)] flex-col overflow-hidden rounded-[16px] origin-bottom-right"
        >
          {/* Sheet Header */}
          <div
            className="flex items-center justify-between px-3.5 py-2.5 shrink-0"
            style={{
              borderBottom: "1px solid var(--kore-border)",
              background: "var(--kore-window-header-bg)",
            }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles size={14} style={{ color: "var(--kore-accent)" }} />
              <span className="truncate text-[13px] font-semibold">
                Kore Companion
              </span>
              <span
                className="text-[10px] font-medium"
                style={{ color: "var(--kore-text-muted)" }}
              >
                ⌘J
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  resetSession();
                  setFsmState("idle", "New session started.", null);
                }}
                title="New Session"
                aria-label="Start new chat session"
                className="kore-hover-surface rounded-md p-1.5 cursor-pointer"
                style={{ color: "var(--kore-text-secondary)" }}
              >
                <RotateCcw size={13} />
              </button>
              <button
                type="button"
                onClick={handleExpandToWindow}
                title="Expand to full resizable OS Window"
                aria-label="Expand chat to resizable OS Window"
                className="kore-hover-surface rounded-md p-1.5 cursor-pointer"
                style={{ color: "var(--kore-text-secondary)" }}
              >
                <Maximize2 size={13} />
              </button>
              <button
                type="button"
                onClick={() => setChatOpen(false)}
                title="Close Command Sheet"
                aria-label="Close chat sheet"
                className="kore-hover-surface rounded-md p-1.5 cursor-pointer"
                style={{ color: "var(--kore-text-secondary)" }}
              >
                <X size={14} />
              </button>
            </div>
          </div>

          <CompanionChatPanel
            initialPrompt={initialPrompt}
            onConsumeInitialPrompt={onConsumeInitialPrompt}
            compact
          />
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
