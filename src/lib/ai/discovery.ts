import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ReasoningEffort } from "../../kernel/types";

export type ProviderType =
  | "gemini"
  | "openrouter"
  | "openai"
  | "anthropic"
  | "ollama"
  | "custom";

export interface ProviderConfig {
  id: string;
  type: ProviderType;
  label: string;
  baseUrl?: string;
  apiKey?: string; // Preview Mode ONLY (localStorage). Production uses Supabase Vault.
  enabled: boolean;
}

export interface NormalizedModel {
  id: string;
  name: string;
  provider: string;
  providerId: string;
  isFree: boolean;
  isLocal: boolean;
  supportsReasoning: boolean;
  contextWindow?: number;
  source: "live" | "preview_catalog";
}

interface DiscoveryCacheEntry {
  fetchedAt: number;
  models: NormalizedModel[];
  notice?: string;
}

const CACHE_TTL_MS = 10 * 60 * 1000;

export const PREVIEW_FALLBACK_MODELS: NormalizedModel[] = [
  {
    id: "gemini-2.5-flash",
    name: "Gemini 2.5 Flash",
    provider: "Google AI Studio",
    providerId: "prov-gemini",
    isFree: true,
    isLocal: false,
    supportsReasoning: true,
    contextWindow: 1000000,
    source: "preview_catalog",
  },
  {
    id: "gemini-2.5-pro",
    name: "Gemini 2.5 Pro",
    provider: "Google AI Studio",
    providerId: "prov-gemini",
    isFree: false,
    isLocal: false,
    supportsReasoning: true,
    contextWindow: 1000000,
    source: "preview_catalog",
  },
  {
    id: "deepseek/deepseek-r1:free",
    name: "DeepSeek R1 (Free)",
    provider: "OpenRouter",
    providerId: "prov-openrouter",
    isFree: true,
    isLocal: false,
    supportsReasoning: true,
    contextWindow: 128000,
    source: "preview_catalog",
  },
  {
    id: "meta-llama/llama-3.3-70b-instruct:free",
    name: "Llama 3.3 70B Instruct (Free)",
    provider: "OpenRouter",
    providerId: "prov-openrouter",
    isFree: true,
    isLocal: false,
    supportsReasoning: false,
    contextWindow: 131072,
    source: "preview_catalog",
  },
  {
    id: "qwen2.5-coder:14b",
    name: "Qwen 2.5 Coder 14B",
    provider: "Ollama (Local)",
    providerId: "prov-ollama",
    isFree: true,
    isLocal: true,
    supportsReasoning: false,
    contextWindow: 32768,
    source: "preview_catalog",
  },
];

const DEFAULT_PROVIDERS: ProviderConfig[] = [
  { id: "prov-gemini", type: "gemini", label: "Google AI Studio", enabled: true },
  { id: "prov-openrouter", type: "openrouter", label: "OpenRouter", enabled: true },
  { id: "prov-openai", type: "openai", label: "OpenAI", enabled: false },
  { id: "prov-anthropic", type: "anthropic", label: "Anthropic", enabled: false },
  { id: "prov-ollama", type: "ollama", label: "Ollama (Local)", baseUrl: "http://localhost:11434", enabled: true },
];

