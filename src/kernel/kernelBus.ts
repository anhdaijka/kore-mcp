export interface KernelEventMap {
  "kore:open-app": { appId: string; params?: Record<string, unknown> };
  "kore:capture-submitted": { text: string; source: string };
  "kore:approval-created": { actionId: string; toolName: string; summary: string };
  "kore:approval-resolved": { actionId: string; decision: "approved" | "rejected" };
  "kore:cross-action": { fromApp: string; action: string; payload?: Record<string, unknown> };
}

type Listener<K extends keyof KernelEventMap> = (payload: KernelEventMap[K]) => void;

class KernelEventBus {
  private listeners = new Map<string, Set<(payload: unknown) => void>>();

  on<K extends keyof KernelEventMap>(event: K, listener: Listener<K>): () => void {
    const set = this.listeners.get(event) ?? new Set<(payload: unknown) => void>();
    set.add(listener as (payload: unknown) => void);
    this.listeners.set(event, set);
    return () => {
      set.delete(listener as (payload: unknown) => void);
    };
  }

  emit<K extends keyof KernelEventMap>(event: K, payload: KernelEventMap[K]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const listener of set) {
      listener(payload);
    }
  }
}

export const kernelBus = new KernelEventBus();
