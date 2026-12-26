# KoreMCP v2 — Root Agent Constitution (`AGENTS.md`)

> **MANDATORY FIRST READ:** Every AI agent (Antigravity at local, Google AI Studio on GitHub-linked web preview, Claude Code, Cursor) MUST obey these architectural invariants.

## 1. Product Identity & Paradigm
- **Name:** `KoreMCP`
- **Paradigm:** **Composable Headless Personal Web OS (Single Page Application)** built to **Apple Design Standard (HIG)**, acting as an intelligent **Hub-and-Spoke** orchestrator over lightweight Native Mini-Apps and external self-hosted/cloud Satellite Apps.
- **Locked Technical Decisions (v2.0):**
  1. **Frontend SPA:** `Vite + React 19 + TypeScript (strict: true) + Tailwind CSS + Zustand` (OS Kernel & Window Manager). Single-app layout at repository root (`src/`) for instant Google AI Studio Live Preview compatibility.
  2. **Backend & Unified MCP Gateway:** **Supabase-First** — PostgreSQL 16+ (Auth, strict RLS, `pgvector`, `pg_trgm`, Supabase Vault, Storage, `pg_cron`) + **Supabase Edge Functions** (Deno + Hono + `@modelcontextprotocol/sdk`, Stateless Streamable HTTP) serving both Unified MCP Gateway and AI Provider Proxy.
  3. **AI Companion UX:** Interactive **Pixel-Art / Cute Retro Mascot Pet** (Codex/Tamagotchi-inspired) living on the OS Desktop/Dock with expressive FSM animations tied to live Agent states, opening a floating Spotlight/Command Chat Sheet on interaction.
  4. **Dynamic Model Picker (Zero Hardcoding):** Live `/models` discovery across configured AI providers (Gemini, OpenRouter, OpenAI, Anthropic, OpenCode API, Ollama, LM Studio, custom OpenAI-compatible) with Search, `Recent`, provider grouping, `Free` badges, `Reasoning Effort` (`Low | Medium | High | Max`), `/` Skills, and `@` OS Context mentions.
  5. **Satellite App Presentation:** Every external app renders inside a **Native OS Window** styled strictly to Apple HIG (consuming Satellite APIs/MCPs via Mock/Live adapters) plus an **"Open Original App"** external-tab button for deep workflows. No fragile `iframe` embedding required.
  6. **Dual Key Storage Mode:**
     - **Preview / Local Demo Mode** (no Supabase env configured): Ephemeral API keys stored in browser `localStorage` with a clear preview-mode banner so Dynamic Model Picker & Chat work immediately inside Google AI Studio.
     - **Production / Connected Mode** (Supabase configured): All BYOK API keys and 3rd-party OAuth/PAT secrets encrypted in **Supabase Vault** (`vault.secrets`) and accessed strictly via Edge Functions.

## 2. Context-Loading Protocol
Never load all docs simultaneously:
1. Read `AGENTS.md` (this file).
2. Read `LOCAL_AGENT_BOOTSTRAP.md` (if running on local Antigravity) OR `AI_STUDIO_GUIDE.md` (if running inside Google AI Studio).
3. Consult `docs/00-CONTEXT-MAP.md` and load ONLY the 2–4 files relevant to the current task.

## 3. Non-Negotiable Invariants

### 3.1. License Firewall (MIT vs. AGPL/GPL)
- **MIT / Apache-2.0 Upstream Repos** (`better-chatbot`, `hono-oauth-mcp`, `actual`, `ts-fsrs`, `mealie`, `outline`): Allowed to install via npm or distill architectural patterns/interfaces into `_refs/`.
- **AGPL-3.0 / GPL Upstream Repos** (`ghostfolio`, `monica`, `karakeep`, `sure`, `firefly-iii`, `paperless-ngx`, `homebox`, `ryot`, `wger`, `plane`, `vikunja`): **STRICT CONTRACT-ONLY BOUNDARY.** NEVER copy or adapt source code into `src/`. Interact exclusively as separate external processes (Docker images in `infra/docker-compose.yml`) via their public REST/GraphQL/MCP contracts.

### 3.2. Google AI Studio Sandbox Compatibility
- Repository size excluding `node_modules` and `.git` MUST remain **under 5 MB**.
- `tsconfig.json` and `vite.config.ts` MUST exclude `_refs/`, `supabase/`, and `infra/` so web builds stay clean and fast.
- Every Satellite Connector MUST implement both `mock` and `live` adapters (`src/lib/connectors/`), defaulting gracefully to realistic `mock` data when live endpoints or Supabase env vars are absent.

### 3.3. Zero-Trust Multi-Workspace RLS
- Every Supabase domain table MUST include `workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE`, `created_by UUID NOT NULL`, and enable RLS in the creating migration.
- NEVER query `workspace_members` recursively inside an RLS policy; always use `SECURITY DEFINER` helper `public.has_workspace_role(p_workspace_id, p_min_role)` with `SET search_path = public`.

### 3.4. Human-in-the-Loop Approval Gate
- Read tools (`<ns>__get_*`, `<ns>__list_*`, `<ns>__search_*`, `<ns>__query_*`) execute immediately under user RLS.
- Mutating tools (`<ns>__propose_*`) NEVER write directly to domain tables or external satellite APIs. They queue a proposal in `pending_actions` (`awaiting_approval`) and surface an **Approval Card** (with the Pixel Pet entering `awaiting_approval` state). Execution occurs only after explicit user confirmation and logs immutably to `tool_audit_logs`.

### 3.5. Data Integrity, Prompt Injection & ToS Compliance
- Financial math MUST use exact `NUMERIC(18,6)` / `decimal.js` (never IEEE-754 float totals). Missing market quotes return `null` + `as_of_timestamp`, never `0`.
- All external untrusted text (web clips, Gmail, GitHub issues/PRs, OCR text) MUST be wrapped in `<untrusted_content source="...">...</untrusted_content>` before entering LLM context.
- NEVER automate/scrape consumer AI web sessions (ChatGPT Plus, Claude Pro, Google AI Pro). Consumer subscriptions connect strictly via external MCP clients to `mcp-gateway`.
- Non-fiduciary disclaimers on investment/scenario outputs; non-medical disclaimers on health/biomarker outputs.

## 4. Verification Loop
Before completing any task, verify all applicable commands pass:
1. `pnpm typecheck`
2. `pnpm lint`
3. `pnpm test:unit`
4. `pnpm build` (must succeed cleanly with zero warnings breaking AI Studio preview)
5. When modifying Supabase files locally: `supabase test db` (`pgTAP` RLS suite) and `pnpm test:mcp`
