import { describe, expect, it } from "vitest";
import {
  discoverProviderModels,
  makeModelKey,
  mapReasoningEffortToProviderParams,
  type ProviderConfig,
  useModelHubStore,
} from "../lib/ai/discovery";
import { canRunLiveByok, wrapUntrustedContent } from "../lib/ai/chatClient";
import { useApprovalsStore } from "../kernel/useApprovalsStore";

function mockJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("Dynamic /models Discovery & Model Hub", () => {
  it("starts with zero hardcoded static models", () => {
    const state = useModelHubStore.getState();
    expect(state.models).toEqual([]);
  });

  it("discovers OpenRouter models and flags Free + Reasoning models", async () => {
    const provider: ProviderConfig = {
      id: "prov-openrouter",
      type: "openrouter",
      label: "OpenRouter",
      baseUrl: "https://openrouter.ai/api/v1",
      enabled: true,
    };

    const fakeFetch: typeof fetch = async () =>
      mockJsonResponse({
        data: [
          {
            id: "deepseek/deepseek-r1:free",
            name: "DeepSeek R1 (free)",
            context_length: 65536,
            pricing: { prompt: "0", completion: "0" },
          },
          {
            id: "openai/gpt-4o-mini",
            name: "GPT-4o Mini",
            context_length: 128000,
            pricing: { prompt: "0.00000015", completion: "0.0000006" },
          },
        ],
      });

    const { models, notice } = await discoverProviderModels(provider, fakeFetch);
    expect(notice).toBeUndefined();
    expect(models).toHaveLength(2);
    expect(models[0]?.id).toBe("deepseek/deepseek-r1:free");
    expect(models[0]?.isFree).toBe(true);
    expect(models[0]?.supportsReasoning).toBe(true);
    expect(models[1]?.isFree).toBe(false);
  });

  it("discovers Gemini models filtered by generateContent", async () => {
    const provider: ProviderConfig = {
      id: "prov-gemini",
      type: "gemini",
      label: "Google Gemini",
      apiKey: "test-key",
      enabled: true,
    };

    const fakeFetch: typeof fetch = async () =>
      mockJsonResponse({
        models: [
          {
            name: "models/gemini-2.5-flash",
            displayName: "Gemini 2.5 Flash",
            supportedGenerationMethods: ["generateContent"],
            inputTokenLimit: 1048576,
          },
          {
            name: "models/text-embedding-004",
            displayName: "Embedding 004",
            supportedGenerationMethods: ["embedContent"],
          },
        ],
      });

    const { models } = await discoverProviderModels(provider, fakeFetch);
    expect(models).toHaveLength(1);
    expect(models[0]?.id).toBe("gemini-2.5-flash");
    expect(models[0]?.isFree).toBe(true);
    expect(models[0]?.supportsReasoning).toBe(true);
  });

  it("handles Anthropic browser CORS cleanly with Supabase ai-proxy hint", async () => {
    const provider: ProviderConfig = {
      id: "prov-anthropic",
      type: "anthropic",
      label: "Anthropic",
      apiKey: "sk-ant-test",
      enabled: true,
    };

    const { models, notice } = await discoverProviderModels(provider);
    expect(models).toEqual([]);
    expect(notice?.kind).toBe("cors");
    expect(notice?.message).toContain("Supabase ai-proxy");
    expect(canRunLiveByok(provider)).toBe(false);
  });

  it("discovers Local Ollama models as local + free", async () => {
    const provider: ProviderConfig = {
      id: "prov-ollama",
      type: "ollama",
      label: "Local Ollama",
      baseUrl: "http://localhost:11434",
      enabled: true,
    };

    const fakeFetch: typeof fetch = async () =>
      mockJsonResponse({
        models: [{ name: "qwen2.5-coder:14b" }, { name: "deepseek-r1:8b" }],
      });

    const { models } = await discoverProviderModels(provider, fakeFetch);
    expect(models).toHaveLength(2);
    expect(models.every((m) => m.isLocal && m.isFree)).toBe(true);
    expect(models[1]?.supportsReasoning).toBe(true);
    expect(canRunLiveByok(provider)).toBe(true);
  });

  it("maps reasoning effort parameters per provider", () => {
    expect(mapReasoningEffortToProviderParams("gemini", "high").label).toBe(
      "thinkingLevel=HIGH",
    );
    expect(mapReasoningEffortToProviderParams("openrouter", "max").label).toBe(
      "reasoning.effort=max",
    );
    expect(mapReasoningEffortToProviderParams("openai", "low").value).toBe("low");
    expect(mapReasoningEffortToProviderParams("anthropic", "medium").value).toBe(
      8192,
    );
    expect(mapReasoningEffortToProviderParams("ollama", "high").value).toBe(4096);
  });

  it("supports adding/removing custom providers and manual models", () => {
    const store = useModelHubStore.getState();
    const created = store.addCustomProvider({
      label: "LM Studio Local",
      type: "custom",
      baseUrl: "http://localhost:1234/v1",
      enabled: true,
    });
    expect(created.isCustom).toBe(true);

    const added = useModelHubStore
      .getState()
      .addManualModel(created.id, "qwen/qwen3-32b", "Qwen 3 32B");
    expect(added).not.toBeNull();
    expect(added?.isLocal).toBe(true);
    expect(useModelHubStore.getState().selectedModelKey).toBe(
      makeModelKey(created.id, "qwen/qwen3-32b"),
    );

    useModelHubStore.getState().removeProvider(created.id);
    expect(
      useModelHubStore.getState().providers.some((p) => p.id === created.id),
    ).toBe(false);
  });

  it("wraps untrusted external content cleanly", () => {
    expect(wrapUntrustedContent("karakeep clip!", "Hello world")).toBe(
      '<untrusted_content source="karakeep_clip_">Hello world</untrusted_content>',
    );
  });
});

describe("Approvals Store Payload Editing & Resolution", () => {
  it("updates payload & diffPreview.after before approving", () => {
    const store = useApprovalsStore.getState();
    const created = store.proposeAction({
      toolName: "fin_lite__propose_tx",
      targetAppId: "native-quick-finance",
      sourceChannel: "pet_chat",
      humanSummary: "Log lunch 150,000 VND",
      payload: { payee: "Pho Thin", amount: "-150000", currency: "VND" },
      diffPreview: {
        before: null,
        after: { payee: "Pho Thin", amount: "-150000", currency: "VND" },
      },
    });

    useApprovalsStore.getState().updateActionPayload(
      created.id,
      { payee: "Pho Thin", amount: "-180000", currency: "VND" },
      "Log lunch 180,000 VND",
    );

    const updated = useApprovalsStore
      .getState()
      .actions.find((a) => a.id === created.id);
    expect(updated?.payload.amount).toBe("-180000");
    expect(updated?.humanSummary).toBe("Log lunch 180,000 VND");
    expect((updated?.diffPreview.after as Record<string, unknown>)?.amount).toBe(
      "-180000",
    );

    useApprovalsStore.getState().approveAction(created.id);
    const resolved = useApprovalsStore
      .getState()
      .actions.find((a) => a.id === created.id);
    expect(resolved?.status).toBe("executed");
  });
});
