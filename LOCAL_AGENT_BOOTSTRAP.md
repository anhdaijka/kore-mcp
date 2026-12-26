# KoreMCP — Local Agent Bootstrap Protocol (`LOCAL_AGENT_BOOTSTRAP.md`)

> **Target Agent:** Local coding agent (Antigravity, Claude Code, Cursor) running on the developer's machine with access to `../_raw_upstream/` and `./kore-mcp/`.

## Purpose
Prepare a clean, lightweight, Google-AI-Studio-ready GitHub repository (`./kore-mcp`) by distilling selected upstream open-source repos into compact `_refs/` contract files, scaffolding the Vite + React 19 Web OS SPA with Mock/Live adapters, and verifying build + size + license compliance before `git push`.

## Directory Layout Expected at Local
```text
workspace-kore/
├── _raw_upstream/          # READ-ONLY cloned upstream repos (NEVER committed to kore-mcp)
└── kore-mcp/               # Target Git repository linked to GitHub & Google AI Studio
    ├── AGENTS.md
    ├── LOCAL_AGENT_BOOTSTRAP.md
    ├── AI_STUDIO_GUIDE.md
    ├── docs/
    └── templates/
```

## Strict Execution Steps

### Step 1 — Audit & Plan (Approval Gate)
1. List all directories present inside `../_raw_upstream/`.
2. Classify each directory by License:
   - **MIT / Apache-2.0:** Allowed for architecture/pattern distillation (`better-chatbot`, `hono-oauth-mcp`, `actual`, `mealie`, `outline`).
   - **AGPL / GPL:** Strict API/MCP contract & Docker env extraction ONLY (`ghostfolio`, `monica`, `karakeep`, `sure`, `firefly-iii`, `paperless-ngx`, `homebox`, `ryot`, `wger`, `plane`, `vikunja`).
3. Present a concise plan listing exact files to generate in `_refs/`, npm packages to install, and scaffold files to create. Wait for developer confirmation.

### Step 2 — Distill `_raw_upstream/` into `./kore-mcp/_refs/`
- Keep every generated file in `_refs/` under **35 KB** (clean Markdown + TypeScript interfaces/DTOs + realistic mock JSON fixtures).
- Generate ONLY for upstream repos actually present in `_raw_upstream/`:
  - `_refs/01-chat-ui-and-approvals.md` (from `better-chatbot`: chat state, tool presets, manual approval UX, GenUI card layout).
  - `_refs/02-supabase-edge-mcp-gateway.md` (from `hono-oauth-mcp`: Hono + MCP SDK Stateless Streamable HTTP & Supabase Auth/OAuth pattern).
  - `_refs/03-ledger-math-patterns.md` (from `actual`: headless ledger concepts, exact decimal math, envelope budgeting, dedupe hash).
  - `_refs/04-satellite-api-contracts.md` (from present AGPL/GPL repos: ONLY REST/GraphQL/MCP endpoints, auth headers, TypeScript DTOs, mock fixtures, and Docker env vars — ZERO copied source code).
  - `_refs/README.md` (index explaining when Google AI Studio should read each file).

### Step 3 — Scaffold Vite + React 19 Web OS SPA (`./kore-mcp`)
1. Initialize single-app **Vite + React 19 + TypeScript (strict) + Tailwind CSS + Zustand + Lucide Icons + Zod** project at `./kore-mcp` root.
2. Install pure TS packages directly: `zod`, `zustand`, `decimal.js`, `ts-fsrs`, `@supabase/supabase-js`, `lucide-react`, `recharts`.
3. Configure `tsconfig.json` and `vite.config.ts` to strictly exclude `_refs/`, `supabase/`, and `infra/`.
4. Copy `templates/os.config.example.json` -> `src/config/os.config.json`, `templates/mcp-registry.example.json` -> `src/config/mcp-registry.json`, `templates/docker-compose.example.yml` -> `infra/docker-compose.yml`.
5. Implement Phase 0 shell skeleton per `docs/phases/phase-0-local-bootstrap-and-shell.md`:
   - OS Kernel (`src/kernel/`): App Registry, Window Manager (drag, resize, snap, minimize, maximize, traffic lights), Event Bus, Notification Center.
   - Apple HIG Desktop Shell (`src/shell/`): Top Menu Bar, Floating Dock, Spotlight `Cmd+K`, Adaptive Mobile Shell.
   - Pixel-Art Retro Pet Companion skeleton (`src/companion/`) + Floating Command/Chat Sheet with OpenCode-style Dynamic `/models` Picker (`localStorage` Preview Mode + Supabase Vault adapter stub).
   - Mock/Live Satellite Connector layer (`src/lib/connectors/`) so every Tier 1–3 app window opens with rich Apple HIG mock UI immediately on Google AI Studio preview.
   - Supabase stubs: `supabase/migrations/0001_core.sql` and `supabase/functions/mcp-gateway/index.ts`.

### Step 4 — Mandatory Local Verification Gate
Run and print results for ALL 6 checks before finishing:
1. `pnpm install`
2. `pnpm typecheck`
3. `pnpm lint`
4. `pnpm test:unit`
5. `pnpm build`
6. Size & License audit: confirm total size of `./kore-mcp` excluding `node_modules` and `.git` is **< 5 MB**, and verify zero AGPL/GPL source files or plaintext secrets exist inside `./kore-mcp`.
