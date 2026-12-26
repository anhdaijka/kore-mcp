// KoreMCP v2 — Unified MCP Gateway (Supabase Edge Function Starter)
// Pattern distilled from MIT `hono-oauth-mcp`: Hono + @modelcontextprotocol/sdk
// Stateless Streamable HTTP with dual-auth (Supabase JWT / scoped kmcp_* token)
// and Human-in-the-Loop approval gate for all mutating `propose_*` tools.

import { Hono } from "npm:hono@^4.7.0";
import { cors } from "npm:hono@^4.7.0/cors";
import { StreamableHTTPTransport } from "npm:@hono/mcp@^0.1.0";
import { McpServer } from "npm:@modelcontextprotocol/sdk@^1.10.0/server/mcp.js";
import { z } from "npm:zod@^3.24.2";

const FUNCTION_NAME = "mcp-gateway";
const MAX_TOOLS_PER_SESSION = 25;

interface GatewayAuthContext {
  authType: "supabase_jwt" | "mcp_token";
  workspaceId: string;
  profile: string;
  permissionMode: "read_only" | "propose_write";
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function resolveAuth(req: Request): Promise<GatewayAuthContext | null> {
  const authHeader = req.headers.get("authorization") ?? "";
  if (!authHeader.startsWith("Bearer ")) return null;

  const token = authHeader.slice(7).trim();
  if (!token) return null;

  const url = new URL(req.url);
  const workspaceId = url.searchParams.get("workspace") ?? "personal";
  const profile = url.searchParams.get("profile") ?? "daily_review";

  if (token.startsWith("kmcp_")) {
    // Production: lookup SHA-256 hash in public.mcp_access_tokens (revoked_at IS NULL)
    const _tokenHash = await sha256Hex(token);
    return {
      authType: "mcp_token",
      workspaceId,
      profile,
      permissionMode: "read_only",
    };
  }

  // Production: verify Supabase JWT via supabase.auth.getUser(token)
  return {
    authType: "supabase_jwt",
    workspaceId,
    profile,
    permissionMode: "propose_write",
  };
}

function buildScopedServer(auth: GatewayAuthContext): McpServer {
  const server = new McpServer({
    name: "koremcp-unified-gateway",
    version: "2.0.0",
  });

  // Read-only Core tool (executes under user RLS)
  server.registerTool(
    "core__get_workspace_summary",
    {
      title: "Get Workspace Summary",
      description: `Read summary for workspace ${auth.workspaceId} (profile: ${auth.profile}, cap <= ${MAX_TOOLS_PER_SESSION} tools).`,
      inputSchema: {
        includePendingApprovals: z.boolean().optional(),
      },
    },
    ({ includePendingApprovals }) => ({
      content: [
        {
          type: "text",
          text: JSON.stringify({
            workspaceId: auth.workspaceId,
            profile: auth.profile,
            permissionMode: auth.permissionMode,
            includePendingApprovals: Boolean(includePendingApprovals),
            note: "Connect Supabase client with SUPABASE_URL + SUPABASE_ANON_KEY for live queries.",
          }),
        },
      ],
    }),
  );

  // Mutating tool strictly gated by Human-in-the-Loop Approval Queue
  if (auth.permissionMode === "propose_write") {
    server.registerTool(
      "actual__propose_tx",
      {
        title: "Propose Actual Budget Transaction",
        description: "Queue a transaction proposal in pending_actions for explicit user approval.",
        inputSchema: {
          account: z.string(),
          payee: z.string(),
          amount: z.string().describe("Exact decimal string (never float)"),
          category: z.string(),
          memo: z.string().optional(),
        },
      },
      (payload) => ({
        content: [
          {
            type: "text",
            text: JSON.stringify({
              type: "approval_required",
              action_id: crypto.randomUUID(),
              tool_name: "actual__propose_tx",
              summary: `Add ${payload.amount} transaction for ${payload.payee} (${payload.category})`,
              diff_preview: { before: null, after: payload },
              approve_hint: "Open KoreMCP Approval Center or click the Pixel Pet.",
            }),
          },
        ],
      }),
    );
  }

  return server;
}

const app = new Hono();
app.use("*", cors({ origin: (origin) => origin || "*", credentials: true }));

app.get("/", (c) =>
  c.json({
    status: "ok",
    service: "KoreMCP Unified MCP Gateway",
    version: "2.0.0",
    endpoints: {
      mcp: "/mcp?workspace=<id>&profile=<profile>",
      oauthMetadata: "/.well-known/oauth-protected-resource",
    },
  }),
);

app.get("/.well-known/oauth-protected-resource", (c) => {
  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const origin = supabaseUrl ? new URL(supabaseUrl).origin : new URL(c.req.url).origin;
  return c.json({
    resource: `${origin}/functions/v1/${FUNCTION_NAME}`,
    authorization_servers: [`${origin}/auth/v1`],
    bearer_methods_supported: ["header"],
  });
});

app.all("/mcp", async (c) => {
  const auth = await resolveAuth(c.req.raw);
  if (!auth) {
    const origin = new URL(c.req.url).origin;
    return c.json(
      { error: "Unauthorized" },
      401,
      {
        "WWW-Authenticate": `Bearer realm="mcp", resource_metadata="${origin}/functions/v1/${FUNCTION_NAME}/.well-known/oauth-protected-resource"`,
      },
    );
  }

  const server = buildScopedServer(auth);
  const transport = new StreamableHTTPTransport();
  await server.connect(transport);
  return transport.handleRequest(c);
});

// Strip Supabase Edge Function path prefix (/mcp-gateway)
const wrapper = new Hono();
wrapper.all("*", (c) => {
  const cleanPath = c.req.path.replace(new RegExp(`^/${FUNCTION_NAME}`), "") || "/";
  const url = new URL(c.req.url);
  url.pathname = cleanPath;
  const req = new Request(url.toString(), {
    method: c.req.method,
    headers: c.req.raw.headers,
    body: c.req.raw.body,
  });
  return app.fetch(req, c.env);
});

Deno.serve(wrapper.fetch);
