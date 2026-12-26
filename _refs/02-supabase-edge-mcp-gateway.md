# 02 — Supabase Edge MCP Gateway Pattern

- **Source:** `hono-oauth-mcp` (**MIT** license)
- **Scope:** Distilled Hono + `@modelcontextprotocol/sdk` Stateless Streamable HTTP pattern for Supabase Edge Functions (`Deno.serve`).

## 1. Platform-Agnostic Env & Path Rewriting

Supabase Edge Functions receive requests prefixed with `/<function-name>` (e.g., `/mcp-gateway/...`). Wrap the core Hono app with a thin path-stripping router before passing to `Deno.serve`:

```ts
import { Hono } from "hono";

const FUNCTION_NAME = "mcp-gateway";

export function createEdgeWrapper(app: Hono) {
  const wrapper = new Hono();
  wrapper.all("*", (c) => {
    const cleanPath =
      c.req.path.replace(new RegExp(`^/${FUNCTION_NAME}`), "") || "/";
    const url = new URL(c.req.url);
    url.pathname = cleanPath;
    const req = new Request(url.toString(), {
      method: c.req.method,
      headers: c.req.raw.headers,
      body: c.req.raw.body,
    });
    return app.fetch(req, c.env);
  });
  return wrapper;
}
```

## 2. Stateless Streamable HTTP Transport

Use `@hono/mcp` `StreamableHTTPTransport` with `McpServer` from `@modelcontextprotocol/sdk/server/mcp.js`. Connect lazily inside the handler (or instantiate per-request for strict multi-tenant workspace isolation in production):

- Endpoint: `ALL /mcp?workspace=<id>&profile=<profile>`
- CORS: reflect request `Origin`, `credentials: true` for browser/OAuth clients.
- Health route: `GET /` returning `{ status: "ok", endpoints: { mcp: "/mcp", metadata } }`.

## 3. OAuth Protected Resource Metadata (`RFC 9728`)

External MCP clients (Claude Desktop, Cursor, ChatGPT MCP) discover authorization servers via:
- `GET /.well-known/oauth-protected-resource`
- `WWW-Authenticate: Bearer realm="mcp", resource_metadata="<origin>/<fn>/.well-known/oauth-protected-resource"`

Metadata JSON shape:
```json
{
  "resource": "https://<project-ref>.supabase.co/functions/v1/mcp-gateway",
  "authorization_servers": ["https://<project-ref>.supabase.co/auth/v1"],
  "bearer_methods_supported": ["header"]
}
```

## 4. KoreMCP Dual-Auth Adaptation

1. **Internal Web App / `ai-proxy`:** `Authorization: Bearer <supabase-user-jwt>` -> validated via Supabase Auth; RLS executes as `auth.uid()`.
2. **External Scoped Clients:** `Authorization: Bearer kmcp_<prefix>_<secret>` -> SHA-256 hashed and matched against `public.mcp_access_tokens` (`revoked_at IS NULL`, `expires_at > now()`).
   - Restricts tools to `allowed_profile` (max 25 tools).
   - Strips mutating tools when `permission_mode = 'read_only'`.
3. **Approval Gate:** Every `<ns>__propose_*` tool writes a row into `public.pending_actions` (`status = 'awaiting_approval'`) and returns:
   ```json
   {
     "type": "approval_required",
     "action_id": "uuid",
     "summary": "Plain-language action summary",
     "diff_preview": {},
     "approve_hint": "Open KoreMCP Approval Center or click the Pixel Pet"
   }
   ```
4. **Audit Logging:** Append every tool call (with redacted arguments, latency, client type) to `public.tool_audit_logs`.

## 5. Exported MCP Resources
- `kore://workspace/AGENTS.md`
- `kore://workspace/USER.md`
- `kore://workspace/skills/<slug>`
- `kore://memory/recent`
