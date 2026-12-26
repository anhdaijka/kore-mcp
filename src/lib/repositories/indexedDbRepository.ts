import { createInitialRepositorySeed } from "./seedData";
import type { KoreRepository, KoreRepositorySnapshot } from "./types";

const DB_NAME = "koremcp_os_v2";
const DB_VERSION = 1;
const STORE_NAME = "domains";

const DOMAIN_KEYS: Array<keyof KoreRepositorySnapshot> = [
  "entityLinks",
  "memoryFacts",
  "memoryDocs",
  "workspaces",
  "mcpTokens",
  "roadmaps",
  "flashcards",
  "mistakes",
  "habits",
  "heatmapLogs",
  "reviews",
  "decisions",
  "objectives",
  "bragEntries",
  "skills",
  "opportunities",
  "creativeIdeas",
  "creativeArtifacts",
  "financeTxs",
  "subscriptions",
  "groupExpenses",
];

function isIndexedDbAvailable(): boolean {
  return typeof indexedDB !== "undefined" && indexedDB !== null;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB open failed"));
  });
}

function idbGet<T>(db: IDBDatabase, key: string): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error ?? new Error(`IndexedDB get failed: ${key}`));
  });
}

function idbPut<T>(db: IDBDatabase, key: string, value: T): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    store.put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error(`IndexedDB put failed: ${key}`));
  });
}

function idbClear(db: IDBDatabase): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    store.clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("IndexedDB clear failed"));
  });
}

export class MemoryKoreRepository implements KoreRepository {
  readonly driverName = "memory" as const;
  private snapshot: KoreRepositorySnapshot;

  constructor(initial?: KoreRepositorySnapshot) {
    this.snapshot = initial ?? createInitialRepositorySeed();
  }

  async loadAll(): Promise<KoreRepositorySnapshot> {
    return structuredClone(this.snapshot);
  }

  async saveDomain<K extends keyof KoreRepositorySnapshot>(
    key: K,
    value: KoreRepositorySnapshot[K],
  ): Promise<void> {
    this.snapshot = {
      ...this.snapshot,
      [key]: structuredClone(value),
    };
  }

  async resetAll(): Promise<KoreRepositorySnapshot> {
    this.snapshot = createInitialRepositorySeed();
    return structuredClone(this.snapshot);
  }
}

export class IndexedDbKoreRepository implements KoreRepository {
  readonly driverName = "indexeddb" as const;
  private dbPromise: Promise<IDBDatabase> | null = null;
  private fallback = new MemoryKoreRepository();

  private getDb(): Promise<IDBDatabase> {
    if (!this.dbPromise) {
      this.dbPromise = openDatabase();
    }
    return this.dbPromise;
  }

  async loadAll(): Promise<KoreRepositorySnapshot> {
    if (!isIndexedDbAvailable()) {
      return this.fallback.loadAll();
    }
    try {
      const db = await this.getDb();
      const seed = createInitialRepositorySeed();
      const loaded: Record<string, unknown> = {};
      const missingKeys: Array<keyof KoreRepositorySnapshot> = [];

      await Promise.all(
        DOMAIN_KEYS.map(async (key) => {
          const val = await idbGet<KoreRepositorySnapshot[typeof key]>(db, key);
          if (val !== undefined) {
            loaded[key] = val;
          } else {
            loaded[key] = seed[key];
            missingKeys.push(key);
          }
        }),
      );

      // Persist missing domains on first run so IndexedDB holds full seed state
      if (missingKeys.length > 0) {
        await Promise.all(
          missingKeys.map((key) => idbPut(db, key, seed[key])),
        );
      }

      return loaded as unknown as KoreRepositorySnapshot;
    } catch {
      return this.fallback.loadAll();
    }
  }

  async saveDomain<K extends keyof KoreRepositorySnapshot>(
    key: K,
    value: KoreRepositorySnapshot[K],
  ): Promise<void> {
    if (!isIndexedDbAvailable()) {
      return this.fallback.saveDomain(key, value);
    }
    try {
      const db = await this.getDb();
      await idbPut(db, key, value);
    } catch {
      await this.fallback.saveDomain(key, value);
    }
  }

  async resetAll(): Promise<KoreRepositorySnapshot> {
    const seed = createInitialRepositorySeed();
    if (!isIndexedDbAvailable()) {
      return this.fallback.resetAll();
    }
    try {
      const db = await this.getDb();
      await idbClear(db);
      await Promise.all(DOMAIN_KEYS.map((key) => idbPut(db, key, seed[key])));
      return seed;
    } catch {
      return this.fallback.resetAll();
    }
  }
}

export const koreRepository: KoreRepository = isIndexedDbAvailable()
  ? new IndexedDbKoreRepository()
  : new MemoryKoreRepository();
