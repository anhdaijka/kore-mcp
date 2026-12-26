# Phase 5 — Offline Mobile PWA, Optional `stdio` Bridge & Open-Source Plugin SDK v2

- **Environment:** Local Antigravity
- **Goal:** Public `v1.0` open-source release deployable by the community in under 15 minutes.

## Checklist
1. **Mobile PWA & Offline Capture:** Service Worker, Web Share Target, Voice-to-Action, IndexedDB Offline Capture Queue syncing cleanly on reconnect.
2. **Optional `apps/mcp-bridge` & `apps/cli`:** Lightweight Docker container wrapping `npx`/`uvx` `stdio` MCPs (e.g., AnkiConnect, local filesystem) into a Bearer-authenticated Streamable HTTP endpoint; terminal CLI (`kore capture`, `kore ask`, `kore sync`).
3. **1-Command Self-Hosting & Onboarding Wizard:** Verified `SELF_HOSTING.md`, interactive `/onboarding` wizard (choose presets: *Dev OS*, *Wealth OS*, *Full Personal OS*), and `pnpm seed:demo`.
4. **Module Plugin SDK v2:** `KoreAppManifest` + `KoreModuleManifest`, `pnpm create-module`, and automated security validator (`pnpm validate-module`) verifying RLS, `workspace_id`, and `propose_*` approval gates on community plugins.
