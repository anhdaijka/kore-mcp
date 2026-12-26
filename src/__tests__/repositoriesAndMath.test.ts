import Decimal from "decimal.js";
import { describe, expect, it } from "vitest";
import { APP_REGISTRY } from "../kernel/AppRegistry";
import { useKoreRepository } from "../lib/repositories/useKoreRepository";
import {
  calculateExactGroupSettlements,
  monthlyNormalizedAmount,
} from "../lib/utils/finance";
import { exportAnkiCsv, parseAnkiCsv } from "../lib/utils/ankiCsv";
import { computeObjectiveProgress } from "../lib/utils/career";
import type { CareerObjective } from "../lib/repositories/types";

describe("Service Repository & Reset Flow", () => {
  it("hydrates, persists domain mutations, and resets cleanly to seed data", async () => {
    await useKoreRepository.getState().hydrate();
    expect(useKoreRepository.getState().hydrated).toBe(true);

    const initialCount = useKoreRepository.getState().memoryFacts.length;
    useKoreRepository.getState().setDomain("memoryFacts", (prev) => [
      {
        id: "mf-test-999",
        workspaceId: "personal",
        category: "preference",
        fact: "Unit test fact",
        confidence: 1,
        source: "vitest",
        updatedAt: "2026-12-26T00:00:00Z",
      },
      ...prev,
    ]);
    expect(useKoreRepository.getState().memoryFacts.length).toBe(initialCount + 1);

    await useKoreRepository.getState().resetDemoData();
    expect(useKoreRepository.getState().memoryFacts.length).toBe(initialCount);
    expect(
      useKoreRepository.getState().memoryFacts.some((f) => f.id === "mf-test-999"),
    ).toBe(false);
  });
});

describe("Exact Group Split & Subscription Math (decimal.js)", () => {
  it("calculates zero-drift simplified who-owes-whom settlements", () => {
    const result = calculateExactGroupSettlements(
      [
        { paidBy: "Minh", amount: "1000000", participants: ["Minh", "Linh", "Nam"] },
        { paidBy: "Linh", amount: "350000", participants: ["Minh", "Linh", "Nam"] },
      ],
      0,
    );

    expect(result.totalSpent).toBe("1350000");
    // Conservation invariant: sum of all member net balances MUST equal 0 exactly
    const balanceSum = Object.values(result.balances).reduce(
      (acc, v) => acc.plus(new Decimal(v)),
      new Decimal(0),
    );
    expect(balanceSum.toString()).toBe("0");
    expect(result.transfers.length).toBeGreaterThan(0);

    // Verify transfers clear all creditor receivables exactly
    const transferSum = result.transfers.reduce(
      (acc, t) => acc.plus(new Decimal(t.amount)),
      new Decimal(0),
    );
    const positiveSum = Object.values(result.balances)
      .map((v) => new Decimal(v))
      .filter((d) => d.gt(0))
      .reduce((acc, d) => acc.plus(d), new Decimal(0));
    expect(transferSum.toString()).toBe(positiveSum.toString());
  });

  it("normalizes yearly subscription cost to monthly exact decimal", () => {
    expect(monthlyNormalizedAmount("960000", "yearly", 0)).toBe("80000");
    expect(monthlyNormalizedAmount("249000", "monthly", 0)).toBe("249000");
  });
});

describe("Anki CSV Import / Export", () => {
  it("round-trips quoted fields, commas, and tags cleanly", () => {
    const csv = exportAnkiCsv([
      {
        front: 'Explain "zero-drift", exact math',
        back: "Use decimal.js, never IEEE-754 floats",
        deck: "Finance",
        tags: ["math", "fintech"],
      },
    ]);
    const parsed = parseAnkiCsv(csv);
    expect(parsed).toHaveLength(1);
    expect(parsed[0]?.front).toBe('Explain "zero-drift", exact math');
    expect(parsed[0]?.back).toBe("Use decimal.js, never IEEE-754 floats");
    expect(parsed[0]?.deck).toBe("Finance");
    expect(parsed[0]?.tags).toEqual(["math", "fintech"]);
  });
});

describe("Career OKR Roll-up & AppRegistry Completeness", () => {
  it("rolls up child objective completion into parent annual objective", () => {
    const objs: CareerObjective[] = [
      {
        id: "ann",
        workspaceId: "personal",
        parentId: null,
        horizon: "annual",
        periodLabel: "2027",
        title: "Annual",
        keyResults: [{ id: "k1", title: "KR", current: 50, target: 100, unit: "%" }],
      },
      {
        id: "q1",
        workspaceId: "personal",
        parentId: "ann",
        horizon: "quarterly",
        periodLabel: "Q1",
        title: "Q1",
        keyResults: [{ id: "k2", title: "KR", current: 100, target: 100, unit: "%" }],
      },
    ];
    expect(computeObjectiveProgress(objs[0], objs)).toBe(75);
  });

  it("registers all 6 OS System Apps and 5 Native Mini-Apps", () => {
    const ids = new Set(APP_REGISTRY.map((a) => a.id));
    const expectedIds = [
      "system-finder",
      "system-approvals",
      "system-activity-monitor",
      "system-app-store",
      "system-settings",
      "system-companion",
      "native-learning-srs",
      "native-reflection-habits",
      "native-quick-finance",
      "native-career-okr",
      "native-creative-studio",
    ];
    expectedIds.forEach((id) => {
      expect(ids.has(id)).toBe(true);
    });
  });
});
