# KoreMCP v2 — Comprehensive Satellite App Catalog & Docker Profiles (`06-SATELLITE-CATALOG-AND-DOCKER.md`)

KoreMCP orchestrates **20 best-in-class open-source & cloud satellite applications** grouped into **7 Modular Docker Profiles** and phased across **3 Adoption Tiers**.

## 1. Unified UX Contract (Decision 3A — Native OS Windows)
Every satellite app appears as an icon on the KoreMCP Desktop/Dock and opens a **Native Apple HIG OS Window** (`src/apps/satellites/<app>/`) featuring:
1. **Window Header:** App title, live/mock status pill, Refresh button, and a prominent **"Open Original App ↗"** button launching the satellite's full web interface in a new browser tab for deep power-user workflows.
2. **Executive Summary & Quick Actions:** High-signal KPIs, searchable lists, charts (`tabular-nums`), and 1-click capture/actions backed by `src/lib/connectors/<app>.ts`.
3. **Mock/Live Adapter Guarantee:** Every connector implements `SatelliteAdapter<T>` with deterministic Mock data for instant Google AI Studio Live Preview and Live HTTP/MCP execution when connected.

## 2. Full 20-App Satellite Ecosystem (7 Profiles, Tiered Rollout)

| Tier | Docker Profile | Satellite App | License | Integration Protocol | Native Window Highlights & Key MCP Tools |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **T1** | `--profile wealth` | **Actual Budget** | MIT | Node/REST Wrapper -> MCP | Envelope budgets, cashflow summary, account balances, multi-currency transactions (`actual__get_budget`, `actual__propose_tx`). |
| **T1** | `--profile wealth` | **Ghostfolio** | AGPL-3.0 | Native MCP / REST | Net Worth, multi-asset portfolio (VN/US stocks, ETF, gold, crypto), ROAI/dividends, allocation drift (`ghostfolio__get_portfolio`, `ghostfolio__propose_activity`). |
| **T1** | `--profile mind` | **Obsidian / Git Markdown** | Open Spec | GitHub Webhook / CLI Sync | Bidirectional Markdown notes, `[[wiki-links]]`, Hybrid BM25+`pgvector` search with mandatory citations (`kb__hybrid_search`, `kb__propose_upsert_note`). |
| **T1** | `--profile mind` | **Karakeep** *(Hoarder)* | AGPL-3.0 | REST / MCP | Web, PDF & YouTube Clipper, image OCR, AI auto-tagging, highlights (`karakeep__search_bookmarks`, `karakeep__propose_clip`). |
| **T1** | `--profile craft` | **GitHub** *(Cloud)* | SaaS | Remote HTTP MCP Proxy | Unified Dev Inbox: PRs needing review, assigned issues, CI status, commit-to-task audit (`github__*`, read-only default). |
| **T1** | `--profile craft` | **Vercel** *(Cloud)* | SaaS | Remote HTTP MCP Proxy | Latest deployments, build error alerts, preview URLs (`vercel__*`, read-only default). |
| **T1** | `--profile craft` | **Supabase External** *(Cloud)* | SaaS | Remote HTTP MCP Proxy | Schema inspection, advisor warnings, edge logs for user's side projects (`supabase_ext__*`, read-only). |
| **T2** | `--profile life` | **Monica** | AGPL-3.0 | Native MCP / REST | Personal CRM 360° dossiers, relationship graph, keep-in-touch stale alerts, gift ideas, lent items (`monica__search_contacts`, `monica__propose_interaction`). |
| **T2** | `--profile life` | **Ryot** | AGPL-3.0 | GraphQL Wrapper -> MCP | Gym workout tracking (sets/reps/volume) + Body metrics + 8-type Media Shelf (Books/Movies/Games/Music) (`ryot__get_media`, `ryot__propose_workout`). |
| **T2** | `--profile vault` | **Paperless-ngx** | GPL-3.0 | REST Wrapper -> MCP | Encrypted contract/ID/receipt archive, full-text OCR search, 90/30/7-day expiration radar (`paperless__search_docs`, `paperless__list_expiring`). |
| **T2** | `--profile vault` | **Homebox** | AGPL-3.0 | REST Wrapper -> MCP | Physical gear & household inventory by location, serials, warranties, maintenance due (`homebox__find_asset`, `homebox__propose_asset`). |
| **T2** | `--profile comms` | **Google Calendar** *(Cloud)* | SaaS | Edge REST Wrapper (OAuth2) | Today's agenda, free-slot discovery, AI Time-Blocking, Pre-Meeting CRM attendee matching (`google_cal__list_events`, `google_cal__propose_event`). |
| **T2** | `--profile comms` | **Gmail** *(Cloud)* | SaaS | Edge REST Wrapper (OAuth2) | Urgent inbox digest, bank/receipt alert extraction -> Finance Approvals, draft replies (`gmail__digest_inbox`, `gmail__propose_draft`). |
| **T2** | `--profile comms` | **Spotify** *(Cloud)* | SaaS | Edge REST Wrapper (OAuth2) | Deep Work focus player widget in Menu Bar / Focus Window (`spotify__play_focus`). |
| **T2** | `--profile local` | **Ollama / LM Studio** | MIT / Local | OpenAI-Compatible API | Zero-cost local LLMs auto-discovered in Dynamic Model Picker with `Local` + `Free` badges. |
| **T3** | `--profile wealth` | **Sure** *(Maybe fork)* / **Firefly III** | AGPL-3.0 | REST Wrapper -> MCP | Drop-in alternatives to Actual Budget via swappable `WealthConnector` interface. |
| **T3** | `--profile mind` | **Outline** / **Affine** | BSL / MIT | REST / MCP | Collaborative team wiki for Shared Workspaces. |
| **T3** | `--profile life` | **Mealie** & **Wger** | MIT / AGPL | REST Wrapper -> MCP | Meal-prep recipe bank (appliance/macro filters) -> Shared shopping list; optional standalone fitness tracker. |
| **T3** | `--profile craft` | **Plane** / **Linear** / **Vikunja** | AGPL / SaaS | Remote MCP / REST | Full Kanban, sprints, cycles & team task tracking for Shared Workspaces. |
| **T3** | `--profile comms` & `local` | **n8n**, **Telegram/Discord**, **AnkiConnect**, **Immich** | Fair-code / AGPL | Webhooks / `stdio` Bridge | Custom background automations, mobile briefing push, desktop Anki sync, optional photo timeline. |

## 3. Tier-1 Local Clone Set (Start Here — Lightweight & High Signal)
When starting locally with Antigravity, you do **NOT** need to clone 20 repos. Clone only these **6 foundational repos** into `_raw_upstream/`:
- **MIT Reference Group (Pattern & UI Distillation):** `better-chatbot`, `hono-oauth-mcp`, `actual`.
- **AGPL Contract-Only Group (API/MCP DTO Extraction ONLY):** `ghostfolio`, `monica`, `karakeep`.
All remaining Tier 2–3 satellites plug in cleanly later via `mcp-registry.json` and `infra/docker-compose.yml` profiles without touching KoreMCP's core code.