export async function discoverProviderModels(
  provider: ProviderConfig,
): Promise<{ models: NormalizedModel[]; notice?: string }> {
  try {
    if (provider.type === "anthropic") {
      return {
        models: [],
        notice: "Connect Supabase AI Proxy for live Anthropic discovery (browser CORS restriction).",
      };
    }

    if (provider.type === "gemini") {
      if (!provider.apiKey) {
        return {
          models: PREVIEW_FALLBACK_MODELS.filter((m) => m.providerId === provider.id),
          notice: "Add a Gemini API key in Settings to discover live models.",
        };
      }
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(provider.apiKey)}`,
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
        .filter((m) => m.supportedGenerationMethods?.includes("generateContent"))
        .map<NormalizedModel>((m) => {
          const cleanId = m.name.replace(/^models\//, "");
          return {
            id: cleanId,
            name: m.displayName ?? cleanId,
            provider: provider.label,
            providerId: provider.id,
            isFree: cleanId.includes("flash"),
            isLocal: false,
            supportsReasoning: cleanId.includes("2.5") || cleanId.includes("thinking"),
            contextWindow: m.inputTokenLimit,
            source: "live",
          };
        });
      return { models };
    }

    if (provider.type === "openrouter") {
      const res = await fetch("https://openrouter.ai/api/v1/models");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as {
        data?: Array<{
          id: string;
          name?: string;
          context_length?: number;
          pricing?: { prompt?: string };
        }>;
      };
      const models = (json.data ?? []).slice(0, 80).map<NormalizedModel>((m) => ({
        id: m.id,
        name: m.name ?? m.id,
        provider: provider.label,
        providerId: provider.id,
        isFree: m.pricing?.prompt === "0" || m.id.endsWith(":free"),
        isLocal: false,
        supportsReasoning:
          m.id.includes("r1") || m.id.includes("reasoning") || m.id.includes("o3") || m.id.includes("thinking"),
        contextWindow: m.context_length,
        source: "live",
      }));
      return { models };
    }

    if (provider.type === "ollama") {
      const base = (provider.baseUrl || "http://localhost:11434").replace(/\/$/, "");
      const res = await fetch(`${base}/api/tags`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as { models?: Array<{ name: string }> };
      const models = (json.models ?? []).map<NormalizedModel>((m) => ({
        id: m.name,
        name: m.name,
        provider: provider.label,
        providerId: provider.id,
        isFree: true,
        isLocal: true,
        supportsReasoning: m.name.includes("r1") || m.name.includes("think"),
        source: "live",
      }));
      return { models };
    }

    // OpenAI or Custom OpenAI-compatible
    const base = (provider.baseUrl || "https://api.openai.com/v1").replace(/\/$/, "");
    const headers: Record<string, string> = {};
    if (provider.apiKey) headers.Authorization = `Bearer ${provider.apiKey}`;
    const res = await fetch(`${base}/models`, { headers });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = (await res.json()) as { data?: Array<{ id: string }> };
    const models = (json.data ?? [])
      .filter((m) => provider.type !== "openai" || m.id.startsWith("gpt") || m.id.startsWith("o"))
      .slice(0, 60)
      .map<NormalizedModel>((m) => ({
        id: m.id,
        name: m.id,
        provider: provider.label,
        providerId: provider.id,
        isFree: false,
        isLocal: base.includes("localhost") || base.includes("127.0.0.1"),
        supportsReasoning: m.id.startsWith("o") || m.id.includes("r1") || m.id.includes("reason"),
        source: "live",
      }));
    return { models };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Network error";
    const fallback = PREVIEW_FALLBACK_MODELS.filter((m) => m.providerId === provider.id);
    return {
      models: fallback,
      notice: `${provider.label}: unreachable (${message}). Showing fallback catalog.`,
    };
  }
}

interface ModelHubState {
  providers: ProviderConfig[];
  models: NormalizedModel[];
  cache: Record<string, DiscoveryCacheEntry>;
  notices: string[];
  isRefreshing: boolean;
  selectedModelId: string;
  recentModelIds: string[];
  reasoningEffort: ReasoningEffort;
  defaultFastModelId: string;
  defaultReasoningModelId: string;
  selectModel: (modelId: string) => void;
  setReasoningEffort: (effort: ReasoningEffort) => void;
  updateProvider: (id: string, patch: Partial<ProviderConfig>) => void;
  addCustomProvider: (provider: Omit<ProviderConfig, "id">) => void;
  setDefaults: (fastId: string, reasoningId: string) => void;
  refreshAllModels: (force?: boolean) => Promise<void>;
}

export const useModelHubStore = create<ModelHubState>()(
  persist(
    (set, get) => ({
      providers: DEFAULT_PROVIDERS,
      models: PREVIEW_FALLBACK_MODELS,
      cache: {},
      notices: [],
      isRefreshing: false,
      selectedModelId: PREVIEW_FALLBACK_MODELS[0].id,
      recentModelIds: [
        PREVIEW_FALLBACK_MODELS[0].id,
        PREVIEW_FALLBACK_MODELS[2].id,
        PREVIEW_FALLBACK_MODELS[4].id,
      ],
      reasoningEffort: "medium",
      defaultFastModelId: PREVIEW_FALLBACK_MODELS[0].id,
      defaultReasoningModelId: PREVIEW_FALLBACK_MODELS[1].id,

      selectModel: (modelId) =>
        set((state) => ({
          selectedModelId: modelId,
          recentModelIds: [
            modelId,
            ...state.recentModelIds.filter((id) => id !== modelId),
          ].slice(0, 5),
        })),

      setReasoningEffort: (reasoningEffort) => set({ reasoningEffort }),

      updateProvider: (id, patch) =>
        set((state) => ({
          providers: state.providers.map((p) => (p.id === id ? { ...p, ...patch } : p)),
        })),

      addCustomProvider: (provider) =>
        set((state) => ({
          providers: [
            ...state.providers,
            { ...provider, id: `prov-${Date.now()}` },
          ],
        })),

      setDefaults: (defaultFastModelId, defaultReasoningModelId) =>
        set({ defaultFastModelId, defaultReasoningModelId }),

      refreshAllModels: async (force = false) => {
        const { providers, cache } = get();
        const enabled = providers.filter((p) => p.enabled);
        set({ isRefreshing: true });
        const nextCache = { ...cache };
        const notices: string[] = [];
        const collected: NormalizedModel[] = [];
        const now = Date.now();

        for (const p of enabled) {
          const cached = nextCache[p.id];
          if (!force && cached && now - cached.fetchedAt < CACHE_TTL_MS) {
            collected.push(...cached.models);
            if (cached.notice) notices.push(cached.notice);
            continue;
          }
          const result = await discoverProviderModels(p);
          nextCache[p.id] = {
            fetchedAt: now,
            models: result.models,
            notice: result.notice,
          };
          collected.push(...result.models);
          if (result.notice) notices.push(result.notice);
        }

        const deduped = new Map<string, NormalizedModel>();
        for (const m of collected.length > 0 ? collected : PREVIEW_FALLBACK_MODELS) {
          deduped.set(`${m.providerId}:${m.id}`, m);
        }

        set({
          models: Array.from(deduped.values()),
          cache: nextCache,
          notices,
          isRefreshing: false,
        });
      },
    }),
    {
      name: "koremcp.model-hub.v2",
      partialize: (state) => ({
        providers: state.providers,
        selectedModelId: state.selectedModelId,
        recentModelIds: state.recentModelIds,
        reasoningEffort: state.reasoningEffort,
        defaultFastModelId: state.defaultFastModelId,
        defaultReasoningModelId: state.defaultReasoningModelId,
        cache: state.cache,
      }),
    },
  ),
);
