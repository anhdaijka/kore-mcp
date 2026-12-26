# KoreMCP v2 — System Apps & Lightweight Native Mini-Apps (`05-NATIVE-MINI-APPS.md`)

These apps run natively inside KoreMCP + Supabase because they require sub-100ms OS responsiveness, tight Kernel/Event-Bus integration, or have no exact external open-source equivalent.

## 1. OS System Apps (`src/apps/system/`)
1. **Finder / Universal Vault Browser:** Unified cross-app search and entity browser querying `entity_links`, `memory_facts`, `capture_inbox`, and cached satellite summaries.
2. **Spotlight & Quick Capture (`Cmd+K`):** Single command palette launching OS Apps, running `/` Skills, searching notes/contacts, or capturing natural-language inputs routed by `fast_model` into `pending_actions`.
3. **Approval Center:** Dedicated Apple-styled inbox showing all `pending_actions` across Web Chat, External MCP Clients (Claude/Cursor), and Proactive Briefings with diff viewer, inline payload editor, and batch Approve/Reject.
4. **Activity Monitor & Audit Log:** Real-time visibility into `tool_audit_logs`, connected MCP Gateway health, satellite connector latency, and token usage estimates.
5. **App Store / Module Registry:** Visual toggle grid driven by `os.config.json` & `mcp-registry.json` to enable/disable Native Mini-Apps, pin Dock icons, configure Satellite URLs, and switch Mock vs. Live mode per connector.
6. **System Settings:** Sidebar settings window (macOS style) managing: Workspaces (Private/Shared & members), AI Providers (Live `/models` discovery, Vault/localStorage keys, Fast/Reasoning defaults), Scoped MCP Tokens (with 1-click copy JSON for Claude/Cursor), `AGENTS.md` / `USER.md` / `SKILLS` editors, Theme & Pixel Pet preferences.

## 2. Lightweight Native Mini-Apps (`src/apps/native/` — `0002_native_mini_apps.sql`)

| Native App | Namespace | Why Native (Not Docker) | Core Features & Tables |
| :--- | :--- | :--- | :--- |
| **Learning & SRS (`ts-fsrs`)** | `learn__*` | Pure TypeScript MIT library (`ts-fsrs`), zero server needed, integrates directly with Pet reminders. | Roadmaps & exam countdowns, full FSRS v4/v5 flashcards, Leech detection, Anki CSV import/export, **Mistake Bank** tracking recurring errors, study modality logs (`learn_roadmaps`, `learn_flashcards`, `learn_mistakes`, `learn_sessions`). |
| **Reflection, Habits & Decisions** | `reflect__*`, `habit__*` | Tiny schema (4 tables), directly powers Morning/Weekly Briefings and Pet mood/celebration loops. | Ordered Morning/Evening Routine stacks, binary/numeric/quit habits with **Grace Days**, 365-day heatmap, friction notes, Daily/Weekly guided reviews auto-pulling cross-app KPIs, **Decision Journal** with 3/6/12-month outcome calibration alerts (`habit_definitions`, `habit_logs`, `reflect_entries`, `reflect_decisions`). |
| **Career, OKRs & Brag Doc** | `career__*` | Connects directly via `entity_links` to GitHub/Plane projects and Learning roadmaps. | Hierarchical OKR tree (`Annual -> Quarterly -> Monthly`), STAR-structured **Brag Document** (synthesizes CV bullets & performance reviews), Skill Matrix, Opportunity pipeline (`career_objectives`, `career_brag_entries`, `career_skills`). |
| **Creative Studio (Writing / Music / Content)** | `creative__*` | No OSS tool cleanly combines long-form fiction bibles with songwriting specs (Key, BPM, chords, lyrics, arrangement stages). | Idea Vault, medium-specific pipelines (`writing` lore/characters/chapters, `music` key/BPM/chords/lyrics/mix stage, `blog`/`video` editorial calendar), non-destructive artifact versioning (`creative_projects`, `creative_artifacts`). |
| **Quick Finance & Group Split (Lite Mode)** | `fin_lite__*` | Lets users log expenses & split group bills immediately without requiring Docker; syncs or hands off cleanly when Actual Budget / Sure is enabled. | Lightweight cashflow ledger (`NUMERIC(18,6)`), receipt OCR capture, subscription countdown, Tricount-style Shared Workspace expense splitting (`fin_lite_transactions`, `fin_lite_splits`). |
