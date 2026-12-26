import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  CaptureInboxItem,
  CaptureInboxSource,
  CaptureInboxStatus,
  WorkspaceId,
} from "./types";
import { kernelBus } from "./kernelBus";

const SEEDED_CAPTURES: CaptureInboxItem[] = [
  {
    id: "cap-seed-001",
    text: "Review Q4 ETF rebalancing target in Ghostfolio before Friday close",
    source: "spotlight",
    workspaceId: "personal",
    status: "inbox",
    createdAt: "2026-12-26T09:15:00Z",
  },
  {
    id: "cap-seed-002",
    text: "Draft FSRS flashcard deck for PostgreSQL SECURITY DEFINER helpers",
    source: "mobile_capture",
    workspaceId: "personal",
    status: "inbox",
    createdAt: "2026-12-26T11:40:00Z",
  },
  {
    id: "cap-seed-003",
    text: "Split household groceries receipt (845,000 VND) under Shared Dining",
    source: "spotlight",
    workspaceId: "shared",
    status: "inbox",
    createdAt: "2026-12-26T13:05:00Z",
  },
];

interface CaptureInboxState {
  items: CaptureInboxItem[];
  submitCapture: (input: {
    text: string;
    source: CaptureInboxSource;
    workspaceId: WorkspaceId;
  }) => CaptureInboxItem | null;
  setStatus: (id: string, status: CaptureInboxStatus) => void;
  removeItem: (id: string) => void;
  clearArchived: (workspaceId: WorkspaceId) => void;
}

export const useCaptureInboxStore = create<CaptureInboxState>()(
  persist(
    (set) => ({
      items: SEEDED_CAPTURES,

      submitCapture: ({ text, source, workspaceId }) => {
        const cleaned = text.trim();
        if (!cleaned) return null;
        const item: CaptureInboxItem = {
          id: `cap-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          text: cleaned,
          source,
          workspaceId,
          status: "inbox",
          createdAt: new Date().toISOString(),
        };
        set((state) => ({ items: [item, ...state.items] }));
        kernelBus.emit("kore:capture-submitted", {
          id: item.id,
          text: item.text,
          source: item.source,
          workspaceId: item.workspaceId,
        });
        return item;
      },

      setStatus: (id, status) =>
        set((state) => ({
          items: state.items.map((item) =>
            item.id === id ? { ...item, status } : item,
          ),
        })),

      removeItem: (id) =>
        set((state) => ({
          items: state.items.filter((item) => item.id !== id),
        })),

      clearArchived: (workspaceId) =>
        set((state) => ({
          items: state.items.filter(
            (item) =>
              !(item.workspaceId === workspaceId && item.status === "archived"),
          ),
        })),
    }),
    {
      name: "koremcp.capture-inbox.v2",
    },
  ),
);
