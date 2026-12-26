import { create } from "zustand";
import type { AuditLogEntry, PendingActionItem } from "./types";
import { kernelBus } from "./kernelBus";
import { executeApprovedAction } from "./approvalExecutor";

const SEEDED_ACTIONS: PendingActionItem[] = [
  {
    id: "act-seed-001",
    toolName: "fin_lite__propose_tx",
    targetAppId: "native-quick-finance",
    sourceChannel: "pet_chat",
    humanSummary: "Log 285,000 VND coffee & team lunch under Dining Out",
    payload: {
      account: "VCB Main",
      payee: "The Workshop Coffee",
      amount: "-285000",
      currency: "VND",
      category: "Dining Out",
      date: "2026-12-26",
    },
    diffPreview: {
      before: { envelope: "Dining Out", remaining: "1450000" },
      after: {
        account: "VCB Main",
        payee: "The Workshop Coffee",
        amount: "-285000",
        currency: "VND",
        category: "Dining Out",
        date: "2026-12-26",
      },
    },
    status: "awaiting_approval",
    createdAt: "2026-12-26T14:20:00Z",
  },
  {
    id: "act-seed-002",
    toolName: "core__propose_memory_fact",
    targetAppId: "sat-knowledge-git",
    sourceChannel: "spotlight",
    humanSummary: "Store durable preference: Monthly ETF DCA runs on the 1st of every month",
    payload: {
      category: "wealth_preference",
      fact: "Monthly ETF DCA runs on the 1st of every month",
      confidence: 0.94,
      source: "user_statement",
    },
    diffPreview: {
      before: null,
      after: {
        category: "wealth_preference",
        fact: "Monthly ETF DCA runs on the 1st of every month",
        confidence: 0.94,
        source: "user_statement",
      },
    },
    status: "awaiting_approval",
    createdAt: "2026-12-26T14:45:00Z",
  },
];

interface ApprovalsState {
  actions: PendingActionItem[];
  auditLogs: AuditLogEntry[];
  proposeAction: (
    input: Omit<PendingActionItem, "id" | "status" | "createdAt">,
  ) => PendingActionItem;
  updateActionPayload: (
    id: string,
    nextPayload: Record<string, unknown>,
    nextSummary?: string,
  ) => void;
  approveAction: (id: string) => void;
  rejectAction: (id: string, note?: string) => void;
  pendingCount: () => number;
}

export const useApprovalsStore = create<ApprovalsState>()((set, get) => ({
  actions: SEEDED_ACTIONS,
  auditLogs: [
    {
      id: "aud-001",
      timestamp: "2026-12-26T13:55:00Z",
      toolName: "ghostfolio__get_portfolio",
      status: "read",
      summary: "Loaded portfolio summary (Mock Preview Mode)",
    },
  ],

  proposeAction: (input) => {
    const item: PendingActionItem = {
      ...input,
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      status: "awaiting_approval",
      createdAt: new Date().toISOString(),
    };
    set((state) => ({ actions: [item, ...state.actions] }));
    kernelBus.emit("kore:approval-created", {
      actionId: item.id,
      toolName: item.toolName,
      summary: item.humanSummary,
    });
    return item;
  },

  updateActionPayload: (id, nextPayload, nextSummary) => {
    set((state) => ({
      actions: state.actions.map((a) => {
        if (a.id !== id || a.status !== "awaiting_approval") return a;
        return {
          ...a,
          humanSummary: nextSummary?.trim() ? nextSummary.trim() : a.humanSummary,
          payload: nextPayload,
          diffPreview: {
            before: a.diffPreview.before,
            after: nextPayload,
          },
        };
      }),
    }));
  },

  approveAction: (id) => {
    const target = get().actions.find((a) => a.id === id);
    if (!target || target.status !== "awaiting_approval") return;
    executeApprovedAction(target);
    const now = new Date().toISOString();
    set((state) => ({
      actions: state.actions.map((a) =>
        a.id === id ? { ...a, status: "executed", reviewedAt: now } : a,
      ),
      auditLogs: [
        {
          id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          timestamp: now,
          toolName: target.toolName,
          actionId: id,
          status: "executed",
          summary: `Approved & executed: ${target.humanSummary}`,
        },
        ...state.auditLogs,
      ],
    }));
    kernelBus.emit("kore:approval-resolved", {
      actionId: id,
      decision: "approved",
    });
  },

  rejectAction: (id, note) => {
    const target = get().actions.find((a) => a.id === id);
    if (!target || target.status !== "awaiting_approval") return;
    const now = new Date().toISOString();
    const cleanedNote = note?.trim();
    set((state) => ({
      actions: state.actions.map((a) =>
        a.id === id
          ? { ...a, status: "rejected", reviewedAt: now, note: cleanedNote }
          : a,
      ),
      auditLogs: [
        {
          id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          timestamp: now,
          toolName: target.toolName,
          actionId: id,
          status: "rejected",
          summary: cleanedNote
            ? `Rejected (${cleanedNote}): ${target.humanSummary}`
            : `Rejected: ${target.humanSummary}`,
        },
        ...state.auditLogs,
      ],
    }));
    kernelBus.emit("kore:approval-resolved", {
      actionId: id,
      decision: "rejected",
    });
  },

  pendingCount: () =>
    get().actions.filter((a) => a.status === "awaiting_approval").length,
}));
