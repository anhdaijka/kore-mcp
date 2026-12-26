# KoreMCP v2 — Master Composable Roadmap (`07-MASTER-ROADMAP-V2.md`)

## 1. 6-Phase Execution Progression

| Phase | Milestone | Primary Environment | Key Deliverables |
| :--- | :--- | :--- | :--- |
| **Phase 0** | `v0.1-shell` | Local Antigravity -> GitHub -> AI Studio | `_refs/` distillation (License Firewall), Vite + React 19 SPA scaffold (<5 MB), OS Kernel, Window Manager, Apple HIG Desktop/Mobile Shell, Mock Connectors. |
| **Phase 1** | `v0.2-companion` | Google AI Studio (Visual Iteration) | Pixel-Art Retro Pet Companion (8 FSM states), Floating Chat Sheet, OpenCode-style Dynamic `/models` Picker (`localStorage` Preview Mode + `Low/Med/High/Max`), `/` Skills, `@` Context, Approval Cards. |
| **Phase 2** | `v0.3-kernel-live` | Local Antigravity (Supabase CLI) | Supabase Core Migration (~14 kernel tables + `pgTAP` RLS), Supabase Vault, `ai-proxy` Edge Function (server-side `/models` + streaming), `mcp-gateway` Edge Function (Stateless Streamable HTTP + Scoped Tokens). |
| **Phase 3** | **`v0.5-mvp`** | AI Studio (UI) + Local (Docker/DB) | **Tier-1 Live Integration + Native Mini-Apps:** Actual Budget, Ghostfolio, Obsidian/Git Sync, Karakeep, GitHub/Vercel/Supabase MCPs + Native `ts-fsrs` Learning, Reflection/Habits, Quick Finance. |
| **Phase 4** | `v0.8-full-os` | AI Studio + Local | **Tier 2–3 Satellites + Proactive OS:** Monica, Ryot, Paperless-ngx, Homebox, Mealie, Plane, Google Calendar/Gmail/Spotify REST Wrappers + Native Career/OKR & Creative Studio + `pg_cron` Morning/Weekly Briefings & Memory Consolidation. |
| **Phase 5** | **`v1.0-public`** | Local Antigravity | Offline PWA Capture Queue, Optional `apps/mcp-bridge` (`stdio` -> HTTP Docker container), CLI Companion, 1-Command Modular Docker Compose Self-Hosting, Onboarding Wizard, Plugin SDK v2. |

## 2. Continuous Dual-Environment Workflow Loop
1. **UI, Pixel Pet, Window Polish, Native Views & Mock Connectors** -> Iterate rapidly inside **Google AI Studio** with live browser preview -> **Sync to GitHub**.
2. **Supabase Migrations, `pgTAP` RLS Tests, Edge Functions (`mcp-gateway`, `ai-proxy`), & Docker Profiles** -> Pull to local and run with **Antigravity** -> Verify tests -> **Push to GitHub**.
