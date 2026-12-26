# KoreMCP v2 — Pixel-Art AI Pet Companion & Dynamic Model Hub (`03-PET-COMPANION-AND-MODEL-HUB.md`)

## 1. Pixel-Art Retro Mascot AI Companion (`src/companion/pet/`)

### 1.1. Visual Identity & Rendering
- **Style:** Crisp **16x16 / 24x24 pixel-art retro mascot** (Codex pet / modern Tamagotchi aesthetic) rendered via inline **SVG pixel-grid sprites** or **HTML5 Canvas** with `image-rendering: pixelated` (zero external image hosting dependencies, <15 KB bundle cost, razor-sharp at 2x/3x Retina displays).
- **Presence on OS:**
  - Lives either **perched above the Floating Dock** (default) or **free-roaming/draggable** anywhere on the desktop (user toggleable; remembers position).
  - Never blocks pointer events outside its compact bounding box (`48x48px` or `64x64px`).
  - Subtle contextual speech-bubble pill (`max 60 chars`, Apple vibrancy glass) appears briefly above the pet when emitting status hints or alerts.

### 1.2. Finite State Machine (Bound Directly to Agent & OS Lifecycle)

| Pet State | Trigger Condition | Pixel Animation & Micro-Interaction |
| :--- | :--- | :--- |
| `idle` | No active AI run or pending alerts | Calm breathing bounce (2-frame loop), occasional blink or tiny tail/antenna wiggle; sleeps (`zZz`) after 10 min inactivity. |
| `observing` | User hovers over pet or switches focused OS Window | Eyes shift toward cursor/active window; subtle curious tilt. |
| `listening` | Voice-to-Action mic active | Rhythmic sound-wave pixels pulsing beside mascot. |
| `thinking` | LLM reasoning/streaming before first token | Floating pixel thought bubble (`...` or rotating pixel spark). |
| `tool_calling` | Executing MCP read/proxy tools | Energetic typing/wrench animation + tiny pill badge showing active tool namespace (e.g., `github__list_prs`, `fin__get_summary`). |
| `awaiting_approval` | `pending_actions` has unreviewed item | Gentle hopping + amber exclamation/card pixel badge; clicking mascot immediately expands the floating **Approval Card** right next to it. |
| `celebrating` | Approval confirmed, goal/habit streak hit, build green | 1.5s happy jump + tiny pixel confetti sparkles, then returns to `idle`. |
| `alert` | Build failed (`Vercel`), budget exceeded, or urgent deadline | Red/amber pixel alert indicator + click-to-inspect briefing card. |

### 1.3. Interaction Flow
- **Single Click / `Cmd+J`:** Toggles the **Command & Chat Sheet** — a sleek Apple-glass floating window anchored near the pet (expandable to a full resizable OS Window for deep sessions).
- **Right Click (Context Menu):** Quick actions: *New Session*, *Switch Tool Profile*, *Mute Proactive Bubbles*, *Dock / Free-Roam*, *Sleep/Hide Pet*.

---

## 2. Dynamic Model Picker (OpenCode-Style, Zero Hardcoding)

Modeled directly on modern multi-provider command palettes (such as OpenCode), KoreMCP **NEVER** hardcodes a static list of models.

### 2.1. Live Provider Discovery Architecture (`src/lib/ai/discovery.ts`)
When a user configures any AI provider in **System Settings -> AI Providers**, KoreMCP queries that provider's live catalog endpoint:

