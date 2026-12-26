# KoreMCP v2 — Composable Web OS Architecture (`01-OS-ARCHITECTURE.md`)

## 1. Hub-and-Spoke Composable Topology
Instead of re-implementing massive vertical software (full accounting suites, OCR servers, enterprise CRM, media databases) from scratch, KoreMCP acts as the **Intelligent Personal OS Hub** coordinating two classes of applications:
1. **Native Mini-Apps (Inside KoreMCP + Supabase):** Ultra-fast core OS apps and lightweight life tools (`Learning ts-fsrs`, `Reflection/Habits/Decisions`, `Career/OKR/Brag`, `Creative Studio`, `Quick Finance`).
2. **Satellite Apps (External Open-Source Docker Profiles & Cloud Services):** Best-in-class apps (`Actual Budget`, `Ghostfolio`, `Monica`, `Karakeep`, `Paperless-ngx`, `Homebox`, `Ryot`, `Mealie`, `Plane`, `GitHub`, `Vercel`, `Google`, `Spotify`, etc.) exposed through KoreMCP's **Unified MCP Gateway** and rendered inside **Native Apple HIG OS Windows** with a 1-click **"Open Original App"** button.

```text
+------------------------------------------------------------------------------+
|               LAYER 4: KOREMCP WEB OS SPA (Vite + React 19)                  |
|  - Apple HIG Desktop Shell (Menu Bar, Floating Dock, Multi-Window Manager)   |
|  - Adaptive Mobile/iPadOS Shell + Spotlight Quick Capture (Cmd+K)            |
|  - Pixel-Art Retro Pet Companion + OpenCode-Style Dynamic Model Picker       |
|  - Native Mini-Apps + Native-Styled Satellite Windows ("Open Original App")  |
|  - Seamless Dual Mode: Preview (localStorage + Mock) <-> Live (Supabase)     |
+--------------------+-------------------------------------+-------------------+
                     |                                     |
    Preview Mode     | Direct /models & Chat               | Live Mode (JWT)
    (AI Studio)      v (localStorage BYOK + Mock Data)     v
+------------------------------------------------------------------------------+
|            LAYER 3: SUPABASE EDGE FUNCTIONS (Stateless Deno/Hono)            |
|  1. ai-proxy:     Live /models discovery + multi-provider chat streaming     |
|                   (reads encrypted BYOK keys from Supabase Vault)            |
|  2. mcp-gateway:  Stateless Streamable HTTP MCP Server for BOTH Built-in     |
|                   Pet Chat & External Clients (Claude, Cursor, ChatGPT)      |
|  3. workers:      git-sync-worker, ingestion-worker, scheduled-briefings     |
+--------------------+-------------------------------------+-------------------+
                     |                                     |
                     v                                     v
+--------------------------------------+  +------------------------------------+
| LAYER 2A: SUPABASE KERNEL (~10 Core  |  | LAYER 2B: SATELLITE ECOSYSTEM      |
| Tables + Lightweight Native Tables)  |  | (7 Docker Profiles + Cloud APIs)   |
| - Workspaces (Private/Shared RLS)    |  | --profile wealth: Actual,Sure,Ghost|
| - 4-Layer Memory (AGENTS/USER/Facts) |  | --profile mind:   Karakeep,Outline |
| - capture_inbox & pending_actions    |  | --profile vault:  Paperless,Homebox|
| - tool_audit_logs & entity_links     |  | --profile life:   Monica,Ryot,Meal |
| - Supabase Vault & Storage           |  | --profile craft:  GitHub,Vercel,Pln|
| - Native Mini-App tables             |  | --profile comms:  Google,Spotify   |
|                                      |  | --profile local:  Ollama,Anki,stdio|
+--------------------------------------+  +------------------------------------+
```

