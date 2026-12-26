import type { CaptureInboxSource, WorkspaceId } from "./types";

export interface KernelEventMap {
  "kore:open-app": { appId: string; params?: Record<string, unknown> };
  "kore:capture-submitted": {
    id: string;
    text: string;
    source: CaptureInboxSource;
    workspaceId: WorkspaceId;
  };
  "kore:approval-created": {
    actionId: string;
    toolName: string;
    summary: string;
  };
  "kore:approval-resolved": {
    actionId: string;
    decision: "approved" | "rejected";
  };
  "kore:cross-action": {
    fromApp: string;
    targetApp?: string;
    action: string;
    payload?: Record<string, unknown>;
  };
}

export type KernelEventName = keyof KernelEventMap;
type Listener<K extends KernelEventName> = (payload: KernelEventMap[K]) => void;

class KernelEventBus {
  private readonly listeners = new Map<KernelEventName, Set<Listener<KernelEventName>>>();

  on<K extends KernelEventName>(event: K, listener: Listener<K>): () => void {
    const existing = this.listeners.get(event) ?? new Set<Listener<KernelEventName>>();
    const wrapped = listener as Listener<KernelEventName>;
    existing.add(wrapped);
    this.listeners.set(event, existing);
    return () => {
      existing.delete(wrapped);
      if (existing.size === 0) {
        this.listeners.delete(event);
      }
    };
  }

  once<K extends KernelEventName>(event: K, listener: Listener<K>): () => void {
    const off = this.on(event, (payload) => {
      off();
      listener(payload);
    });
    return off;
  }

  emit<K extends KernelEventName>(event: K, payload: KernelEventMap[K]): void {
    const existing = this.listeners.get(event);
    if (!existing) return;
    for (const listener of Array.from(existing)) {
      try {
        (listener as Listener<K>)(payload);
      } catch (err) {
        console.error(`[kernelBus] listener error for "${event}":`, err);
      }
    }
  }

  listenerCount(event: KernelEventName): number {
    return this.listeners.get(event)?.size ?? 0;
  }
}

export const kernelBus = new KernelEventBus();
