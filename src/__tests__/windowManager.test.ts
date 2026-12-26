import { describe, expect, it } from "vitest";
import {
  useWindowManagerStore,
  clampBounds,
  MENU_BAR_HEIGHT,
} from "../kernel/useWindowManagerStore";
import { useCaptureInboxStore } from "../kernel/useCaptureInboxStore";
import { kernelBus } from "../kernel/kernelBus";

describe("useWindowManagerStore", () => {
  it("opens, focuses, snaps left/right with restoreBounds, minimizes with focus handoff, and closes windows", () => {
    const store = useWindowManagerStore.getState();
    store.switchWorkspace("personal");
    store.openApp("sat-actual-budget");
    const win = useWindowManagerStore
      .getState()
      .windows.find((w) => w.appId === "sat-actual-budget");
    expect(win).toBeDefined();
    expect(win?.isFocused).toBe(true);

    if (!win) return;
    const initialBounds = { ...win.bounds };

    store.snapWindow(win.windowId, "left");
    const snappedLeft = useWindowManagerStore
      .getState()
      .windows.find((w) => w.windowId === win.windowId);
    expect(snappedLeft?.state).toBe("snapped_left");
    expect(snappedLeft?.restoreBounds).toEqual(initialBounds);

    store.snapWindow(win.windowId, "right");
    const snappedRight = useWindowManagerStore
      .getState()
      .windows.find((w) => w.windowId === win.windowId);
    expect(snappedRight?.state).toBe("snapped_right");
    expect(snappedRight?.restoreBounds).toEqual(initialBounds);

    store.restoreWindow(win.windowId);
    const restored = useWindowManagerStore
      .getState()
      .windows.find((w) => w.windowId === win.windowId);
    expect(restored?.state).toBe("normal");
    expect(restored?.bounds.width).toBe(initialBounds.width);

    store.toggleMaximize(win.windowId);
    const maximized = useWindowManagerStore
      .getState()
      .windows.find((w) => w.windowId === win.windowId);
    expect(maximized?.state).toBe("maximized");
    expect(maximized?.restoreBounds).toBeDefined();

    store.toggleMaximize(win.windowId);
    const unmaximized = useWindowManagerStore
      .getState()
      .windows.find((w) => w.windowId === win.windowId);
    expect(unmaximized?.state).toBe("normal");

    store.minimizeWindow(win.windowId);
    const afterMin = useWindowManagerStore.getState().windows;
    expect(afterMin.find((w) => w.windowId === win.windowId)?.state).toBe("minimized");
    // Focus should automatically hand off to another visible window
    expect(afterMin.some((w) => w.state !== "minimized" && w.isFocused)).toBe(true);

    store.closeWindow(win.windowId);
    expect(
      useWindowManagerStore
        .getState()
        .windows.find((w) => w.windowId === win.windowId),
    ).toBeUndefined();
  });

  it("isolates open windows and pinned Dock apps per workspace", () => {
    const store = useWindowManagerStore.getState();
    store.switchWorkspace("personal");
    store.openApp("sat-karakeep");
    expect(
      useWindowManagerStore.getState().windows.some((w) => w.appId === "sat-karakeep"),
    ).toBe(true);

    store.switchWorkspace("shared");
    expect(useWindowManagerStore.getState().activeWorkspace).toBe("shared");
    expect(
      useWindowManagerStore.getState().windows.some((w) => w.appId === "sat-karakeep"),
    ).toBe(false);

    store.togglePinDockApp("sat-karakeep");
    expect(useWindowManagerStore.getState().pinnedDockApps).toContain("sat-karakeep");

    store.switchWorkspace("personal");
    expect(
      useWindowManagerStore.getState().windows.some((w) => w.appId === "sat-karakeep"),
    ).toBe(true);
  });

  it("clamps window y below menu bar and respects minSize", () => {
    const clamped = clampBounds(
      { x: -10, y: -50, width: 200, height: 100 },
      { width: 400, height: 300 },
      { width: 1280, height: 800 },
    );
    expect(clamped.x).toBeGreaterThanOrEqual(0);
    expect(clamped.y).toBeGreaterThanOrEqual(MENU_BAR_HEIGHT + 4);
    expect(clamped.width).toBe(400);
    expect(clamped.height).toBe(300);
  });
});

describe("useCaptureInboxStore & kernelBus", () => {
  it("submits quick capture into workspace inbox and emits typed kernelBus event", () => {
    const received: string[] = [];
    const off = kernelBus.on("kore:capture-submitted", ({ text, workspaceId }) => {
      received.push(`${workspaceId}:${text}`);
    });

    const created = useCaptureInboxStore.getState().submitCapture({
      text: "Check Apple HIG vibrancy tokens",
      source: "spotlight",
      workspaceId: "personal",
    });

    off();

    expect(created).not.toBeNull();
    expect(received).toEqual(["personal:Check Apple HIG vibrancy tokens"]);
    expect(
      useCaptureInboxStore.getState().items.some((i) => i.id === created?.id),
    ).toBe(true);
  });
});
