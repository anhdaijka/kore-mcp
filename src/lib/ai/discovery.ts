import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ReasoningEffort } from "../../kernel/types";

export type ProviderType =
  | "gemini"
  | "openrouter"
  | "openai"
  | "anthropic"
  | "opencode"
  | "ollama"
  | "custom";

export interface ProviderConfig {
  id: string;
  type: ProviderType;
  label: string;
  baseUrl?: string;
  apiKey?: string; // Preview Mode ONLY (localStorage). Production uses Supabase Vault.
  enabled: boolean;
  isCustom?: boolean;
}

export interface NormalizedModel {
  id: string;
  name: string;
  provider: string;
  providerId: string;
  providerType: ProviderType;
  isFree: boolean;
  isLocal: boolean;
  supportsReasoning: boolean;
  contextWindow?: number;
  inputPriceUsd?: string | null;
  outputPriceUsd?: string | null;
  source: "live" | "manual";
}

export interface ProviderNotice {
  providerId: string;
  providerLabel: string;
  kind: "info" | "cors" | "error";
  message: string;
}

interface DiscoveryCacheEntry {
  fetchedAt: number;
  models: NormalizedModel[];
  notice?: ProviderNotice;
}

export const CACHE_TTL_MS = 10 * 60 * 1000;

export const DEFAULT_PROVIDERS: ProviderConfig[] = [
  {
    id: "prov-openrouter",
    type: "openrouter",
    label: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    enabled: true,
  },
  {
    id: "prov-gemini",
    type: "gemini",
    label: "Google Gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta",
    enabled: true,
  },
  {
    id: "prov-openai",
    type: "openai",
    label: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    enabled: false,
  },
  {
    id: "prov-anthropic",
    type: "anthropic",
    label: "Anthropic",
    baseUrl: "https://api.anthropic.com/v1",
    enabled: false,
  },
  {
    id: "prov-opencode",
    type: "opencode",
    label: "OpenCode API",
    baseUrl: "https://opencode.ai/zen/v1",
    enabled: false,
  },
  {
    id: "prov-ollama",
    type: "ollama",
    label: "Local Ollama",
    baseUrl: "http://localhost:11434",
    enabled: false,
  },
];

export function makeModelKey(providerId: string, modelId: string): string {
  return `${providerId}::${modelId}`;
}

export function detectReasoningSupport(modelId: string, name = ""): boolean {
  const haystack = `${modelId} ${name}`.toLowerCase();
  return (
    haystack.includes("thinking") ||
    haystack.includes("reason") ||
    haystack.includes("deepseek-r1") ||
    haystack.includes(":r1") ||
    haystack.includes("/r1") ||
    haystack.includes("qwq") ||
    haystack.includes("gemini-2.5") ||
    haystack.includes("gemini-3") ||
    /(?:^|[/-])o[134](?:$|[.-])/.test(haystack) ||
    haystack.includes("claude-3.7") ||
    haystack.includes("claude-sonnet-4") ||
    haystack.includes("claude-opus-4")
  );
}

export interface MappedReasoningParams {
  label: string;
  paramName: string;
  value: string | number;
  requestPayload: Record<string, unknown>;
}

export function mapReasoningEffortToProviderParams(
  providerType: ProviderType,
  effort: ReasoningEffort,
): MappedReasoningParams {
  if (providerType === "gemini") {
    const budgetMap: Record<ReasoningEffort, number> = {
      low: 1024,
      medium: 4096,
      high: 12288,
      max: 24576,
    };
    const level = effort.toUpperCase();
    return {
      label: `thinkingLevel=${level}`,
      paramName: "thinkingConfig.thinkingLevel",
      value: level,
      requestPayload: {
        thinkingConfig: {
          thinkingBudget: budgetMap[effort],
        },
      },
    };
  }

  if (providerType === "anthropic") {
    const budgetMap: Record<ReasoningEffort, number> = {
      low: 2048,
      medium: 8192,
      high: 16384,
      max: 32768,
    };
    return {
      label: `budget_tokens=${budgetMap[effort]}`,
      paramName: "thinking.budget_tokens",
      value: budgetMap[effort],
      requestPayload: {
        thinking: {
          type: "enabled",
          budget_tokens: budgetMap[effort],
        },
      },
    };
  }

  if (providerType === "ollama") {
    const predictMap: Record<ReasoningEffort, number> = {
      low: 1024,
      medium: 2048,
      high: 4096,
      max: 8192,
    };
    return {
      label: `num_predict=${predictMap[effort]}`,
      paramName: "options.num_predict",
      value: predictMap[effort],
      requestPayload: {
        options: {
          num_predict: predictMap[effort],
        },
      },
    };
  }

  // OpenAI, OpenRouter, OpenCode API, Custom OpenAI-compatible
  return {
    label: `reasoning.effort=${effort}`,
    paramName: "reasoning.effort",
    value: effort,
    requestPayload: {
      reasoning: { effort },
    },
  };
}

