import { describe, expect, it } from "vitest";
import { ghostfolioAdapter } from "../lib/connectors/ghostfolio";
import { actualAdapter } from "../lib/connectors/actual";
import { karakeepAdapter } from "../lib/connectors/karakeep";

describe("satellite mock connectors", () => {
  it("returns ghostfolio mock holdings with missing quote strictly null", async () => {
    const res = await ghostfolioAdapter.fetch("mock");
    expect(res.source).toBe("mock");
    expect(res.data.holdings.length).toBeGreaterThan(0);

    const missing = res.data.holdings.find((h) => h.symbol === "PRIVATE-SEED");
    expect(missing).toBeDefined();
    expect(missing?.marketPrice).toBeNull();
    expect(missing?.marketValueUsd).toBeNull();
    expect(missing?.asOf).toBeNull();
  });

  it("returns actual mock envelopes and transactions", async () => {
    const res = await actualAdapter.fetch("mock");
    expect(res.source).toBe("mock");
    expect(res.data.envelopes.length).toBeGreaterThan(0);
    expect(res.data.transactions.length).toBeGreaterThan(0);
  });

  it("returns karakeep mock bookmarks", async () => {
    const res = await karakeepAdapter.fetch("mock");
    expect(res.source).toBe("mock");
    expect(res.data.length).toBeGreaterThan(0);
  });
});
