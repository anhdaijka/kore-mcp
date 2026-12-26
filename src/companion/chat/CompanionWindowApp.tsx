import { Minimize2, RotateCcw } from "lucide-react";
import { usePetStore } from "../pet/usePetStore";
import { useWindowManagerStore } from "../../kernel/useWindowManagerStore";
import { useCompanionChatStore } from "./useCompanionChatStore";
import { CompanionChatPanel } from "./CompanionChatPanel";

export function CompanionWindowApp() {
  const setChatOpen = usePetStore((s) => s.setChatOpen);
  const setFsmState = usePetStore((s) => s.setFsmState);
  const closeWindow = useWindowManagerStore((s) => s.closeWindow);
  const companionWindowId = useWindowManagerStore(
    (s) => s.windows.find((w) => w.appId === "system-companion")?.windowId,
  );
  const resetSession = useCompanionChatStore((s) => s.resetSession);

  const handleDockToSheet = () => {
    if (companionWindowId) {
      closeWindow(companionWindowId);
    }
    setChatOpen(true);
  };

  return (
    <div className="flex h-full flex-col">
      <div
        className="flex items-center justify-between gap-2 px-4 py-2 shrink-0"
        style={{
          borderBottom: "1px solid var(--kore-border)",
          background: "var(--kore-surface-1)",
        }}
      >
        <div className="min-w-0">
          <div className="text-[12px] font-semibold">
            Kore Companion — Expanded Session
          </div>
          <div
            className="text-[10px]"
            style={{ color: "var(--kore-text-muted)" }}
          >
            Full resizable OS Window synced with the Pixel Pet Command Sheet
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              resetSession();
              setFsmState("idle", "New session ready.", null);
            }}
            className="kore-hover-surface inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer"
            style={{
              background: "var(--kore-surface-2)",
              color: "var(--kore-text-secondary)",
            }}
          >
            <RotateCcw size={11} />
            <span>New Session</span>
          </button>
          <button
            type="button"
            onClick={handleDockToSheet}
            className="kore-hover-surface inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer"
            style={{
              background: "var(--kore-accent-soft)",
              color: "var(--kore-accent)",
            }}
          >
            <Minimize2 size={11} />
            <span>Float as Sheet</span>
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0">
        <CompanionChatPanel />
      </div>
    </div>
  );
}
