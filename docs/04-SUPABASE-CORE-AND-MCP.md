# KoreMCP v2 — Lean Supabase Core & Unified MCP Gateway (`04-SUPABASE-CORE-AND-MCP.md`)

Because heavy vertical data lives inside Satellite Apps (Actual Budget, Ghostfolio, Monica, Karakeep, Paperless-ngx, Ryot, etc.), KoreMCP's Supabase database stays **razor-lean (~10 Core Kernel tables + lightweight Native Mini-App tables)**.

## 1. Core Kernel Schema (`supabase/migrations/0001_core.sql`)

### 1.1. Non-Recursive RLS Security Helper (Mandatory on All Tables)
```sql
CREATE TYPE public.workspace_type AS ENUM ('personal', 'shared');
CREATE TYPE public.workspace_role AS ENUM ('owner', 'editor', 'viewer');

CREATE OR REPLACE FUNCTION public.has_workspace_role(
  p_workspace_id UUID,
  p_min_role public.workspace_role DEFAULT 'viewer'
) RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.workspace_members wm
    WHERE wm.workspace_id = p_workspace_id
      AND wm.user_id = auth.uid()
      AND (CASE wm.role WHEN 'owner' THEN 3 WHEN 'editor' THEN 2 ELSE 1 END)
          >= (CASE p_min_role WHEN 'owner' THEN 3 WHEN 'editor' THEN 2 ELSE 1 END)
  );
$$;
```

### 1.2. The ~10 Core Kernel Tables
1. `profiles (id PK FK auth.users, display_name, avatar_url, timezone, locale, created_at)`
2. `workspaces (id, name, slug UNIQUE, type workspace_type, owner_id, created_at)` + signup trigger auto-creating 1 `personal` workspace.
3. `workspace_members (workspace_id, user_id, role workspace_role, joined_at, PK(workspace_id, user_id))`
4. `workspace_configs (workspace_id PK, os_config JSONB, mcp_registry JSONB, agents_md TEXT, user_md TEXT, dock_layout JSONB, updated_at)`
5. `workspace_skills (id, workspace_id, slug, title, trigger_hint, markdown_body, is_enabled, UNIQUE(workspace_id, slug))`
6. `user_ai_providers (id, user_id FK auth.users, provider_type TEXT, label TEXT, base_url TEXT NULL, vault_secret_id UUID NULL, key_last4 TEXT NULL, cached_models JSONB, models_cached_at TIMESTAMPTZ, is_enabled BOOLEAN)` — strict `user_id = auth.uid()` RLS.
7. `mcp_access_tokens (id, workspace_id, user_id, name, token_hash UNIQUE, token_prefix, allowed_profile, permission_mode CHECK IN ('read_only','propose_write'), expires_at, last_used_at, revoked_at)`
8. `mcp_server_connections (id, workspace_id, namespace, display_name, transport CHECK IN ('remote_http','rest_wrapper','bridge_http'), endpoint_url, original_app_url, vault_secret_id NULL, default_read_only BOOLEAN DEFAULT true, cached_tools JSONB, tools_cached_at, is_enabled, UNIQUE(workspace_id, namespace))`
9. `capture_inbox (id, workspace_id, source_channel, raw_text, media_storage_path, parsed_intent JSONB, status CHECK IN ('new','triaged','archived'), created_by, created_at)`
10. `pending_actions (id, workspace_id, requested_by, source_channel, tool_name, target_app_id, payload JSONB, human_summary, diff_preview JSONB, status CHECK IN ('awaiting_approval','approved','rejected','executed','failed','expired'), reviewed_by, reviewed_at, execution_result JSONB, expires_at, created_at)`
11. `tool_audit_logs (id, workspace_id, actor_user_id, client_type, mcp_token_id, tool_name, arguments_redacted JSONB, status, latency_ms, pending_action_id, created_at)` — append-only RLS (`UPDATE`/`DELETE` denied).
12. `memory_facts (id, workspace_id, category, fact_text, confidence NUMERIC(3,2), embedding vector(1536), fts tsvector, status CHECK IN ('proposed','active','superseded'), created_by, created_at)`
13. `entity_links (id, workspace_id, source_app TEXT, source_type TEXT, source_ref TEXT, target_app TEXT, target_type TEXT, target_ref TEXT, relation TEXT, metadata JSONB, created_by, created_at)` — links native UUIDs AND external satellite IDs (e.g., `github:owner/repo#42` <-> `actual:tx_918` <-> `monica:contact_12`).
14. `chat_sessions` & `chat_messages` (scoped per workspace with `active_profile`, `model_id`, `reasoning_effort`, `rolling_summary`).

*(Lightweight Native Mini-App tables live in `0002_native_mini_apps.sql` — see `docs/05-NATIVE-MINI-APPS.md`.)*

---

## 2. Supabase Edge Functions Architecture

### 2.1. `supabase/functions/ai-proxy` (Live `/models` & Chat Streaming)
- Authenticates user via Supabase JWT.
- `GET /ai-proxy/models?provider_id=...&refresh=true`: Decrypts provider key from **Supabase Vault**, calls live provider `/models` endpoint server-side (solving browser CORS), normalizes into `NormalizedModel[]` (`id`, `name`, `provider`, `isFree`, `supportsReasoning`, `contextWindow`), caches in `user_ai_providers.cached_models`.
- `POST /ai-proxy/chat`: Composes 4-Layer Memory prompt (`AGENTS.md` -> `USER.md` -> matched `SKILL` -> rolling summary), binds scoped tools from `mcp-gateway`, streams response using user's selected `(provider_id, model_id, reasoning_effort)`.

### 2.2. `supabase/functions/mcp-gateway` (Unified MCP Gateway)
- **Runtime:** Deno + Hono + `@modelcontextprotocol/sdk` (**Stateless Streamable HTTP**).
- **Endpoint:** `https://<project-ref>.functions.supabase.co/mcp-gateway?workspace=<id>&profile=<profile>`
- **Dual Auth:**
  - Web App (`ai-proxy` / built-in Pet): Supabase User JWT.
  - External AI Subscriptions (Claude Desktop, Claude Code, Cursor, ChatGPT MCP): Scoped `kmcp_*` token (SHA-256 verified against `mcp_access_tokens`).
- **Tool Resolution (`tools/list`):**
  - Aggregates: Internal Core & Native Mini-App tools + Remote HTTP MCP Proxies (`GitHub`, `Vercel`, `Supabase Ext`, `Ghostfolio`, `Monica`) + Built-in REST/GraphQL Wrappers (`Actual`, `Karakeep`, `Paperless`, `Homebox`, `Ryot`, `Mealie`, `Google Calendar`, `Gmail`, `Spotify`) + Optional `stdio` Bridge (`apps/mcp-bridge`).
  - Applies strict namespace prefixing (`<ns>__*`), intersects active **Scoped Tool Profile** (keeping active tool count `<= 25`), strips `mutates: true` tools when token is `read_only` or mode is `Ask`.
- **Approval Enforcement:** Every mutating tool (`<ns>__propose_*`) writes to `pending_actions` and returns `{ type: "approval_required", action_id, summary, diff_preview, approve_url }`. Never mutates Postgres or external Satellite APIs directly.
- **MCP Resources Exported:** `kore://workspace/AGENTS.md`, `kore://workspace/USER.md`, `kore://workspace/skills/<slug>`, `kore://memory/recent`.
