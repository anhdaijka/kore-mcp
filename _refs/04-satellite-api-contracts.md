# 04 — Satellite API & MCP Contracts (AGPL-3.0, Contract-Only)

> **STRICT LICENSE FIREWALL:** `ghostfolio`, `karakeep`, and `monica` are **AGPL-3.0** licensed.
> **ZERO source code** from these repositories has been copied or adapted. This document contains strictly **clean-room public API/MCP contracts**, auth header conventions, TypeScript DTOs, deterministic mock JSON fixtures, and Docker environment variable names for separate-process integration.

---

## 1. Ghostfolio (Wealth & Portfolio — Tier 1, `--profile wealth`)

- **Default Base URL:** `http://localhost:3333`
- **Integration:** Native HTTP MCP (`/mcp`) + REST API (`/api/v1/*`)
- **Auth:** Bearer JWT or OAuth token (`Authorization: Bearer <token>`), obtained via security token exchange.
- **Public REST Endpoint Areas:**
  - `GET /api/v1/health` — liveness check
  - `GET /api/v1/portfolio/holdings` — current holdings, quantities, market values, allocations
  - `GET /api/v1/portfolio/performance?range=1y` — time-weighted return / net worth series
  - `GET /api/v1/order` — historical buy/sell/dividend activities
  - `POST /api/v1/order` — create activity *(gated via `ghostfolio__propose_activity`)*
  - `GET /api/v1/accounts` — brokerage/cash accounts
  - `GET /api/v1/benchmarks` & `GET /api/v1/exchange-rates`
  - `GET /api/v1/market-data` — quotes & asset profiles
  - `ALL /mcp` — native MCP Streamable HTTP endpoint (with OAuth metadata)

### Clean-Room TypeScript DTO
```ts
export interface GhostfolioHoldingDto {
  symbol: string;
  name: string;
  assetClass: "EQUITY" | "ETF" | "CRYPTO" | "COMMODITY" | "CASH";
  currency: string;
  quantity: string;           // exact decimal string
  marketPrice: string | null; // null if quote unavailable — never 0
  marketValue: string | null; // null if quote unavailable
  allocationPct: string | null;
  asOf: string | null;        // ISO timestamp
}
```

### Docker Env Vars (Keys Only)
`COMPOSE_PROJECT_NAME`, `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`, `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `ACCESS_TOKEN_SALT`, `DATABASE_URL`, `JWT_SECRET_KEY`.

### Mock Fixture Example
```json
{
  "symbol": "VOO",
  "name": "Vanguard S&P 500 ETF",
  "assetClass": "ETF",
  "currency": "USD",
  "quantity": "14.5",
  "marketPrice": "532.40",
  "marketValue": "7719.80",
  "allocationPct": "38.20",
  "asOf": "2026-12-26T15:00:00Z"
}
```

---

## 2. Karakeep / Hoarder (Bookmarks, OCR & Highlights — Tier 1, `--profile mind`)

- **Default Base URL:** `http://localhost:3000/api/v1`
- **Integration:** REST OpenAPI v1
- **Auth:** Bearer API Key (`Authorization: Bearer <karakeep-api-key>`)
- **Public REST Endpoints:**
  - `GET /bookmarks` — paginated bookmark list (`archived`, `favourited`, `limit`, `cursor`)
  - `GET /bookmarks/search?q=...` — full-text search
  - `GET /bookmarks/check-url?url=...` — deduplication check
  - `POST /bookmarks` — clip link/note/asset *(gated via `karakeep__propose_clip`)*
  - `GET /bookmarks/{bookmarkId}` & `/content` & `/highlights` & `/tags` & `/lists`
  - `POST /bookmarks/{bookmarkId}/summarize` — trigger AI summary
  - `GET /lists`, `GET /lists/{listId}/bookmarks`
  - `GET /tags`, `POST /tags/{tagId}/merge`
  - `GET /highlights`, `GET /assets/{assetId}/signed-url`
  - `GET /users/me`, `GET /users/me/stats`

### Clean-Room TypeScript DTO
```ts
export interface KarakeepBookmarkDto {
  id: string;
  title: string;
  url: string | null;
  type: "link" | "text" | "asset";
  summary: string | null;
  tags: string[];
  highlights: Array<{ id: string; text: string; note?: string }>;
  createdAt: string;
  archived: boolean;
}
```

### Mock Fixture Example
```json
{
  "id": "kk_01",
  "title": "Apple Human Interface Guidelines — Materials",
  "url": "https://developer.apple.com/design/human-interface-guidelines/materials",
  "type": "link",
  "summary": "Guidance on vibrancy, translucency, and layered depth in OS shells.",
  "tags": ["design", "apple-hig"],
  "highlights": [{ "id": "hl_1", "text": "Use translucency to reinforce spatial hierarchy." }],
  "createdAt": "2026-12-20T09:15:00Z",
  "archived": false
}
```

---

## 3. Monica (Personal CRM — Tier 2, `--profile life`)

- **Default Base URL:** `http://localhost:8081`
- **Integration:** REST API (`/api/*`) + MCP tools namespace
- **Auth:** Bearer Personal Access Token (`Authorization: Bearer <monica-pat>`)
- **Key Contract Operations (from public MCP tool names):**
  - Contacts: `ListContacts`, `GetContact`, `GetContactMarkdown`, `CreateContact`, `CountSmartListContacts`
  - Relationships & Reminders: `ListContactRelationships`, `CreateContactRelationship`, `ListContactReminders`, `CreateContactReminder`, `AnswerReminderOccurrence`, `ListContactRhythms`
  - Groups & Events: `ListContactGroups`, `CreateGroup`, `CreateGroupLifeEvent`, `CreateGroupNote`, `CreateLifeEvent`
  - Knowledge / Notes / Assets: `CreateKnowledgeFolder`, `CreateKnowledgeNote`, `CreatePossession`

### Clean-Room TypeScript DTO
```ts
export interface MonicaContactDto {
  id: string;
  fullName: string;
  relationshipTag: string;
  lastContactedAt: string | null;
  nextReminderAt: string | null;
  notesPreview: string | null;
}
```

### Docker Env Vars (Keys Only)
`APP_NAME`, `APP_ENV`, `APP_KEY`, `APP_DEBUG`, `APP_URL`, `DB_CONNECTION`, `SESSION_DRIVER`, `CACHE_STORE`, `QUEUE_CONNECTION`, `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`, `MAIL_MAILER`, `MAIL_HOST`, `MAIL_PORT`.

### Mock Fixture Example
```json
{
  "id": "mn_01",
  "fullName": "Minh Nguyen",
  "relationshipTag": "Mentor",
  "lastContactedAt": "2026-11-28T10:00:00Z",
  "nextReminderAt": "2026-12-30T09:00:00Z",
  "notesPreview": "Follow up on Q1 architecture review notes."
}
```