## 2. Single-App Repository Layout (Optimized for Google AI Studio < 5 MB)
```text
kore-mcp/
├── AGENTS.md
├── LOCAL_AGENT_BOOTSTRAP.md
├── AI_STUDIO_GUIDE.md
├── package.json                  # Vite + React 19 + TS + Tailwind + Zustand + ts-fsrs + decimal.js
├── vite.config.ts
├── tsconfig.json                 # Excludes _refs/, supabase/, infra/
├── src/
│   ├── main.tsx
│   ├── config/                   # os.config.json, mcp-registry.json, Zod validators
│   ├── kernel/                   # AppRegistry, WindowManagerStore, EventBus, NotificationCenter, ModeSwitch
│   ├── shell/                    # MenuBar, FloatingDock, WindowFrame (Apple HIG), Spotlight, MobileShell
│   ├── companion/                # PixelPetSprite (FSM animations), ChatSheet, DynamicModelPicker, ApprovalCard
│   ├── apps/
│   │   ├── system/               # Finder/VaultBrowser, ApprovalCenter, ActivityMonitor, AppStore, Settings
│   │   ├── native/               # LearningSRS, ReflectionHabits, CareerOKR, CreativeStudio, QuickFinance
│   │   └── satellites/           # Native Apple HIG OS Windows for Tier 1-3 Satellite Apps
│   ├── lib/
│   │   ├── ai/                   # Dynamic /models discovery, ProviderAdapter, PromptComposer, StreamParser
│   │   ├── connectors/           # Unified Mock/Live Adapter Interface per Satellite App
│   │   ├── supabase/             # Client factory (null-safe in Preview Mode)
│   │   └── math/                 # decimal.js financial helpers, ts-fsrs wrapper
│   └── styles/                   # Apple HIG design tokens (dark sapphire default + light mode)
├── _refs/                        # Distilled OSS patterns & API contracts (<35KB/file, read-only)
├── docs/                         # Master v2 specs
├── supabase/                     # Migrations (~10 core + native mini-apps), pgTAP tests, Edge Functions
└── infra/                        # Modular docker-compose.yml (7 profiles) + .env.example
```

## 3. The 4-Layer Memory Engine
1. **L1 Constitution (`AGENTS.md`):** Workspace rules, anti-hallucination constraints, untrusted-content defense, approval policy. Cached at prompt prefix & exposed as MCP Resource `kore://workspace/AGENTS.md`.
2. **L2 Identity (`USER.md`):** Compact (<600 tokens) profile of timezone, primary currency, active 90-day focus, tone preferences.
3. **L3 Semantic & Episodic Memory (`memory_facts` + `pgvector`):** AI proposes high-signal learnings/decisions -> user approves -> dynamically retrieved via Hybrid RRF Search per query.
4. **L4 Procedural Memory (`SKILLS`):** Reusable Markdown playbooks invoked via `/` slash commands (e.g., `/weekly-review`, `/monthly-close`, `/pr-audit`, `/exam-drill`, `/pre-meeting`).

## 4. Dual Runtime Modes (Zero-Friction Preview <-> Hardened Production)

| Capability | Preview / Demo Mode (Google AI Studio) | Production / Connected Mode (Supabase) |
| :--- | :--- | :--- |
| **Detection** | `VITE_SUPABASE_URL` missing or user toggles Demo Mode | `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` active & authenticated |
| **Workspaces** | Simulated Personal & Shared workspaces in Zustand/IndexedDB | Real Supabase Auth + PostgreSQL RLS (`has_workspace_role`) |
| **AI Provider Keys** | Ephemeral browser `localStorage` (with clear Preview banner) | Encrypted in **Supabase Vault**, proxied via `supabase/functions/ai-proxy` |
| **Live `/models` Picker** | Direct browser fetch where CORS permits (Gemini, OpenRouter, Ollama) + graceful fallback catalog | Server-side fetch via `ai-proxy` Edge Function (zero CORS issues, cached 10m) |
| **Satellite Apps** | Rich deterministic Mock Adapters (`src/lib/connectors/mock/`) | Live HTTP/MCP calls routed via `mcp-gateway` Edge Function |
| **Approvals & Audit** | In-memory + `localStorage` queue demonstrating full Pixel Pet UX | Persistent `pending_actions` + immutable `tool_audit_logs` in Postgres |
