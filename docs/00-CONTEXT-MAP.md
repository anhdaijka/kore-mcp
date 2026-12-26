# KoreMCP v2 — Agent Context Map (`00-CONTEXT-MAP.md`)

Load **ONLY** the files required for your current task to prevent context bloat.

| Current Task / Phase | Mandatory Files | Optional Reference |
| :--- | :--- | :--- |
| **Local Bootstrap (Antigravity)** | `AGENTS.md`, `LOCAL_AGENT_BOOTSTRAP.md`, `docs/phases/phase-0-local-bootstrap-and-shell.md`, `docs/06-SATELLITE-CATALOG-AND-DOCKER.md` | `templates/*` |
| **Google AI Studio UI Iteration** | `AI_STUDIO_GUIDE.md`, `AGENTS.md`, `_refs/README.md`, `docs/02-KERNEL-AND-APPLE-HIG.md` | `docs/03-PET-COMPANION-AND-MODEL-HUB.md` |
| **Phase 0: Kernel & Apple Shell** | `AGENTS.md`, `docs/02-KERNEL-AND-APPLE-HIG.md`, `docs/phases/phase-0-local-bootstrap-and-shell.md` | `templates/os.config.example.json` |
| **Phase 1: Pixel Pet & Dynamic Model Picker** | `AGENTS.md`, `docs/03-PET-COMPANION-AND-MODEL-HUB.md`, `docs/phases/phase-1-pet-model-hub-and-approvals.md` | `_refs/01-chat-ui-and-approvals.md` |
| **Phase 2: Supabase Core, Vault & MCP Gateway** | `AGENTS.md`, `docs/04-SUPABASE-CORE-AND-MCP.md`, `docs/phases/phase-2-supabase-core-and-mcp-gateway.md` | `_refs/02-supabase-edge-mcp-gateway.md`, `templates/mcp-registry.example.json` |
| **Phase 3: Tier-1 Satellites & Native MVP** | `AGENTS.md`, `docs/05-NATIVE-MINI-APPS.md`, `docs/06-SATELLITE-CATALOG-AND-DOCKER.md` (Tier 1), `docs/phases/phase-3-tier1-apps-and-native-mvp.md` | `_refs/03-ledger-math-patterns.md`, `_refs/04-satellite-api-contracts.md` |
| **Phase 4: Tier 2–3 Satellites & Cron Briefings** | `AGENTS.md`, `docs/06-SATELLITE-CATALOG-AND-DOCKER.md` (Tier 2–3), `docs/phases/phase-4-tier2-3-satellites-and-proactive-cron.md` | `templates/docker-compose.example.yml` |
| **Phase 5: PWA, `stdio` Bridge & Plugin SDK** | `AGENTS.md`, `docs/01-OS-ARCHITECTURE.md`, `docs/phases/phase-5-pwa-stdio-bridge-and-oss-sdk.md` | `docs/07-MASTER-ROADMAP-V2.md` |