| Provider Type | Live Discovery Endpoint | Notes |
| :--- | :--- | :--- |
| **Google AI Studio (Gemini)** | `GET https://generativelanguage.googleapis.com/v1beta/models` | Filters `supportedGenerationMethods` containing `generateContent`; detects thinking capability. |
| **OpenRouter** | `GET https://openrouter.ai/api/v1/models` | Parses `pricing.prompt === "0"` to auto-attach **`Free`** badge; includes `Free Models Router`. |
| **OpenAI** | `GET https://api.openai.com/v1/models` | Filters chat/reasoning models (`gpt-*`, `o*`). |
| **Anthropic** | `GET https://api.anthropic.com/v1/models` | Requires `anthropic-version` header; proxied via Edge Function in Live mode. |
| **OpenCode API / Custom OpenAI-Compatible** | `GET <base_url>/models` | Works automatically with DeepSeek, Groq, Together, Fireworks, DeepInfra, OpenCode API, vLLM, LiteLLM. |
| **Local LLM (Ollama / LM Studio)** | `GET http://localhost:11434/api/tags` or `GET <local_url>/v1/models` | Auto-tags models with **`Local`** and **`Free`** badges. |

- **Caching & Refresh:** Model catalogs are cached for 10 minutes in memory + `localStorage` (or Supabase cache) with a 1-click **Refresh Models** spinner inside the popover.
- **Preview Mode CORS Handling:** In Google AI Studio Preview (no Supabase Edge proxy yet), browser-direct providers (Gemini, OpenRouter, Ollama, CORS-enabled custom endpoints) load live immediately. If a provider blocks browser CORS (e.g., direct Anthropic), the picker clearly indicates *"Connect Supabase AI Proxy for live Anthropic discovery"* and allows manual model ID entry as a fallback.

### 2.2. Command Bar & Popover UX Anatomy
Matching the exact clean ergonomics of the reference command palette:
1. **Input Composer (`Ask anything, / for commands, @ for context...`):**
   - Typing **`/`** opens the **Skills & Slash Command Popover** (`workspace_skills`: `/weekly-review`, `/monthly-close`, `/pr-audit`, `/capture`, `/briefing`).
   - Typing **`@`** opens the **OS Context Mention Popover** allowing direct attachment of: currently open OS Window state, specific Knowledge Vault notes, Projects, Finance accounts, or Contacts.
2. **Inline Action Toolbar (below input):**
   - **`+` Attachment button:** Upload receipt image (OCR), nutrition label photo, PDF, or CSV.
   - **Agent Mode Selector (`Ask | Plan | Act`):**
     - `Ask`: Strict Read-Only tools only.
     - `Plan`: Read + structured multi-step plan output (no mutations).
     - `Act`: Read + `propose_*` tools enabled (always gated by Approval Card).
   - **Active Model Trigger Pill:** Displays `<Provider> / <Model Name>` (e.g., `OpenRouter / DeepSeek V4.1 Flash Free` or `Google / Gemini 3 Flash Preview`).
   - **Active Workspace / Tool Profile Pill:** Shows current Workspace (`Personal` / `Shared`) and active Tool Profile (`daily_review`, `wealth`, `dev`, `mind`, `life`).
3. **Searchable Model Popover (Opens on Model Pill click):**
   - **Top:** Sticky search input (`Search models...`) supporting fuzzy match by model name, provider, or `free`.
   - **`Recent` Section:** Top 3–5 recently used models across all providers, each row showing: Provider glyph, Model display name, subtle provider sub-label, and crisp **`Free`** badge when zero-cost.
   - **Grouped Provider Sections:** Alphabetical/configured groups (`Google`, `OpenRouter`, `OpenCode API`, `Anthropic`, `OpenAI`, `Local Ollama`, etc.).
   - **Bottom Segmented Footer — Reasoning Effort:** Segmented control (`Low | Medium | High | Max`) dynamically shown for thinking/reasoning-capable models and mapped to the provider's native parameter (`thinkingConfig.thinkingLevel` for Gemini, `reasoning.effort` for OpenAI/OpenRouter, `thinking.budget_tokens` for Anthropic).

### 2.3. Two-Slot Background Defaults
Separately from the user's interactive model selection in the picker, Workspace Settings lets the user pin:
- **`Default Fast Model`** (used automatically for Quick Capture classification, OCR extraction, rolling chat summaries, and `pg_cron` briefings).
- **`Default Reasoning Model`** (default pre-selected when opening a fresh deep-analysis chat session).
