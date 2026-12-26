import { create } from "zustand";
import type { AgentRunMode, ReasoningEffort } from "../../kernel/types";
import type { CitationRef, GenUiBlock } from "../genui/types";

export type ToolProfileId = "daily_review" | "wealth" | "mind" | "dev" | "life";

export const TOOL_PROFILES: readonly {
  id: ToolProfileId;
  label: string;
  description: string;
}[] = [
  { id: "daily_review", label: "Daily Review", description: "Cross-app digest & approvals" },
  { id: "wealth", label: "Wealth", description: "Actual Budget, Ghostfolio & Quick Fin" },
  { id: "mind", label: "Mind", description: "Knowledge Vault, Karakeep & FSRS" },
  { id: "dev", label: "Dev", description: "GitHub PRs, Vercel & Supabase" },
  { id: "life", label: "Life", description: "Habits, Reflection & Shared Life" },
] as const;

export type ComposerMention =
  | { id: string; type: "window"; appId: string; title: string }
  | { id: string; type: "note"; noteId: string; title: string; path: string }
  | { id: string; type: "account"; accountId: string; name: string; currency: string }
  | { id: string; type: "pr"; repo: string; number: number; title: string };

export interface ComposerAttachment {
  id: string;
  name: string;
  kind: "receipt_ocr" | "pdf" | "csv" | "image";
  sizeLabel: string;
}

export interface ChatMessageMetadata {
  providerLabel?: string;
  modelName?: string;
  modelId?: string;
  mode?: AgentRunMode;
  toolProfile?: ToolProfileId;
  reasoningEffort?: ReasoningEffort;
  mappedReasoningParam?: string;
  switchedFrom?: string;
  usedLiveByok?: boolean;
  latencyMs?: number;
}

export interface CompanionChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  mentions?: ComposerMention[];
  attachments?: ComposerAttachment[];
  metadata?: ChatMessageMetadata;
  pendingActionId?: string;
  citations?: CitationRef[];
  genuiBlocks?: GenUiBlock[];
}

const WELCOME_MESSAGE: CompanionChatMessage = {
  id: "msg-welcome",
  role: "assistant",
  content:
    "Hi! I'm your KoreMCP Pixel Companion. Type `/` for Skills, `@` to attach OS context, or pick a live model below. In Act mode, try logging an expense (`fin_lite__propose_tx`) or saving a memory fact (`core__propose_memory_fact`) to see the Approval Gate and Pet FSM in action.",
  citations: [
    {
      appId: "sat-ghostfolio",
      label: "Ghostfolio Portfolio",
      refId: "portfolio-summary",
    },
    {
      appId: "sat-actual-budget",
      label: "Actual Envelopes",
      refId: "envelopes-current",
    },
  ],
};

interface CompanionChatState {
  messages: CompanionChatMessage[];
  mode: AgentRunMode;
  toolProfile: ToolProfileId;
  manualProfileOverride: boolean;
  isBusy: boolean;
  lastModelUsed: string | null;
  mentions: ComposerMention[];
  attachments: ComposerAttachment[];
  setMode: (mode: AgentRunMode) => void;
  setToolProfile: (profile: ToolProfileId, manual?: boolean) => void;
  cycleToolProfile: () => ToolProfileId;
  setIsBusy: (busy: boolean) => void;
  setLastModelUsed: (label: string) => void;
  addMessage: (msg: CompanionChatMessage) => void;
  addMention: (mention: ComposerMention) => void;
  removeMention: (id: string) => void;
  addAttachment: (attachment: ComposerAttachment) => void;
  removeAttachment: (id: string) => void;
  clearComposerContext: () => void;
  resetSession: () => void;
}

export const useCompanionChatStore = create<CompanionChatState>()((set, get) => ({
  messages: [WELCOME_MESSAGE],
  mode: "act",
  toolProfile: "daily_review",
  manualProfileOverride: false,
  isBusy: false,
  lastModelUsed: null,
  mentions: [],
  attachments: [],

  setMode: (mode) => set({ mode }),

  setToolProfile: (toolProfile, manual = true) =>
    set({ toolProfile, manualProfileOverride: manual }),

  cycleToolProfile: () => {
    const current = get().toolProfile;
    const idx = TOOL_PROFILES.findIndex((p) => p.id === current);
    const next = TOOL_PROFILES[(idx + 1) % TOOL_PROFILES.length].id;
    set({ toolProfile: next, manualProfileOverride: true });
    return next;
  },

  setIsBusy: (isBusy) => set({ isBusy }),
  setLastModelUsed: (lastModelUsed) => set({ lastModelUsed }),

  addMessage: (msg) =>
    set((state) => ({ messages: [...state.messages, msg] })),

  addMention: (mention) =>
    set((state) =>
      state.mentions.some((m) => m.id === mention.id)
        ? state
        : { mentions: [...state.mentions, mention] },
    ),

  removeMention: (id) =>
    set((state) => ({
      mentions: state.mentions.filter((m) => m.id !== id),
    })),

  addAttachment: (attachment) =>
    set((state) => ({
      attachments: [...state.attachments, attachment],
    })),

  removeAttachment: (id) =>
    set((state) => ({
      attachments: state.attachments.filter((a) => a.id !== id),
    })),

  clearComposerContext: () => set({ mentions: [], attachments: [] }),

  resetSession: () =>
    set({
      messages: [WELCOME_MESSAGE],
      mentions: [],
      attachments: [],
      isBusy: false,
      lastModelUsed: null,
    }),
}));
