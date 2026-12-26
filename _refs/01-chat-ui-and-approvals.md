# 01 — Chat UI, Tool Profiles & Manual Approvals

- **Source:** `better-chatbot` (**MIT** license)
- **Scope:** Distilled architectural patterns for KoreMCP's Floating Command/Chat Sheet, Dynamic Model Hub metadata, `@` mentions, and Human-in-the-Loop Approval Cards.

## 1. Chat Session & Message Shape

Separate **thread metadata** from **message parts** and **execution metadata** so streaming updates never mutate unrelated state:

```ts
export type AgentRunMode = "ask" | "plan" | "act";

export type RunStatus =
  | "queued"
  | "running"
  | "completed"
  | "failed"
  | "timed_out"
  | "cancelled"
  | "incomplete"; // hit output-token limit or content filter

export interface ChatModelRef {
  providerId: string;
  providerLabel: string;
  modelId: string;
  displayName: string;
  reasoningEffort?: "low" | "medium" | "high" | "max";
}

export interface ChatMessageMetadata {
  model?: ChatModelRef;
  mode?: AgentRunMode;
  toolProfile?: string;
  toolCount?: number;
  runStatus?: RunStatus;
  switchedFrom?: string; // "provider/model" if changed mid-thread (prompt cache awareness)
  blocked?: { source: string; reason: string };
  citations?: Array<{
    appId: string;
    label: string;
    refId: string;
    excerpt?: string;
  }>;
  pendingActionId?: string;
  latencyMs?: number;
}
```

### Key UX Pattern: Model Switch Awareness
Recording `switchedFrom` when a user switches models mid-conversation surfaces prompt-cache resets and helps debug quality changes without hiding the model picker.

## 2. Dynamic Model Metadata & Badges

Model pricing must be represented as **nullable strings** (never IEEE-754 floats) or exact minor-unit decimals when comparing prices:

```ts
export interface NormalizedModel {
  id: string;
  name: string;
  provider: string;       // e.g., "Google", "OpenRouter", "Ollama"
  providerId: string;     // matches user_ai_providers.id
  isFree: boolean;        // derived from pricing.prompt === "0" or local model
  isLocal: boolean;       // Ollama / LM Studio / localhost endpoint
  supportsReasoning: boolean;
  contextWindow?: number;
  inputPriceUsd?: string | null;
  outputPriceUsd?: string | null;
  badges?: Array<"Free" | "Local" | "Thinking" | "Speed" | "Preview">;
}
```

## 3. Typed `@` Context Mentions & `/` Skills

Use a discriminated union for composer mentions attached to a prompt:

```ts
export type ComposerMention =
  | { type: "window"; appId: string; title: string; summary?: string }
  | { type: "note"; noteId: string; title: string; path: string }
  | { type: "account"; accountId: string; name: string; currency: string }
  | { type: "pr"; repo: string; number: number; title: string }
  | { type: "mcpTool"; namespace: string; name: string; description?: string }
  | { type: "skill"; slug: string; title: string };
```

## 4. Human-in-the-Loop Manual Approval UX

In KoreMCP, **mutating tools never execute directly** — `Ask` allows read-only tools, `Plan` returns a structured step plan, and `Act` invokes `<ns>__propose_*` which creates a `pending_actions` row.

### Approval Card Lifecycle
1. `awaiting_approval` — Amber accent pill, Pixel Pet enters `awaiting_approval` state, shows:
   - `humanSummary` (plain-language sentence)
   - `targetAppId` & `toolName` badge (e.g., `actual__propose_tx`)
   - Collapsible `diffPreview` (`before` -> `after` JSON)
   - Inline **Approve & Execute** (primary sapphire button) and **Reject** (secondary ghost button)
2. `approved` -> `executed` — Optimistic transition, immutable `tool_audit_logs` record, Pixel Pet plays `celebrating` (1.5s) then returns to `idle`.
3. `rejected` — Reason optionally captured, logged to audit trail, Pet returns to `idle`.
4. `failed` / `expired` — Retry or dismiss affordance, Pet briefly shows `alert`.

### Prompt Injection Guardrail
Wrap any untrusted external payload rendered into model context or approval previews with:
```xml
<untrusted_content source="github|karakeep|gmail|ocr">...</untrusted_content>
```

## 5. GenUI Card Layout Pattern
- Use Apple HIG vibrancy cards (`rounded-xl`, hairline border, `tabular-nums` for amounts/counts).
- Always pair executive summary KPIs with a deep-link action (`kore:open-app`) back to the owning OS Window.
- Provide deterministic fallback rendering when streaming is interrupted (`runStatus === "incomplete"`).
