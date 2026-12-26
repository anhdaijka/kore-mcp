# Phase 0 — Local Bootstrap, `_refs/` Distillation & Apple HIG OS Shell

- **Environment:** Local Antigravity -> Push to GitHub -> Link Google AI Studio
- **Goal:** Produce a `< 5 MB`, green-building Vite + React 19 Web OS SPA where the Apple HIG Desktop, Window Manager, Dock, Spotlight, and Mock Satellite Windows work immediately in Google AI Studio Live Preview.

## Checklist
1. Distill `../_raw_upstream/*` into `_refs/` obeying the MIT vs. AGPL License Firewall (`LOCAL_AGENT_BOOTSTRAP.md`).
2. Initialize Vite + React 19 + TS strict + Tailwind CSS + Zustand + Zod + `ts-fsrs` + `decimal.js` + `lucide-react` + `recharts` at root.
3. Configure `tsconfig.json` & `vite.config.ts` excluding `_refs/`, `supabase/`, `infra/`.
4. Build `src/kernel/` (`AppRegistry`, `useWindowManagerStore`, `kernelBus`, `useConnectorMode`).
5. Build `src/shell/` (`MenuBar`, `FloatingDock`, `WindowFrame` with Traffic Lights + Drag/Resize/Snap, `SpotlightCmdK`, `MobileShell`).
6. Build System App shells (`Settings`, `AppStore`, `ApprovalCenter`, `Finder`) and initial Mock Adapters in `src/lib/connectors/`.
7. Copy starter configs (`os.config.json`, `mcp-registry.json`, `infra/docker-compose.yml`).

## Verification Gate
- [ ] `pnpm install && pnpm typecheck && pnpm lint && pnpm test:unit && pnpm build` all succeed.
- [ ] Repo size (excluding `node_modules`, `.git`) `< 5 MB`.
- [ ] Zero AGPL source code or secrets copied into repo.
- [ ] Opening multiple windows, snapping left/right, toggling Dark/Light Apple themes, and pressing `Cmd+K` all work cleanly.
