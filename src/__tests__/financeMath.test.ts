import { describe, expect, it } from "vitest";
import { buildTxDedupeKey, formatMoney, splitEvenlyExact, sumExact } from "../lib/utils/finance";

describe("finance exact decimal helpers", () => {
  it("avoids IEEE-754 floating point drift on sums", () => {
    expect(sumExact(["0.1", "0.2"])).toBe("0.3");
  });

  it("splits totals evenly without losing remainder", () => {
    const shares = splitEvenlyExact("1000000", 3, 0);
    expect(shares).toEqual(["333334", "333333", "333333"]);
    expect(sumExact(shares)).toBe("1000000");
  });

  it("formats null market quotes as Quote N/A (never 0)", () => {
    expect(formatMoney(null, "USD")).toBe("Quote N/A");
  });

  it("produces deterministic transaction dedupe keys", () => {
    const k1 = buildTxDedupeKey({
      accountId: "acc1",
      date: "2026-12-26",
      amount: "-150000",
      payee: "  The  Coffee  House ",
    });
    const k2 = buildTxDedupeKey({
      accountId: "acc1",
      date: "2026-12-26",
      amount: "-150000.00",
      payee: "the coffee house",
    });
    expect(k1).toBe(k2);
  });
});
