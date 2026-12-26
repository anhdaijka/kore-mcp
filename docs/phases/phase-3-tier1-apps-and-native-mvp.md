# Phase 3 — Tier-1 Satellite Integrations & Native Mini-Apps MVP (`v0.5-mvp`)

- **Environment:** Google AI Studio (Native OS Windows) + Local Antigravity (Supabase/Docker Live Adapters)
- **Goal:** Deliver a complete daily-driver Personal OS across Wealth, Mind, and Craft.

## Sub-Phase 3A: Native Mini-Apps (`0002_native_mini_apps.sql`)
- **Learning & SRS (`ts-fsrs`):** Roadmaps, FSRS flashcards, Leech detector, Anki CSV import/export, Mistake Bank.
- **Reflection, Habits & Decisions:** Routine stacks, Grace Days, 365-day heatmap, Daily/Weekly guided review, Decision Journal.
- **Quick Finance Lite:** Fast `NUMERIC(18,6)` capture, receipt OCR via `fast_model`, Shared Workspace expense splitting.

## Sub-Phase 3B: Tier-1 Wealth & Mind Satellites
- **Actual Budget** (`--profile wealth`) + **Ghostfolio** (MCP/REST): Native Apple OS Windows showing Cashflow, Budgets, Net Worth, Portfolio Allocation + **"Open Original App"** links. Zero fabricated `0` on missing market quotes (`null` + `as_of_timestamp`).
- **Obsidian / Git Markdown Sync (`git-sync-worker`)** + **Karakeep** (`--profile mind`): 2-way Markdown <-> `pgvector` Hybrid RRF Search with mandatory `CitationBadge`, plus Web/PDF/YouTube clipping wrapped in `<untrusted_content>`.

## Sub-Phase 3C: Tier-1 Craft & Dev Hub Satellites
- **GitHub, Vercel & Supabase External** Remote HTTP MCP Proxies configured under `dev` Tool Profile (read-only default).
- Native **Dev Hub OS Window**: Unified Dev Inbox (PRs, issues, CI, failed deployments) + AI PR Review Brief & Commit-to-Task reconciliation.

## Verification Gate
- [ ] All Tier-1 OS Windows work smoothly in both Mock Mode (AI Studio Preview) and Live Mode (Docker + Supabase).
- [ ] Prompt-injection unit test proves clipped web/GitHub `<untrusted_content>` cannot invoke mutating tools.
