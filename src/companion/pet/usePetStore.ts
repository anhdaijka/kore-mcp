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

export const ALL_PET_STATES: readonly PetFsmState[] = [
  "idle",
  "observing",
  "listening",
  "thinking",
  "tool_calling",
  "awaiting_approval",
  "celebrating",
  "alert",
] as const;

export type EyeOffset = { x: -1 | 0 | 1; y: -1 | 0 | 1 };

interface PetState {
  fsmState: PetFsmState;
  isSleeping: boolean;
  eyeOffset: EyeOffset;
  mode: "docked" | "free";
  position: { x: number; y: number };
  speechBubble: string | null;
  activeToolBadge: string | null;
  muted: boolean;
  hidden: boolean;
  chatOpen: boolean;
  lastActivityAt: number;
  setFsmState: (
    state: PetFsmState,
    bubble?: string | null,
    toolBadge?: string | null,
  ) => void;
  setSleeping: (sleeping: boolean) => void;
  setEyeOffset: (offset: EyeOffset) => void;
  touchActivity: () => void;
  setMode: (mode: "docked" | "free") => void;
  setPosition: (pos: { x: number; y: number }) => void;
  toggleChat: () => void;
  setChatOpen: (open: boolean) => void;
  toggleMuted: () => void;
  setHidden: (hidden: boolean) => void;
  celebrateTemporarily: (bubble?: string) => void;
  alertTemporarily: (bubble: string) => void;
}

let celebrateTimer: number | undefined;
let alertTimer: number | undefined;

export const usePetStore = create<PetState>()(
  persist(
    (set, get) => ({
      fsmState: "idle",
      isSleeping: false,
      eyeOffset: { x: 0, y: 0 },
      mode: "docked",
      position: { x: 1120, y: 660 },
      speechBubble: null,
      activeToolBadge: null,
      muted: false,
      hidden: false,
      chatOpen: false,
      lastActivityAt: Date.now(),

      setFsmState: (fsmState, speechBubble = null, activeToolBadge = null) =>
        set({
          fsmState,
          isSleeping: false,
          speechBubble: get().muted ? null : speechBubble,
          activeToolBadge,
          lastActivityAt: Date.now(),
        }),

      setSleeping: (isSleeping) =>
        set((state) => ({
          isSleeping: state.fsmState === "idle" ? isSleeping : false,
        })),

      setEyeOffset: (eyeOffset) => set({ eyeOffset }),

      touchActivity: () =>
        set((state) => ({
          lastActivityAt: Date.now(),
          isSleeping: state.isSleeping ? false : state.isSleeping,
        })),

      setMode: (mode) => set({ mode, lastActivityAt: Date.now() }),
      setPosition: (position) => set({ position, lastActivityAt: Date.now() }),
      toggleChat: () =>
        set((s) => ({
          chatOpen: !s.chatOpen,
          isSleeping: false,
          lastActivityAt: Date.now(),
        })),
      setChatOpen: (chatOpen) =>
        set({ chatOpen, isSleeping: false, lastActivityAt: Date.now() }),
      toggleMuted: () => set((s) => ({ muted: !s.muted, speechBubble: null })),
      setHidden: (hidden) => set({ hidden }),

      celebrateTemporarily: (bubble = "Approved! Executed cleanly.") => {
        if (celebrateTimer) window.clearTimeout(celebrateTimer);
        set({
          fsmState: "celebrating",
          isSleeping: false,
          speechBubble: get().muted ? null : bubble.slice(0, 60),
          activeToolBadge: null,
          lastActivityAt: Date.now(),
        });
        celebrateTimer = window.setTimeout(() => {
          set({ fsmState: "idle", speechBubble: null });
        }, 1600);
      },

      alertTemporarily: (bubble) => {
        if (alertTimer) window.clearTimeout(alertTimer);
        set({
          fsmState: "alert",
          isSleeping: false,
          speechBubble: get().muted ? null : bubble.slice(0, 60),
          activeToolBadge: null,
          lastActivityAt: Date.now(),
        });
        alertTimer = window.setTimeout(() => {
          if (get().fsmState === "alert") {
            set({ fsmState: "idle", speechBubble: null });
          }
        }, 3200);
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

  kernelBus.on("kore:approval-created", ({ toolName, summary }) => {
    const store = usePetStore.getState();
    const short = summary.length > 42 ? `${summary.slice(0, 42)}…` : summary;
    store.setFsmState("awaiting_approval", `Review: ${short}`, toolName);
  });

  kernelBus.on("kore:approval-resolved", ({ decision }) => {
    const store = usePetStore.getState();
    if (decision === "approved") {
      store.celebrateTemporarily("Approved! Audit log saved.");
    } else {
      store.setFsmState("idle", "Proposal rejected.", null);
      window.setTimeout(() => {
        if (usePetStore.getState().fsmState === "idle") {
          usePetStore.setState({ speechBubble: null });
        }
      }, 1600);
    }
  });

  kernelBus.on("kore:capture-submitted", ({ text }) => {
    const store = usePetStore.getState();
    const preview = text.length > 34 ? `${text.slice(0, 34)}…` : text;
    store.celebrateTemporarily(`Captured: "${preview}"`);
  });
}
