# KoreMCP v2.0 — Composable Headless Personal Web OS Specification Pack

**KoreMCP** is a **Composable Personal Web OS (Vite + React 19 SPA)** adhering to **Apple Design Standard**, combining:
- An **OS Kernel & Window Manager** (Top Menu Bar, Floating Dock, Multi-Window Drag/Resize/Snap, Spotlight `Cmd+K`, Event Bus, Adaptive Mobile Shell).
- A **Pixel-Art Retro Mascot AI Companion** wired to live Agent states and an **OpenCode-style Dynamic Model Picker** (live `/models` discovery across arbitrary providers + `Reasoning Effort` + `/` Skills + `@` OS Context).
- **Lightweight Native Mini-Apps** (`ts-fsrs` Learning, Reflection/Habits/Decisions, Career/OKR/Brag, Creative Studio, Quick Finance) backed by a lean **~10-table Supabase Core Kernel** with Zero-Trust Private/Shared RLS.
- **Unified MCP Gateway** on **Supabase Edge Functions** (Stateless Streamable HTTP) orchestrating **~20 Satellite Open-Source & Cloud Apps** across 7 Docker Profiles via Native Apple-style OS Windows + "Open Original App" links.

## End-to-End Hybrid Workflow (Local Agent -> GitHub -> Google AI Studio)
1. **Clone Selected Tier-1 Upstream Repos Locally** into `workspace-kore/_raw_upstream/` (outside your git repo).
2. **Extract this ZIP** into `workspace-kore/kore-mcp/`.
3. **Run Local Agent (Antigravity)** with `LOCAL_AGENT_BOOTSTRAP.md` to distill `_refs/` (enforcing the MIT vs. AGPL License Firewall), scaffold the Vite + React 19 SPA with Mock/Live adapters, and verify `< 5 MB` + green `pnpm build`.
4. **Push `kore-mcp` to GitHub** and link the repository to **Google AI Studio Build Mode**.
5. **Iterate UI, Pixel Pet, Dynamic Model Picker & Native OS Windows in Google AI Studio** using `AI_STUDIO_GUIDE.md` with instant Live Preview.
6. **Pull back to Local / Antigravity** whenever deploying Supabase migrations (`pgTAP` RLS tests), Edge Functions (`mcp-gateway`, `ai-proxy`), or running satellite Docker Profiles (`infra/docker-compose.yml`).
