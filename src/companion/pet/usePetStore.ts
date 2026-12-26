import { create } from "zustand";
import { persist } from "zustand/middleware";
import { kernelBus } from "../../kernel/kernelBus";

export type PetFsmState =
  | "idle"
  | "observing"
  | "listening"
  | "thinking"
  | "tool_calling"
  | "awaiting_approval"
  | "celebrating"
  | "alert";

export const ALL_PET_STATES: PetFsmState[] = [
  "idle",
  "observing",
  "listening",
  "thinking",
  "tool_calling",
  "awaiting_approval",
  "celebrating",
  "alert",
];

interface PetState {
  fsmState: PetFsmState;
  mode: "docked" | "free";
  position: { x: number; y: number };
  speechBubble: string | null;
  activeToolBadge: string | null;
  muted: boolean;
  hidden: boolean;
  chatOpen: boolean;
  setFsmState: (state: PetFsmState, bubble?: string | null, toolBadge?: string | null) => void;
  setMode: (mode: "docked" | "free") => void;
  setPosition: (pos: { x: number; y: number }) => void;
  toggleChat: () => void;
  setChatOpen: (open: boolean) => void;
  toggleMuted: () => void;
  setHidden: (hidden: boolean) => void;
  celebrateTemporarily: (bubble?: string) => void;
}

let celebrateTimer: number | undefined;

export const usePetStore = create<PetState>()(
  persist(
    (set, get) => ({
      fsmState: "idle",
      mode: "docked",
      position: { x: 1120, y: 660 },
      speechBubble: null,
      activeToolBadge: null,
      muted: false,
      hidden: false,
      chatOpen: false,

      setFsmState: (fsmState, speechBubble = null, activeToolBadge = null) =>
        set({ fsmState, speechBubble, activeToolBadge }),

      setMode: (mode) => set({ mode }),
      setPosition: (position) => set({ position }),
      toggleChat: () => set((s) => ({ chatOpen: !s.chatOpen })),
      setChatOpen: (chatOpen) => set({ chatOpen }),
      toggleMuted: () => set((s) => ({ muted: !s.muted, speechBubble: null })),
      setHidden: (hidden) => set({ hidden }),

      celebrateTemporarily: (bubble = "Done! Proposal executed.") => {
        if (celebrateTimer) window.clearTimeout(celebrateTimer);
        set({ fsmState: "celebrating", speechBubble: get().muted ? null : bubble, activeToolBadge: null });
        celebrateTimer = window.setTimeout(() => {
          set({ fsmState: "idle", speechBubble: null });
        }, 1800);
      },
    }),
    {
      name: "koremcp.pet.v2",
      partialize: (state) => ({
        mode: state.mode,
        position: state.position,
        muted: state.muted,
        hidden: state.hidden,
      }),
    },
  ),
);

let busWired = false;
export function wirePetKernelListeners(): void {
  if (busWired || typeof window === "undefined") return;
  busWired = true;

  kernelBus.on("kore:approval-created", ({ summary }) => {
    const store = usePetStore.getState();
    store.setFsmState(
      "awaiting_approval",
      store.muted ? null : `Review: ${summary.slice(0, 44)}`,
      "approval_gate",
    );
  });

  kernelBus.on("kore:approval-resolved", ({ decision }) => {
    const store = usePetStore.getState();
    if (decision === "approved") {
      store.celebrateTemporarily("Approved! Audit log saved.");
    } else {
      store.setFsmState("idle", store.muted ? null : "Proposal rejected.", null);
      window.setTimeout(() => {
        if (usePetStore.getState().fsmState === "idle") {
          usePetStore.setState({ speechBubble: null });
        }
      }, 1600);
    }
  });

  kernelBus.on("kore:capture-submitted", () => {
    const store = usePetStore.getState();
    store.setFsmState("awaiting_approval", store.muted ? null : "Captured to Approval Center!", "capture");
  });
}
