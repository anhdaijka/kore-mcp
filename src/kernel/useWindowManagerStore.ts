import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { KoreWindowInstance, WindowBounds, WindowStateMode } from "./types";
import { APP_REGISTRY, getAppManifest } from "./AppRegistry";
import osConfig from "../config/os.config.json";

export const MENU_BAR_HEIGHT = 28;
export const DOCK_SAFE_MARGIN = 86;

function getViewport(): { width: number; height: number } {
  if (typeof window === "undefined") {
    return { width: 1440, height: 900 };
  }
  return { width: window.innerWidth, height: window.innerHeight };
}

export function clampBounds(
  bounds: WindowBounds,
  minSize: { width: number; height: number },
  viewport = getViewport(),
): WindowBounds {
  const width = Math.max(minSize.width, Math.min(bounds.width, Math.max(minSize.width, viewport.width - 16)));
  const height = Math.max(minSize.height, Math.min(bounds.height, Math.max(minSize.height, viewport.height - MENU_BAR_HEIGHT - 16)));
  const x = Math.max(0, Math.min(bounds.x, Math.max(0, viewport.width - 120)));
  const y = Math.max(MENU_BAR_HEIGHT + 4, Math.min(bounds.y, Math.max(MENU_BAR_HEIGHT + 4, viewport.height - 60)));
  return { x, y, width, height };
}

interface WindowManagerState {
  windows: KoreWindowInstance[];
  pinnedDockApps: string[];
  enabledApps: Record<string, boolean>;
  nextZIndex: number;
  openApp: (appId: string, params?: Record<string, unknown>) => void;
  closeWindow: (windowId: string) => void;
  focusWindow: (windowId: string) => void;
  minimizeWindow: (windowId: string) => void;
  toggleMaximize: (windowId: string) => void;
  snapWindow: (windowId: string, side: "left" | "right") => void;
  moveWindow: (windowId: string, x: number, y: number) => void;
  resizeWindow: (windowId: string, bounds: WindowBounds) => void;
  togglePinDockApp: (appId: string) => void;
  toggleEnabledApp: (appId: string) => void;
  cycleFocus: () => void;
  setWindowState: (windowId: string, state: WindowStateMode) => void;
}

const defaultEnabledApps: Record<string, boolean> = Object.fromEntries(
  APP_REGISTRY.map((a) => [a.id, a.enabledByDefault]),
);

const initialWindows: KoreWindowInstance[] = [
  {
    windowId: "win-sat-ghostfolio",
    appId: "sat-ghostfolio",
    title: "Ghostfolio",
    bounds: { x: 84, y: 68, width: 760, height: 490 },
    zIndex: 2,
    state: "normal",
    isFocused: true,
  },
  {
    windowId: "win-native-learning-srs",
    appId: "native-learning-srs",
    title: "Learning & SRS",
    bounds: { x: 520, y: 120, width: 640, height: 450 },
    zIndex: 1,
    state: "normal",
    isFocused: false,
  },
];

