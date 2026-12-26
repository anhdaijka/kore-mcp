import { describe, expect, it, vi } from "vitest";
import { APP_REGISTRY } from "../kernel/AppRegistry";
import { kernelBus } from "../kernel/kernelBus";
import osConfig from "../config/os.config.json";
import { actualAdapter } from "../lib/connectors/actual";
import { ghostfolioAdapter } from "../lib/connectors/ghostfolio";
import { knowledgeAdapter } from "../lib/connectors/knowledge";
import { karakeepAdapter } from "../lib/connectors/karakeep";
import { devHubAdapter } from "../lib/connectors/devhub";
import { monicaAdapter } from "../lib/connectors/monica";
import { ryotAdapter, type RyotMediaType } from "../lib/connectors/ryot";
import { daysUntilExpiration, paperlessAdapter } from "../lib/connectors/paperless";
import { homeboxAdapter } from "../lib/connectors/homebox";
import { commsFocusAdapter } from "../lib/connectors/commsFocus";
import { mealieAdapter } from "../lib/connectors/mealie";
import { planeAdapter } from "../lib/connectors/plane";

const ALL_EXPECTED_SATELLITE_APP_IDS = [
  "sat-actual-budget",
  "sat-ghostfolio",
  "sat-knowledge-git",
  "sat-karakeep",
  "sat-dev-hub",
  "sat-monica-crm",
  "sat-ryot-fitness-media",
  "sat-paperless-vault",
  "sat-homebox-inventory",
  "sat-time-comms-focus",
  "sat-mealie-recipes",
  "sat-plane-projects",
] as const;

describe("Tier-1, Tier-2, and Tier-3 Satellite Connectors & Registry", () => {
  it("registers and enables all 12 satellite OS windows in APP_REGISTRY and os.config.json", () => {
    const registryIds = new Set(APP_REGISTRY.map((a) => a.id));
    for (const id of ALL_EXPECTED_SATELLITE_APP_IDS) {
      expect(registryIds.has(id)).toBe(true);
      const manifest = APP_REGISTRY.find((a) => a.id === id);
      expect(manifest?.kind).toBe("satellite");
      expect(manifest?.enabledByDefault).toBe(true);
      expect(manifest?.originalAppUrl).toBeTruthy();

      const cfg = osConfig.apps[id as keyof typeof osConfig.apps];
      expect(cfg?.enabled).toBe(true);
    }
  });

  it("returns deterministic mock data with status 'mock' across all 12 adapters", async () => {
    const adapters = [
      actualAdapter,
      ghostfolioAdapter,
      knowledgeAdapter,
      karakeepAdapter,
      devHubAdapter,
      monicaAdapter,
      ryotAdapter,
      paperlessAdapter,
      homeboxAdapter,
      commsFocusAdapter,
      mealieAdapter,
      planeAdapter,
    ];

    for (const adapter of adapters) {
      const res = await adapter.fetch("mock");
      expect(res.source).toBe("mock");
      expect(res.status).toBe("mock");
      expect(res.asOf).toBeTruthy();
      expect(res.data).toBeTruthy();
    }
  });

  it("falls back cleanly to status 'offline' with warning when live endpoint fails", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValueOnce(new Error("ECONNREFUSED"));
    try {
      const res = await monicaAdapter.fetch("live", "http://127.0.0.1:9999");
      expect(res.source).toBe("mock");
      expect(res.status).toBe("offline");
      expect(res.warning).toContain("ECONNREFUSED");
      expect(res.data.length).toBeGreaterThan(0);
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it("enforces Ghostfolio allocation drift and explicit null on unquoted holdings", async () => {
    const res = await ghostfolioAdapter.fetch("mock");
    expect(res.data.allocation.every((a) => typeof a.actualPct === "number" && typeof a.targetPct === "number")).toBe(true);
    const unquoted = res.data.holdings.find((h) => h.symbol === "PRIVATE-SEED");
    expect(unquoted?.marketPrice).toBeNull();
    expect(unquoted?.marketValueUsd).toBeNull();
    expect(unquoted?.allocationPct).toBeNull();
    expect(unquoted?.asOf).toBeNull();
  });

  it("covers all 8 media types in Ryot Media Shelf", async () => {
    const res = await ryotAdapter.fetch("mock");
    const types = new Set(res.data.media.map((m) => m.type));
    const expected: RyotMediaType[] = [
      "book",
      "movie",
      "tv",
      "game",
      "anime",
      "manga",
      "podcast",
      "music",
    ];
    for (const t of expected) {
      expect(types.has(t)).toBe(true);
    }
  });

  it("covers 7-day, 30-day, and 90-day expiration radar bands in Paperless-ngx", async () => {
    const res = await paperlessAdapter.fetch("mock");
    const days = res.data
      .map((doc) => daysUntilExpiration(doc.expiresAt))
      .filter((d): d is number => d !== null);

    expect(days.some((d) => d <= 7)).toBe(true);
    expect(days.some((d) => d > 7 && d <= 30)).toBe(true);
    expect(days.some((d) => d > 30 && d <= 90)).toBe(true);
  });

  it("emits Mealie shopping list cross-action events cleanly over kernelBus", () => {
    const received: Array<{ action: string; count: number }> = [];
    const off = kernelBus.on("kore:cross-action", (evt) => {
      if (evt.action === "mealie:send-shopping-list") {
        const ingredients = Array.isArray(evt.payload?.ingredients)
          ? evt.payload.ingredients
          : [];
        received.push({ action: evt.action, count: ingredients.length });
      }
    });

    try {
      kernelBus.emit("kore:cross-action", {
        fromApp: "sat-mealie-recipes",
        targetApp: "system-finder",
        action: "mealie:send-shopping-list",
        payload: {
          recipeTitle: "Crispy Miso-Glazed Air Fryer Salmon Bowl",
          ingredients: ["350g salmon fillets", "2 tbsp white miso paste"],
          workspaceId: "shared",
        },
      });
      expect(received).toEqual([{ action: "mealie:send-shopping-list", count: 2 }]);
    } finally {
      off();
    }
  });
});
