# 03 — Headless Ledger & Exact Math Patterns

- **Source:** `actual` (**MIT** license)
- **Scope:** Distilled headless budgeting concepts from `@actual-app/api` (`methods.ts`, `models.ts`, `utils.ts`).

## 1. Exact Money Representation (Never IEEE-754 Floats)

Actual uses **integer minor units** (`amountToInteger` / `integerToAmount`) for storage and arithmetic. In KoreMCP:
- **Database:** `NUMERIC(18,6)` in Postgres.
- **TypeScript / SPA:** **`decimal.js`** (`new Decimal(amount)`) for all sums, splits, allocation percentages, and balance rollups.
- **Zero-decimal currencies (VND, JPY):** minor unit multiplier is `1`.
- **Two-decimal currencies (USD, EUR):** minor unit multiplier is `100`.
- **Missing market quotes:** ALWAYS return `null` with `asOf: string | null`, NEVER `0`.

```ts
import Decimal from "decimal.js";

export function sumAmounts(amounts: Array<string | number>): string {
  return amounts
    .reduce((acc, v) => acc.plus(new Decimal(v)), new Decimal(0))
    .toFixed(2);
}

export function splitEvenly(total: string | number, count: number): string[] {
  if (count <= 0) return [];
  const totalDec = new Decimal(total);
  const base = totalDec.dividedToIntegerBy(count);
  const remainder = totalDec.minus(base.times(count));
  // Distribute remainder cleanly to first share(s)
  return Array.from({ length: count }, (_, i) =>
    i === 0 ? base.plus(remainder).toString() : base.toString(),
  );
}
```

## 2. Headless API Surface Concepts (Actual Budget)

High-value operations distilled for KoreMCP's `actual__*` MCP namespace:
- **Accounts:** `getAccounts`, `getAccountBalance(id, cutoff?)`, `createAccount`, `closeAccount`, `reopenAccount`
- **Budgets (Envelope Model):** `getBudgetMonths`, `getBudgetMonth(month)`, `setBudgetAmount(month, categoryId, amount)`, `setBudgetCarryover(month, categoryId, flag)`, `holdBudgetForNextMonth(month, amount)`
- **Categories:** `getCategoryGroups`, `getCategories`, `createCategory`, `updateCategory`
- **Transactions:** `getTransactions(accountId, startDate, endDate)`, `addTransactions`, `importTransactions`, `updateTransaction`, `deleteTransaction`, `mergeTransactions`
- **Payees & Rules:** `getPayees`, `getRules`, `getSchedules`

## 3. Envelope Budgeting & Rollover

Each month (`YYYY-MM`) tracks per category:
- `budgeted`: allocated amount for this month
- `activity` (spent): sum of cleared + pending transactions (negative for outflows)
- `balance`: `prevCarryover + budgeted + activity`
- `carryover`: boolean — if enabled, negative or positive remaining balance rolls into the next month's envelope instead of resetting to zero.

## 4. Transaction Deduplication Hash

When importing transactions from bank sync, CSV, or Gmail receipt parsing, compute a deterministic `imported_id` / dedupe key so re-imports are idempotent:

```ts
export function buildTxDedupeKey(input: {
  accountId: string;
  date: string;      // ISO YYYY-MM-DD
  amount: string;    // normalized exact decimal string
  payee: string;
}): string {
  const normPayee = input.payee.trim().toLowerCase().replace(/\s+/g, " ");
  return `${input.accountId}|${input.date}|${new Decimal(input.amount).toFixed(2)}|${normPayee}`;
}
```

## 5. Batching & Approval Mapping
- Reads (`actual__get_budget`, `actual__list_accounts`, `actual__get_transactions`) execute immediately under user RLS.
- Mutations (`actual__propose_tx`, `actual__propose_budget_move`) queue a `pending_actions` item with a preview of the affected envelope's `beforeBalance` -> `afterBalance`.
