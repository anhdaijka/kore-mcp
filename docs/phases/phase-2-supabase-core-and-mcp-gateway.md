# Phase 2 — Supabase Core Kernel, Vault AI Proxy & Unified MCP Gateway

- **Environment:** Local Antigravity (Supabase CLI + `pgTAP`)
- **Goal:** Upgrade KoreMCP from Preview Mode to hardened Zero-Trust Production Mode with encrypted Vault secrets and External MCP Client support (Claude Desktop/Code, Cursor, ChatGPT).

## Checklist
1. Implement `supabase/migrations/0001_core.sql` (Core ~14 tables, `has_workspace_role()`, Private/Shared RLS, signup trigger) + `supabase/tests/0001_core_rls.test.sql` (`pgTAP`).
2. Implement `supabase/functions/ai-proxy`: Vault-backed `/models` discovery (zero CORS issues for Anthropic/OpenAI/Gemini/OpenRouter/OpenCode) and multi-provider streaming chat.
3. Implement `supabase/functions/mcp-gateway`: Hono + `@modelcontextprotocol/sdk` Stateless Streamable HTTP, dual auth (User JWT + hashed `kmcp_*` Scoped Tokens), Scoped Tool Profiles (`<= 25` tools), `<ns>__*` namespacing, `read_only` lock enforcement, `pending_actions` approval gate, immutable `tool_audit_logs`, and MCP Resources (`kore://workspace/AGENTS.md`, `USER.md`, `SKILLS`).
4. Wire `apps/web` `useConnectorMode` to auto-switch from `localStorage` Preview Mode to Supabase Auth + Vault Edge Proxy when `VITE_SUPABASE_URL` is configured.
5. Build System Settings -> **MCP Tokens** UI generating 1-click config JSON snippets for Claude Desktop, Claude Code, and Cursor.

## Verification Gate
- [ ] `supabase db reset && supabase test db` passes 100% RLS assertions across Private & Shared roles.
- [ ] `pnpm test:mcp` verifies token expiry/revocation, `read_only` write rejection, profile filtering, and `propose_*` approval queuing.
- [ ] External client (Claude Code / Cursor / MCP Inspector) connects to `mcp-gateway` and reads `kore://workspace/AGENTS.md`.
