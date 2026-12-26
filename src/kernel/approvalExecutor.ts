import Decimal from "decimal.js";
import type { PendingActionItem } from "./types";
import { useWindowManagerStore } from "./useWindowManagerStore";
import { useKoreRepository } from "../lib/repositories/useKoreRepository";
import type { FinanceLiteTx, MemoryFact } from "../lib/repositories/types";

const MEMORY_CATEGORIES: readonly MemoryFact["category"][] = [
  "preference",
  "wealth",
  "workflow",
  "learning",
  "personal",
];

function normalizeMemoryCategory(raw: unknown): MemoryFact["category"] {
  if (typeof raw !== "string") return "preference";
  const lower = raw.toLowerCase();
  if (lower.includes("wealth") || lower.includes("fin")) return "wealth";
  if (lower.includes("work") || lower.includes("dev")) return "workflow";
  if (lower.includes("learn") || lower.includes("study")) return "learning";
  if (lower.includes("person") || lower.includes("life")) return "personal";
  const exact = MEMORY_CATEGORIES.find((c) => c === lower);
  return exact ?? "preference";
}

function parseExactDecimal(raw: unknown): Decimal {
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return new Decimal(raw);
  }
  if (typeof raw === "string") {
    const cleaned = raw.replace(/,/g, "").trim();
    if (cleaned.length > 0) {
      try {
        return new Decimal(cleaned);
      } catch {
        return new Decimal(0);
      }
    }
  }
  return new Decimal(0);
}

/**
 * Executes an approved mutating AI proposal against the local KoreRepository
 * without stealing focus or altering the user's active OS window layout.
 */
export function executeApprovedAction(action: PendingActionItem): void {
  const workspaceId = useWindowManagerStore.getState().activeWorkspace;
  const repo = useKoreRepository.getState();

  if (action.toolName === "fin_lite__propose_tx") {
    const p = action.payload;
    const dec = parseExactDecimal(p.amount);
    const kind: FinanceLiteTx["kind"] = dec.isNegative() ? "expense" : "income";
    const absAmount = dec.abs().toFixed(0);
    const payee =
      typeof p.payee === "string" && p.payee.trim()
        ? p.payee.trim()
        : action.humanSummary;
    const category =
      typeof p.category === "string" && p.category.trim()
        ? p.category.trim()
        : "General";
    const account =
      typeof p.account === "string" && p.account.trim()
        ? p.account.trim()
        : "VCB Main";
    const currency =
      typeof p.currency === "string" && p.currency.trim()
        ? p.currency.trim()
        : "VND";
    const date =
      typeof p.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(p.date)
        ? p.date
        : new Date().toISOString().slice(0, 10);

    const nextTx: FinanceLiteTx = {
      id: `tx-approved-${action.id}`,
      workspaceId,
      kind,
      label: payee,
      amount: absAmount,
      currency,
      category,
      account,
      date,
    };

    repo.setDomain("financeTxs", (prev) => [nextTx, ...prev]);
    return;
  }

  if (action.toolName === "core__propose_memory_fact") {
    const p = action.payload;
    const factText =
      typeof p.fact === "string" && p.fact.trim()
        ? p.fact.trim()
        : action.humanSummary;
    const confidence =
      typeof p.confidence === "number" && Number.isFinite(p.confidence)
        ? Math.max(0.1, Math.min(1, p.confidence))
        : 0.9;
    const source =
      typeof p.source === "string" && p.source.trim()
        ? p.source.trim()
        : "approved_proposal";

    const nextFact: MemoryFact = {
      id: `mf-approved-${action.id}`,
      workspaceId,
      category: normalizeMemoryCategory(p.category),
      fact: factText,
      confidence,
      source,
      updatedAt: new Date().toISOString(),
    };

    repo.setDomain("memoryFacts", (prev) => [nextFact, ...prev]);
  }
}
