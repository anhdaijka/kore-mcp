import { create } from "zustand";
import { koreRepository } from "./indexedDbRepository";
import { createInitialRepositorySeed } from "./seedData";
import type { KoreRepositorySnapshot } from "./types";

interface KoreRepositoryStore extends KoreRepositorySnapshot {
  hydrated: boolean;
  hydrating: boolean;
  driverName: "indexeddb" | "memory" | "supabase";
  hydrate: () => Promise<void>;
  setDomain: <K extends keyof KoreRepositorySnapshot>(
    key: K,
    updater:
      | KoreRepositorySnapshot[K]
      | ((prev: KoreRepositorySnapshot[K]) => KoreRepositorySnapshot[K]),
  ) => void;
  resetDemoData: () => Promise<void>;
}

const initialSeed = createInitialRepositorySeed();

export const useKoreRepository = create<KoreRepositoryStore>()((set, get) => ({
  ...initialSeed,
  hydrated: false,
  hydrating: false,
  driverName: koreRepository.driverName,

  hydrate: async () => {
    if (get().hydrated || get().hydrating) return;
    set({ hydrating: true });
    const snapshot = await koreRepository.loadAll();
    set({
      ...snapshot,
      hydrated: true,
      hydrating: false,
      driverName: koreRepository.driverName,
    });
  },

  setDomain: (key, updater) => {
    const prevValue = get()[key];
    const nextValue =
      typeof updater === "function"
        ? (updater as (prev: typeof prevValue) => typeof prevValue)(prevValue)
        : updater;
    set({ [key]: nextValue } as Partial<KoreRepositoryStore>);
    void koreRepository.saveDomain(key, nextValue);
  },

  resetDemoData: async () => {
    const fresh = await koreRepository.resetAll();
    set({
      ...fresh,
      hydrated: true,
      hydrating: false,
    });
  },
}));
