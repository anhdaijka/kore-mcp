# KoreMCP — Distilled Reference Index (`_refs/README.md`)

> Compact, license-safe reference contracts distilled from `../_raw_upstream/` for local Antigravity and Google AI Studio agents. Every file is strictly **< 35 KB**.

| File | Upstream Source | License | Boundary | When to Read |
| :--- | :--- | :--- | :--- | :--- |
| [`01-chat-ui-and-approvals.md`](./01-chat-ui-and-approvals.md) | `better-chatbot` | **MIT** | Pattern distillation | Building Command/Chat Sheet, tool profiles, `@` mentions, Approval Cards, and GenUI cards (Phase 1). |
| [`02-supabase-edge-mcp-gateway.md`](./02-supabase-edge-mcp-gateway.md) | `hono-oauth-mcp` | **MIT** | Pattern distillation | Building `supabase/functions/mcp-gateway`, Stateless Streamable HTTP, dual auth, and OAuth metadata (Phase 2). |
| [`03-ledger-math-patterns.md`](./03-ledger-math-patterns.md) | `actual` | **MIT** | Pattern distillation | Implementing exact decimal math, envelope budgets, rollover, and transaction dedupe hashes (Phase 3). |
| [`04-satellite-api-contracts.md`](./04-satellite-api-contracts.md) | `ghostfolio`, `karakeep`, `monica` | **AGPL-3.0** | **CONTRACT-ONLY (Zero source code copied)** | Implementing mock/live connectors, DTOs, auth headers, and Docker env vars for Tier-1/2 satellites (Phase 3–4). |

## License Firewall Guarantee
- **MIT sources (`better-chatbot`, `hono-oauth-mcp`, `actual`):** Architectural patterns and type concepts only.
- **AGPL-3.0 sources (`ghostfolio`, `karakeep`, `monica`):** Public HTTP/MCP endpoint paths, auth header conventions, Docker env var names, clean-room TypeScript DTOs, and deterministic mock fixtures. **Zero AGPL/GPL source code is present anywhere in this repository.**
- Excluded from `tsconfig.json` and `vite.config.ts` so web builds stay fast and clean.
