import { describe, expect, it } from "vitest";
import { useWindowManagerStore, clampBounds } from "../kernel/useWindowManagerStore";

describe("useWindowManagerStore", () => {
  it("opens, focuses, snaps left/right, minimizes, and closes windows", () => {
    const store = useWindowManagerStore.getState();
    store.openApp("sat-actual-budget");
    const win = useWindowManagerStore
      .getState()
      .windows.find((w) => w.appId === "sat-actual-budget");
    expect(win).toBeDefined();
    expect(win?.isFocused).toBe(true);

    if (!win) return;
    store.snapWindow(win.windowId, "left");
    const snappedLeft = useWindowManagerStore
      .getState()
      .windows.find((w) => w.windowId === win.windowId);
    expect(snappedLeft?.state).toBe("snapped_left");

    store.snapWindow(win.windowId, "right");
    const snappedRight = useWindowManagerStore
      .getState()
      .windows.find((w) => w.windowId === win.windowId);
    expect(snappedRight?.state).toBe("snapped_right");

    store.minimizeWindow(win.windowId);
    expect(
      useWindowManagerStore
        .getState()
        .windows.find((w) => w.windowId === win.windowId)?.state,
    ).toBe("minimized");

    store.closeWindow(win.windowId);
    expect(
      useWindowManagerStore
        .getState()
        .windows.find((w) => w.windowId === win.windowId),
    ).toBeUndefined();
  });

  it("clamps window y below menu bar", () => {
    const clamped = clampBounds(
      { x: -10, y: -50, width: 600, height: 400 },
      { width: 400, height: 300 },
      { width: 1280, height: 800 },
    );
    expect(clamped.x).toBeGreaterThanOrEqual(0);
    expect(clamped.y).toBeGreaterThanOrEqual(32);
  });
});
