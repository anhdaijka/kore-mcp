import { create } from "zustand";
import type { AuditLogEntry, PendingActionItem } from "./types";
import { kernelBus } from "./kernelBus";

const SEEDED_ACTIONS: PendingActionItem[] = [
  {
    id: "act-seed-001",
    toolName: "actual__propose_tx",
    targetAppId: "sat-actual-budget",
    sourceChannel: "pet_chat",
    humanSummary: "Log 285,000 VND coffee & team lunch under Dining Out",
    payload: {
      account: "VCB Main",
      payee: "The Workshop Coffee",
      amount: "-285000",
      category: "Dining Out",
      date: "2026-12-26",
    },
    diffPreview: {
      before: { envelope: "Dining Out", remaining: "1450000" },
      after: { envelope: "Dining Out", remaining: "1165000" },
    },
    status: "awaiting_approval",
    createdAt: "2026-12-26T14:20:00Z",
  },
  {
    id: "act-seed-002",
    toolName: "karakeep__propose_clip",
    targetAppId: "sat-karakeep",
    sourceChannel: "spotlight",
    humanSummary: "Save bookmark 'Apple HIG — Materials' with tag #design",
    payload: {
      title: "Apple HIG — Materials",
      url: "https://developer.apple.com/design/human-interface-guidelines/materials",
      tags: ["design", "apple-hig"],
    },
    diffPreview: {
      before: null,
      after: { title: "Apple HIG — Materials", tags: ["design", "apple-hig"] },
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

  approveAction: (id) => {
    const target = get().actions.find((a) => a.id === id);
    if (!target || target.status !== "awaiting_approval") return;
    const now = new Date().toISOString();
    set((state) => ({
      actions: state.actions.map((a) =>
        a.id === id ? { ...a, status: "executed", reviewedAt: now } : a,
      ),
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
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
    set((state) => ({
      actions: state.actions.map((a) =>
        a.id === id ? { ...a, status: "rejected", reviewedAt: now, note } : a,
      ),
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          timestamp: now,
          toolName: target.toolName,
          actionId: id,
          status: "rejected",
          summary: `Rejected: ${target.humanSummary}`,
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