export async function discoverProviderModels(
  provider: ProviderConfig,
  fetchFn: typeof fetch = fetch,
): Promise<{ models: NormalizedModel[]; notice?: ProviderNotice }> {
  try {
    if (provider.type === "anthropic") {
      return {
        models: [],
        notice: {
          providerId: provider.id,
          providerLabel: provider.label,
          kind: "cors",
          message:
            "Anthropic blocks direct browser CORS on /v1/models. Connect Supabase ai-proxy for live discovery, or add a manual Model ID in the picker.",
        },
      };
    }

    if (provider.type === "gemini") {
      const apiKey = provider.apiKey?.trim();
      if (!apiKey) {
        return {
          models: [],
          notice: {
            providerId: provider.id,
            providerLabel: provider.label,
            kind: "info",
            message:
              "Add a Google Gemini API key in Settings (Preview localStorage) to discover live Gemini models.",
          },
        };
      }
      const base = (
        provider.baseUrl || "https://generativelanguage.googleapis.com/v1beta"
      ).replace(/\/$/, "");
      const res = await fetchFn(
        `${base}/models?key=${encodeURIComponent(apiKey)}`,
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as {
        models?: Array<{
          name: string;
          displayName?: string;
          supportedGenerationMethods?: string[];
          inputTokenLimit?: number;
        }>;
      };
      const models = (json.models ?? [])
        .filter((m) =>
          m.supportedGenerationMethods?.includes("generateContent"),
        )
        .map<NormalizedModel>((m) => {
          const cleanId = m.name.replace(/^models\//, "");
          return {
            id: cleanId,
            name: m.displayName ?? cleanId,
            provider: provider.label,
            providerId: provider.id,
            providerType: provider.type,
            isFree: cleanId.includes("flash") || cleanId.includes("gemma"),
            isLocal: false,
            supportsReasoning: detectReasoningSupport(cleanId, m.displayName),
            contextWindow: m.inputTokenLimit,
            source: "live",
          };
        });
      return { models };
    }

    if (provider.type === "openrouter") {
      const base = (
        provider.baseUrl || "https://openrouter.ai/api/v1"
      ).replace(/\/$/, "");
      const headers: Record<string, string> = {};
      if (provider.apiKey?.trim()) {
        headers.Authorization = `Bearer ${provider.apiKey.trim()}`;
      }
      const res = await fetchFn(`${base}/models`, { headers });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as {
        data?: Array<{
          id: string;
          name?: string;
          context_length?: number;
          pricing?: { prompt?: string; completion?: string };
        }>;
      };
      const raw = json.data ?? [];
      const normalized = raw.map<NormalizedModel>((m) => {
        const promptPrice = m.pricing?.prompt ?? null;
        const isFree =
          promptPrice === "0" ||
          promptPrice === "0.0" ||
          m.id.endsWith(":free") ||
          m.id === "openrouter/free";
        return {
          id: m.id,
          name: m.name ?? m.id,
          provider: provider.label,
          providerId: provider.id,
          providerType: provider.type,
          isFree,
          isLocal: false,
          supportsReasoning: detectReasoningSupport(m.id, m.name),
          contextWindow: m.context_length,
          inputPriceUsd: promptPrice,
          outputPriceUsd: m.pricing?.completion ?? null,
          source: "live",
        };
      });
      // Prioritize free models & reasoning models first so search/browse feels crisp
      normalized.sort((a, b) => {
        if (a.isFree !== b.isFree) return a.isFree ? -1 : 1;
        if (a.supportsReasoning !== b.supportsReasoning) {
          return a.supportsReasoning ? -1 : 1;
        }
        return a.name.localeCompare(b.name);
      });
      return { models: normalized.slice(0, 120) };
    }

    if (provider.type === "ollama") {
      const base = (provider.baseUrl || "http://localhost:11434").replace(
        /\/$/,
        "",
      );
      const res = await fetchFn(`${base}/api/tags`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as {
        models?: Array<{ name: string; model?: string }>;
      };
      const models = (json.models ?? []).map<NormalizedModel>((m) => ({
        id: m.name,
        name: m.name,
        provider: provider.label,
        providerId: provider.id,
        providerType: provider.type,
        isFree: true,
        isLocal: true,
        supportsReasoning: detectReasoningSupport(m.name),
        source: "live",
      }));
      return { models };
    }

    // OpenAI, OpenCode API, or Custom OpenAI-compatible
    const defaultBase =
      provider.type === "opencode"
        ? "https://opencode.ai/zen/v1"
        : "https://api.openai.com/v1";
    const base = (provider.baseUrl || defaultBase).replace(/\/$/, "");
    const apiKey = provider.apiKey?.trim();
    const isLocalHost =
      base.includes("localhost") || base.includes("127.0.0.1");

    if (provider.type === "openai" && !apiKey) {
      return {
        models: [],
        notice: {
          providerId: provider.id,
          providerLabel: provider.label,
          kind: "info",
          message: "Add an OpenAI API key in Settings to discover live models.",
        },
      };
    }

    const headers: Record<string, string> = {};
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

    const res = await fetchFn(`${base}/models`, { headers });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = (await res.json()) as {
      data?: Array<{
        id: string;
        name?: string;
        context_length?: number;
        pricing?: { prompt?: string; completion?: string };
      }>;
    };
    const models = (json.data ?? [])
      .filter((m) => {
        if (provider.type !== "openai") return true;
        return (
          m.id.startsWith("gpt") ||
          m.id.startsWith("o1") ||
          m.id.startsWith("o3") ||
          m.id.startsWith("o4") ||
          m.id.startsWith("chatgpt")
        );
      })
      .slice(0, 80)
      .map<NormalizedModel>((m) => ({
        id: m.id,
        name: m.name ?? m.id,
        provider: provider.label,
        providerId: provider.id,
        providerType: provider.type,
        isFree:
          isLocalHost ||
          m.pricing?.prompt === "0" ||
          m.id.endsWith(":free") ||
          m.id.includes("free"),
        isLocal: isLocalHost,
        supportsReasoning: detectReasoningSupport(m.id, m.name),
        contextWindow: m.context_length,
        inputPriceUsd: m.pricing?.prompt ?? null,
        outputPriceUsd: m.pricing?.completion ?? null,
        source: "live",
      }));
    return { models };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Network/CORS error";
    const looksLikeCors =
      message.toLowerCase().includes("failed to fetch") ||
      message.toLowerCase().includes("cors") ||
      message.toLowerCase().includes("networkerror");
    return {
      models: [],
      notice: {
        providerId: provider.id,
        providerLabel: provider.label,
        kind: looksLikeCors ? "cors" : "error",
        message: looksLikeCors
          ? `${provider.label}: unreachable from browser (${message}). Connect Supabase ai-proxy for server-side discovery or add a manual Model ID.`
          : `${provider.label}: discovery failed (${message}).`,
      },
    };
  }
}

interface ModelHubState {
  providers: ProviderConfig[];
  models: NormalizedModel[];
  manualModels: NormalizedModel[];
  cache: Record<string, DiscoveryCacheEntry>;
  notices: ProviderNotice[];
  isRefreshing: boolean;
  lastRefreshedAt: number | null;
  selectedModelKey: string;
  recentModelKeys: string[];
  reasoningEffort: ReasoningEffort;
  defaultFastModelKey: string;
  defaultReasoningModelKey: string;
  selectModel: (modelKey: string) => void;
  setReasoningEffort: (effort: ReasoningEffort) => void;
  updateProvider: (id: string, patch: Partial<ProviderConfig>) => void;
  addCustomProvider: (provider: Omit<ProviderConfig, "id">) => ProviderConfig;
  removeProvider: (id: string) => void;
  addManualModel: (
    providerId: string,
    modelId: string,
    displayName?: string,
  ) => NormalizedModel | null;
  removeManualModel: (providerId: string, modelId: string) => void;
  setDefaults: (fastKey: string, reasoningKey: string) => void;
  refreshAllModels: (force?: boolean) => Promise<void>;
  getSelectedModel: () => NormalizedModel | undefined;
}

function mergeCatalog(
  liveModels: NormalizedModel[],
  manualModels: NormalizedModel[],
  enabledProviderIds: Set<string>,
): NormalizedModel[] {
  const deduped = new Map<string, NormalizedModel>();
  for (const m of manualModels) {
    if (enabledProviderIds.has(m.providerId)) {
      deduped.set(makeModelKey(m.providerId, m.id), m);
    }
  }
  for (const m of liveModels) {
    if (enabledProviderIds.has(m.providerId)) {
      deduped.set(makeModelKey(m.providerId, m.id), m);
    }
  }
  return Array.from(deduped.values());
}

export const useModelHubStore = create<ModelHubState>()(
  persist(
    (set, get) => ({
      providers: DEFAULT_PROVIDERS,
      models: [],
      manualModels: [],
      cache: {},
      notices: [],
      isRefreshing: false,
      lastRefreshedAt: null,
      selectedModelKey: "",
      recentModelKeys: [],
      reasoningEffort: "medium",
      defaultFastModelKey: "",
      defaultReasoningModelKey: "",

      selectModel: (modelKey) =>
        set((state) => ({
          selectedModelKey: modelKey,
          recentModelKeys: [
            modelKey,
            ...state.recentModelKeys.filter((k) => k !== modelKey),
          ].slice(0, 5),
        })),

      setReasoningEffort: (reasoningEffort) => set({ reasoningEffort }),

      updateProvider: (id, patch) =>
        set((state) => {
          const providers = state.providers.map((p) =>
            p.id === id ? { ...p, ...patch } : p,
          );
          const nextCache = { ...state.cache };
          // Invalidate provider cache when credentials, baseUrl, or enabled state changes
          delete nextCache[id];
          const enabledIds = new Set(
            providers.filter((p) => p.enabled).map((p) => p.id),
          );
          const liveModels = state.models.filter((m) => m.source === "live");
          return {
            providers,
            cache: nextCache,
            models: mergeCatalog(liveModels, state.manualModels, enabledIds),
          };
        }),

      addCustomProvider: (provider) => {
        const created: ProviderConfig = {
          ...provider,
          id: `prov-custom-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          isCustom: true,
        };
        set((state) => ({
          providers: [...state.providers, created],
        }));
        return created;
      },

      removeProvider: (id) =>
        set((state) => {
          const providers = state.providers.filter((p) => p.id !== id);
          const manualModels = state.manualModels.filter(
            (m) => m.providerId !== id,
          );
          const nextCache = { ...state.cache };
          delete nextCache[id];
          const enabledIds = new Set(
            providers.filter((p) => p.enabled).map((p) => p.id),
          );
          const remainingLive = state.models.filter(
            (m) => m.source === "live" && m.providerId !== id,
          );
          const models = mergeCatalog(remainingLive, manualModels, enabledIds);
          const selectedValid = models.some(
            (m) => makeModelKey(m.providerId, m.id) === state.selectedModelKey,
          );
          return {
            providers,
            manualModels,
            cache: nextCache,
            models,
            selectedModelKey: selectedValid
              ? state.selectedModelKey
              : models[0]
                ? makeModelKey(models[0].providerId, models[0].id)
                : "",
          };
        }),

      addManualModel: (providerId, rawModelId, displayName) => {
        const modelId = rawModelId.trim();
        if (!modelId) return null;
        const provider = get().providers.find((p) => p.id === providerId);
        if (!provider) return null;

        const isLocal =
          provider.type === "ollama" ||
          Boolean(
            provider.baseUrl?.includes("localhost") ||
              provider.baseUrl?.includes("127.0.0.1"),
          );

        const created: NormalizedModel = {
          id: modelId,
          name: displayName?.trim() || modelId,
          provider: provider.label,
          providerId: provider.id,
          providerType: provider.type,
          isFree: isLocal || modelId.endsWith(":free"),
          isLocal,
          supportsReasoning: detectReasoningSupport(modelId, displayName),
          source: "manual",
        };

        set((state) => {
          const providers = state.providers.map((p) =>
            p.id === providerId ? { ...p, enabled: true } : p,
          );
          const filteredManual = state.manualModels.filter(
            (m) => !(m.providerId === providerId && m.id === modelId),
          );
          const nextManual = [created, ...filteredManual];
          const enabledIds = new Set(
            providers.filter((p) => p.enabled).map((p) => p.id),
          );
          const liveModels = state.models.filter((m) => m.source === "live");
          const models = mergeCatalog(liveModels, nextManual, enabledIds);
          const key = makeModelKey(created.providerId, created.id);
          return {
            providers,
            manualModels: nextManual,
            models,
            selectedModelKey: key,
            recentModelKeys: [
              key,
              ...state.recentModelKeys.filter((k) => k !== key),
            ].slice(0, 5),
          };
        });

        return created;
      },

      removeManualModel: (providerId, modelId) =>
        set((state) => {
          const nextManual = state.manualModels.filter(
            (m) => !(m.providerId === providerId && m.id === modelId),
          );
          const enabledIds = new Set(
            state.providers.filter((p) => p.enabled).map((p) => p.id),
          );
          const liveModels = state.models.filter((m) => m.source === "live");
          const models = mergeCatalog(liveModels, nextManual, enabledIds);
          return { manualModels: nextManual, models };
        }),

      setDefaults: (defaultFastModelKey, defaultReasoningModelKey) =>
        set({ defaultFastModelKey, defaultReasoningModelKey }),

      refreshAllModels: async (force = false) => {
        const { providers, cache, manualModels, selectedModelKey } = get();
        const enabled = providers.filter((p) => p.enabled);
        set({ isRefreshing: true });
        const nextCache = { ...cache };
        const notices: ProviderNotice[] = [];
        const liveCollected: NormalizedModel[] = [];
        const now = Date.now();

        const results = await Promise.all(
          enabled.map(async (p) => {
            const cached = nextCache[p.id];
            if (!force && cached && now - cached.fetchedAt < CACHE_TTL_MS) {
              return { provider: p, result: cached, fromCache: true };
            }
            const result = await discoverProviderModels(p);
            return {
              provider: p,
              result: {
                fetchedAt: now,
                models: result.models,
                notice: result.notice,
              },
              fromCache: false,
            };
          }),
        );

        for (const { provider, result } of results) {
          nextCache[provider.id] = result;
          liveCollected.push(...result.models);
          if (result.notice) notices.push(result.notice);
        }

        const enabledIds = new Set(enabled.map((p) => p.id));
        const merged = mergeCatalog(liveCollected, manualModels, enabledIds);

        const hasSelected = merged.some(
          (m) => makeModelKey(m.providerId, m.id) === selectedModelKey,
        );
        const preferredDefault =
          merged.find((m) => m.isFree && m.supportsReasoning) ??
          merged.find((m) => m.isFree) ??
          merged[0];
        const nextSelectedKey = hasSelected
          ? selectedModelKey
          : preferredDefault
            ? makeModelKey(preferredDefault.providerId, preferredDefault.id)
            : "";

        set((state) => ({
          models: merged,
          cache: nextCache,
          notices,
          isRefreshing: false,
          lastRefreshedAt: now,
          selectedModelKey: nextSelectedKey,
          recentModelKeys:
            state.recentModelKeys.length === 0 && nextSelectedKey
              ? [nextSelectedKey]
              : state.recentModelKeys,
        }));
      },

      getSelectedModel: () => {
        const { models, selectedModelKey } = get();
        if (!selectedModelKey) return models[0];
        return (
          models.find(
            (m) => makeModelKey(m.providerId, m.id) === selectedModelKey,
          ) ?? models[0]
        );
      },
    }),
    {
      name: "koremcp.model-hub.v3",
      partialize: (state) => ({
        providers: state.providers,
        manualModels: state.manualModels,
        selectedModelKey: state.selectedModelKey,
        recentModelKeys: state.recentModelKeys,
        reasoningEffort: state.reasoningEffort,
        defaultFastModelKey: state.defaultFastModelKey,
        defaultReasoningModelKey: state.defaultReasoningModelKey,
        cache: state.cache,
        lastRefreshedAt: state.lastRefreshedAt,
      }),
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<ModelHubState> | undefined;
        if (!persisted) return currentState;
        const providers =
          persisted.providers && persisted.providers.length > 0
            ? persisted.providers
            : currentState.providers;
        const manualModels = persisted.manualModels ?? [];
        const cache = persisted.cache ?? {};
        const enabledIds = new Set(
          providers.filter((p) => p.enabled).map((p) => p.id),
        );
        const cachedLive: NormalizedModel[] = [];
        for (const [provId, entry] of Object.entries(cache)) {
          if (enabledIds.has(provId) && Array.isArray(entry.models)) {
            cachedLive.push(...entry.models);
          }
        }
        const models = mergeCatalog(cachedLive, manualModels, enabledIds);
        return {
          ...currentState,
          ...persisted,
          providers,
          manualModels,
          cache,
          models,
        };
      },
    },
  ),
);
