# Phase 1 — Pixel-Art Pet Companion, Dynamic `/models` Hub & Approval UX

- **Environment:** Google AI Studio Build Mode (or Local Antigravity)
- **Goal:** Deliver the signature interactive Pixel-Art Retro Pet Companion and OpenCode-style Dynamic Model Picker working end-to-end in Preview Mode (`localStorage` BYOK + live `/models`).

## Checklist
1. **Pixel Pet Component (`src/companion/pet/`):**
   - Crisp pixel-art SVG/Canvas mascot (`image-rendering: pixelated`) supporting all 8 FSM states (`idle`, `observing`, `listening`, `thinking`, `tool_calling`, `awaiting_approval`, `celebrating`, `alert`).
   - Docked and draggable free-roam modes + compact glass speech bubble + right-click quick menu.
2. **Dynamic Model Discovery (`src/lib/ai/discovery.ts`):**
   - Live `/models` fetcher for Gemini, OpenRouter, OpenAI, Custom OpenAI-compatible (OpenCode API, DeepSeek, Groq), and Local Ollama.
   - Normalized model catalog (`id`, `name`, `provider`, `isFree`, `supportsReasoning`), `Recent` history tracker, 10-minute cache + Refresh button.
3. **OpenCode-Style Command & Chat Sheet (`src/companion/chat/`):**
   - Searchable Model Picker popover (`Search models`, `Recent`, Provider groups, `Free` badges, bottom segmented `Low | Medium | High | Max` Reasoning Effort selector).
   - Mode toggle (`Ask | Plan | Act`), `/` Skills command autocomplete, `@` OS Context attachment (active window, notes, accounts).
   - Preview Mode Provider Settings panel saving keys to `localStorage` with explicit Preview security banner.
4. **Generative UI & Approval Card Pipeline:**
   - Apple-styled `ApprovalCard` (`Approve | Edit | Reject`), `MetricCard`, `DataTable`, `InteractiveChart`, `CitationBadge`.
   - Mock write tool (`core__propose_memory_fact` & `fin_lite__propose_tx`) triggering Pet `awaiting_approval` state -> Approval Card -> state update -> Pet `celebrating` animation.

## Verification Gate
- [ ] Entering a valid Gemini or OpenRouter key in Preview Mode dynamically loads real live models without hardcoded arrays.
- [ ] Switching `Low | Medium | High | Max` passes the mapped reasoning parameter in request payloads.
- [ ] Triggering any `propose_*` tool transitions Pet FSM cleanly through `thinking -> tool_calling -> awaiting_approval -> celebrating`.