export const useWindowManagerStore = create<WindowManagerState>()(
  persist(
    (set, get) => ({
      windows: initialWindows,
      pinnedDockApps: [...osConfig.shell.pinnedDockApps],
      enabledApps: defaultEnabledApps,
      nextZIndex: 3,

      openApp: (appId, params) => {
        const manifest = getAppManifest(appId);
        if (!manifest) return;
        const { windows, nextZIndex } = get();
        const existing =
          manifest.singleton !== false
            ? windows.find((w) => w.appId === appId)
            : undefined;

        if (existing) {
          set({
            windows: windows.map((w) => ({
              ...w,
              isFocused: w.windowId === existing.windowId,
              zIndex: w.windowId === existing.windowId ? nextZIndex : w.zIndex,
              state:
                w.windowId === existing.windowId && w.state === "minimized"
                  ? "normal"
                  : w.state,
              params: w.windowId === existing.windowId && params ? params : w.params,
            })),
            nextZIndex: nextZIndex + 1,
          });
          return;
        }

        const vp = getViewport();
        const offset = (windows.length % 6) * 26;
        const rawBounds: WindowBounds = {
          x: Math.round((vp.width - manifest.defaultSize.width) / 2) + offset - 40,
          y: Math.max(MENU_BAR_HEIGHT + 24, Math.round((vp.height - manifest.defaultSize.height - DOCK_SAFE_MARGIN) / 2) + offset - 20),
          width: manifest.defaultSize.width,
          height: manifest.defaultSize.height,
        };
        const newWindow: KoreWindowInstance = {
          windowId: `win-${appId}-${Date.now()}`,
          appId,
          title: manifest.title,
          bounds: clampBounds(rawBounds, manifest.minSize, vp),
          zIndex: nextZIndex,
          state: "normal",
          isFocused: true,
          params,
        };

        set({
          windows: [
            ...windows.map((w) => ({ ...w, isFocused: false })),
            newWindow,
          ],
          nextZIndex: nextZIndex + 1,
        });
      },

      closeWindow: (windowId) => {
        const remaining = get().windows.filter((w) => w.windowId !== windowId);
        let topId: string | null = null;
        let topZ = -1;
        for (const w of remaining) {
          if (w.state !== "minimized" && w.zIndex > topZ) {
            topZ = w.zIndex;
            topId = w.windowId;
          }
        }
        set({
          windows: remaining.map((w) => ({
            ...w,
            isFocused: w.windowId === topId,
          })),
        });
      },

      focusWindow: (windowId) => {
        const { windows, nextZIndex } = get();
        set({
          windows: windows.map((w) => ({
            ...w,
            isFocused: w.windowId === windowId,
            zIndex: w.windowId === windowId ? nextZIndex : w.zIndex,
          })),
          nextZIndex: nextZIndex + 1,
        });
      },

      minimizeWindow: (windowId) => {
        set((state) => ({
          windows: state.windows.map((w) =>
            w.windowId === windowId
              ? { ...w, state: "minimized", isFocused: false }
              : w,
          ),
        }));
      },

      toggleMaximize: (windowId) => {
        set((state) => ({
          windows: state.windows.map((w) => {
            if (w.windowId !== windowId) return w;
            return {
              ...w,
              state: w.state === "maximized" ? "normal" : "maximized",
              isFocused: true,
            };
          }),
        }));
      },

      snapWindow: (windowId, side) => {
        const vp = getViewport();
        const halfWidth = Math.floor((vp.width - 24) / 2);
        const height = Math.max(360, vp.height - MENU_BAR_HEIGHT - DOCK_SAFE_MARGIN - 8);
        set((state) => ({
          windows: state.windows.map((w) => {
            if (w.windowId !== windowId) return { ...w, isFocused: false };
            return {
              ...w,
              state: side === "left" ? "snapped_left" : "snapped_right",
              isFocused: true,
              zIndex: state.nextZIndex,
              bounds: {
                x: side === "left" ? 8 : halfWidth + 16,
                y: MENU_BAR_HEIGHT + 8,
                width: halfWidth,
                height,
              },
            };
          }),
          nextZIndex: state.nextZIndex + 1,
        }));
      },

      moveWindow: (windowId, x, y) => {
        set((state) => ({
          windows: state.windows.map((w) => {
            if (w.windowId !== windowId) return w;
            const manifest = getAppManifest(w.appId);
            const minSize = manifest?.minSize ?? { width: 400, height: 280 };
            return {
              ...w,
              state: w.state === "maximized" || w.state.startsWith("snapped") ? "normal" : w.state,
              bounds: clampBounds({ ...w.bounds, x, y }, minSize),
            };
          }),
        }));
      },

      resizeWindow: (windowId, bounds) => {
        set((state) => ({
          windows: state.windows.map((w) => {
            if (w.windowId !== windowId) return w;
            const manifest = getAppManifest(w.appId);
            const minSize = manifest?.minSize ?? { width: 400, height: 280 };
            return {
              ...w,
              state: "normal",
              bounds: clampBounds(bounds, minSize),
            };
          }),
        }));
      },

      setWindowState: (windowId, nextState) => {
        set((state) => ({
          windows: state.windows.map((w) =>
            w.windowId === windowId ? { ...w, state: nextState } : w,
          ),
        }));
      },

      togglePinDockApp: (appId) => {
        set((state) => {
          const exists = state.pinnedDockApps.includes(appId);
          return {
            pinnedDockApps: exists
              ? state.pinnedDockApps.filter((id) => id !== appId)
              : [...state.pinnedDockApps, appId],
          };
        });
      },

      toggleEnabledApp: (appId) => {
        set((state) => ({
          enabledApps: {
            ...state.enabledApps,
            [appId]: !(state.enabledApps[appId] ?? true),
          },
        }));
      },

      cycleFocus: () => {
        const visible = get().windows.filter((w) => w.state !== "minimized");
        if (visible.length < 2) return;
        const sorted = [...visible].sort((a, b) => a.zIndex - b.zIndex);
        get().focusWindow(sorted[0].windowId);
      },
    }),
    {
      name: "koremcp.window-manager.v2",
      partialize: (state) => ({
        pinnedDockApps: state.pinnedDockApps,
        enabledApps: state.enabledApps,
      }),
    },
  ),
);
