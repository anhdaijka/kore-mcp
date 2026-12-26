# KoreMCP — Google AI Studio Orientation Guide (`AI_STUDIO_GUIDE.md`)

> **READ FIRST INSIDE GOOGLE AI STUDIO:** This repository is a **Vite + React 19 + TypeScript Web OS SPA** designed to run Live Preview cleanly inside Google AI Studio while staying synced to GitHub for local Supabase/Docker execution.

## 1. Repository Boundaries
- `src/` — **Primary editable zone.** Contains the OS Kernel (`src/kernel/`), Apple HIG Desktop/Mobile Shell (`src/shell/`), Pixel Pet Companion & Dynamic Model Picker (`src/companion/`), Native Mini-Apps (`src/apps/native/`), Satellite App Native Windows (`src/apps/satellites/`), and Mock/Live Connectors (`src/lib/connectors/`).
- `_refs/` — **READ-ONLY distilled reference patterns & API contracts** generated from upstream OSS repos. Read relevant files when implementing UI patterns or satellite adapters; NEVER import code directly from `_refs/`.
- `docs/` — Master specifications (`docs/00-CONTEXT-MAP.md` lists which file to read for any feature).
- `supabase/` & `infra/` — Excluded from Vite/TypeScript web builds. You may edit SQL/Edge Function/Docker files when asked, but do NOT attempt to execute Deno, Supabase CLI, or Docker inside AI Studio.

## 2. Rules for Keeping Live Preview Green
1. **Never break Mock Mode:** Every satellite connector (`Actual`, `Ghostfolio`, `Monica`, `Karakeep`, `Ryot`, `Paperless`, `GitHub`, `Vercel`, `Google`, `Spotify`) reads from `useConnectorMode()`. When Supabase or live URLs are unset, return deterministic, realistic mock data so every OS Window renders beautifully in preview.
2. **Dual-Mode AI Provider Keys:**
   - When `VITE_SUPABASE_URL` is unset (**Preview Mode**), store user-entered provider keys (Gemini, OpenRouter, OpenAI, Anthropic, OpenCode API, custom OpenAI-compatible) in browser `localStorage` and fetch live model lists via `/models` (falling back to curated demo list only if CORS blocks a specific browser-direct endpoint, with an inline tooltip explaining why).
   - When Supabase is connected (**Production Mode**), route all `/models` discovery and chat streams through `supabase/functions/ai-proxy` using Supabase Vault secrets.
3. **Never Hardcode Models:** The Dynamic Model Picker MUST populate from live provider discovery + `Recent` history + search filter + `Low | Medium | High | Max` reasoning selector.
4. **Apple Design Standard (HIG) + Pixel Pet Contrast:**
   - Keep windows, Menu Bar, Dock, and Spotlight ultra-clean Apple HIG (translucent vibrancy, `1px` hairlines, SF Pro/Inter, `tabular-nums`, smooth spring transitions, minimalist dark sapphire default + light mode).
   - Render the AI Companion as a crisp **pixel-art retro mascot** (`image-rendering: pixelated`) with expressive animations (`idle`, `thinking`, `tool_calling`, `awaiting_approval`, `celebrating`, `alert`) floating cleanly on desktop/dock.
5. **Approval Gate UX:** Any AI write action (`*_propose_*`) MUST trigger the pet's `awaiting_approval` animation and open an Apple-style **Approval Card** (`Approve | Edit | Reject`) before mutating state.
6. **Zero `any` & Clean Builds:** Run strict TypeScript patterns and avoid Node-only polyfills inside `src/`.
