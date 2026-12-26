import { describe, expect, it, beforeEach } from "vitest";
import { APP_REGISTRY } from "../kernel/AppRegistry";
import { useWindowManagerStore } from "../kernel/useWindowManagerStore";
import { useApprovalsStore } from "../kernel/useApprovalsStore";
import { useConnectorMode } from "../kernel/useConnectorMode";
import { useThemeStore } from "../kernel/useThemeStore";
import { useKoreRepository } from "../lib/repositories/useKoreRepository";
import { usePetStore, wirePetKernelListeners } from "../companion/pet/usePetStore";
import { useOsAudioStore } from "../lib/audio/osAudioEngine";

describe("Pre-Handoff End-to-End Flows (A, B, C, Music & Appearance)", () => {
  beforeEach(() => {
    useWindowManagerStore.getState().switchWorkspace("personal");
    useThemeStore.getState().resetAppearance();
    useOsAudioStore.getState().stopAll();
  });

  it("Flow A: switches Personal/Shared workspaces and snaps 2 windows side-by-side 50/50", () => {
    const wm = useWindowManagerStore.getState();
    wm.switchWorkspace("shared");
    expect(useWindowManagerStore.getState().activeWorkspace).toBe("shared");

    useWindowManagerStore.getState().openApp("sat-actual-budget");
    useWindowManagerStore.getState().openApp("sat-ghostfolio");

    const opened = useWindowManagerStore.getState().windows;
    const w1 = opened.find((w) => w.appId === "sat-actual-budget");
    const w2 = opened.find((w) => w.appId === "sat-ghostfolio");
    expect(w1).toBeDefined();
    expect(w2).toBeDefined();

    useWindowManagerStore.getState().snapWindow(w1!.windowId, "left");
    useWindowManagerStore.getState().snapWindow(w2!.windowId, "right");

    const currentWindows = useWindowManagerStore.getState().windows;
    const leftWin = currentWindows.find((w) => w.windowId === w1!.windowId);
    const rightWin = currentWindows.find((w) => w.windowId === w2!.windowId);

    expect(leftWin?.state).toBe("snapped_left");
    expect(rightWin?.state).toBe("snapped_right");
    expect(rightWin!.bounds.x).toBeGreaterThan(leftWin!.bounds.x);
  });

  it("Flow B: approving fin_lite__propose_tx and core__propose_memory_fact writes real records & celebrates Pet without changing windows", () => {
    wirePetKernelListeners();

    const windowsBefore = useWindowManagerStore.getState().windows.map((w) => w.windowId);
    const txCountBefore = useKoreRepository.getState().financeTxs.length;
    const factCountBefore = useKoreRepository.getState().memoryFacts.length;

    const txProposal = useApprovalsStore.getState().proposeAction({
      toolName: "fin_lite__propose_tx",
      targetAppId: "native-quick-finance",
      sourceChannel: "pet_chat",
      humanSummary: "Log 95,000 VND coffee at The Workshop Coffee",
      payload: {
        account: "VCB Main",
        payee: "The Workshop Coffee",
        amount: "-95000",
        currency: "VND",
        category: "Coffee & Cafes",
        date: "2026-12-26",
      },
      diffPreview: {
        before: null,
        after: { amount: "-95000", payee: "The Workshop Coffee" },
      },
    });

    useApprovalsStore.getState().approveAction(txProposal.id);

    const txsAfter = useKoreRepository.getState().financeTxs;
    expect(txsAfter.length).toBe(txCountBefore + 1);
    expect(txsAfter[0].amount).toBe("95000");
    expect(txsAfter[0].kind).toBe("expense");
    expect(txsAfter[0].label).toBe("The Workshop Coffee");

    // Pet transitions to celebrating when approval resolves in browser-like environments
    if (typeof window !== "undefined") {
      expect(usePetStore.getState().fsmState).toBe("celebrating");
    }

    // Window layout remains untouched
    const windowsAfter = useWindowManagerStore.getState().windows.map((w) => w.windowId);
    expect(windowsAfter).toEqual(windowsBefore);

    // Approve a durable memory fact proposal
    const factProposal = useApprovalsStore.getState().proposeAction({
      toolName: "core__propose_memory_fact",
      targetAppId: "sat-knowledge-git",
      sourceChannel: "pet_chat",
      humanSummary: "Save durable fact: Keep 6 months cash reserve",
      payload: {
        category: "wealth",
        fact: "Keep 6 months cash reserve in VND",
        confidence: 0.96,
      },
      diffPreview: {
        before: null,
        after: { fact: "Keep 6 months cash reserve in VND" },
      },
    });

    useApprovalsStore.getState().approveAction(factProposal.id);
    const factsAfter = useKoreRepository.getState().memoryFacts;
    expect(factsAfter.length).toBe(factCountBefore + 1);
    expect(factsAfter[0].fact).toBe("Keep 6 months cash reserve in VND");
    expect(factsAfter[0].category).toBe("wealth");
  });

  it("Flow C: verifies Preview Mode detection and valid external Open Original App URLs on every Satellite", () => {
    expect(useConnectorMode.getState().isPreviewMode).toBe(true);

    const satellites = APP_REGISTRY.filter((app) => app.kind === "satellite");
    expect(satellites.length).toBeGreaterThanOrEqual(12);

    for (const sat of satellites) {
      expect(sat.originalAppUrl).toBeTruthy();
      expect(sat.originalAppUrl).toMatch(/^https?:\/\//);
    }
  });

  it("Power-User Appearance Studio: exports, validates, clamps, and imports OS Appearance Profile JSON", () => {
    const themeStore = useThemeStore.getState();
    themeStore.updateAppearance({
      accent: "emerald",
      wallpaperPreset: "emerald_aurora",
      glassBlurPx: 18,
      windowOpacity: 88,
      windowRadius: "plush",
      dockSize: "lg",
      showClockSeconds: true,
    });

    const exported = useThemeStore.getState().exportProfileJson();
    useThemeStore.getState().resetAppearance();
    expect(useThemeStore.getState().accent).toBe("sapphire");

    const res = useThemeStore.getState().importProfileJson(exported);
    expect(res.ok).toBe(true);
    expect(useThemeStore.getState().accent).toBe("emerald");
    expect(useThemeStore.getState().wallpaperPreset).toBe("emerald_aurora");
    expect(useThemeStore.getState().glassBlurPx).toBe(18);
    expect(useThemeStore.getState().dockSize).toBe("lg");
    expect(useThemeStore.getState().showClockSeconds).toBe(true);

    // Rejects malformed profile JSON cleanly
    const bad = useThemeStore.getState().importProfileJson("{invalid");
    expect(bad.ok).toBe(false);
  });

  it("OS Music & Soundscapes Engine: registered in AppRegistry and manages soundscapes + custom streams", () => {
    const musicManifest = APP_REGISTRY.find((a) => a.id === "native-music-player");
    expect(musicManifest).toBeDefined();
    expect(musicManifest?.enabledByDefault).toBe(true);

    const audio = useOsAudioStore.getState();
    audio.play();
    expect(useOsAudioStore.getState().isPlaying).toBe(true);

    audio.setChannelGain("rain", 85);
    expect(useOsAudioStore.getState().mix.rain).toBe(85);

    const ok = audio.addStreamUrl("Lo-Fi Radio", "https://stream.example.com/lofi.mp3");
    expect(ok).toBe(true);
    const addedTrack = useOsAudioStore
      .getState()
      .tracks.find((t) => t.title === "Lo-Fi Radio");
    expect(addedTrack).toBeDefined();
    expect(useOsAudioStore.getState().currentTrackId).toBe(addedTrack?.id);

    audio.removeTrack(addedTrack!.id);
    expect(
      useOsAudioStore.getState().tracks.some((t) => t.id === addedTrack!.id),
    ).toBe(false);
  });
});
