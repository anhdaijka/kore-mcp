import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  KoreWindowInstance,
  SnapPreviewSide,
  WindowBounds,
  WindowStateMode,
  WorkspaceId,
  WorkspaceLayoutSnapshot,
} from "./types";
import { APP_REGISTRY, getAppManifest } from "./AppRegistry";
import osConfig from "../config/os.config.json";

export const MENU_BAR_HEIGHT = 28;
export const DOCK_SAFE_MARGIN = 92;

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
  const maxWidth = Math.max(minSize.width, viewport.width - 16);
  const maxHeight = Math.max(minSize.height, viewport.height - MENU_BAR_HEIGHT - 16);
  const width = Math.max(minSize.width, Math.min(bounds.width, maxWidth));
  const height = Math.max(minSize.height, Math.min(bounds.height, maxHeight));
  const maxX = Math.max(0, viewport.width - Math.min(140, width));
  const maxY = Math.max(MENU_BAR_HEIGHT + 4, viewport.height - 64);
  const x = Math.max(0, Math.min(bounds.x, maxX));
  const y = Math.max(MENU_BAR_HEIGHT + 4, Math.min(bounds.y, maxY));
  return { x, y, width, height };
}

function getTopVisibleWindowId(windows: KoreWindowInstance[]): string | null {
  let topId: string | null = null;
  let topZ = -1;
  for (const w of windows) {
    if (w.state !== "minimized" && w.zIndex > topZ) {
      topZ = w.zIndex;
      topId = w.windowId;
    }
  }
  return topId;
}

const defaultEnabledApps: Record<string, boolean> = Object.fromEntries(
  APP_REGISTRY.map((a) => [a.id, a.enabledByDefault]),
);

function createDefaultWorkspaces(): Record<WorkspaceId, WorkspaceLayoutSnapshot> {
  return {
    personal: {
      windows: [
        {
          windowId: "win-personal-ghostfolio",
          appId: "sat-ghostfolio",
          title: "Ghostfolio",
          bounds: { x: 96, y: 56, width: 780, height: 500 },
          zIndex: 2,
          state: "normal",
          isFocused: true,
        },
        {
          windowId: "win-personal-learning-srs",
          appId: "native-learning-srs",
          title: "Learning & SRS",
          bounds: { x: 540, y: 112, width: 640, height: 460 },
          zIndex: 1,
          state: "normal",
          isFocused: false,
        },
      ],
      pinnedDockApps: [...osConfig.shell.pinnedDockApps],
      nextZIndex: 3,
    },
    shared: {
      windows: [
        {
          windowId: "win-shared-actual-budget",
          appId: "sat-actual-budget",
          title: "Actual Budget",
          bounds: { x: 108, y: 60, width: 800, height: 500 },
          zIndex: 2,
          state: "normal",
          isFocused: true,
        },
        {
          windowId: "win-shared-approvals",
          appId: "system-approvals",
          title: "Approval Center",
          bounds: { x: 520, y: 116, width: 680, height: 460 },
          zIndex: 1,
          state: "normal",
          isFocused: false,
        },
      ],
      pinnedDockApps: [
        "system-finder",
        "sat-actual-budget",
        "native-quick-finance",
        "sat-knowledge-git",
        "system-approvals",
        "system-settings",
      ],
      nextZIndex: 3,
    },
  };
}

interface WindowManagerState {
  activeWorkspace: WorkspaceId;
  workspaces: Record<WorkspaceId, WorkspaceLayoutSnapshot>;
  windows: KoreWindowInstance[];
  pinnedDockApps: string[];
  enabledApps: Record<string, boolean>;
  nextZIndex: number;
  snapPreview: SnapPreviewSide;
  switchWorkspace: (workspaceId: WorkspaceId) => void;
  setSnapPreview: (side: SnapPreviewSide) => void;
  openApp: (appId: string, params?: Record<string, unknown>) => void;
  closeWindow: (windowId: string) => void;
  focusWindow: (windowId: string) => void;
  minimizeWindow: (windowId: string) => void;
  restoreWindow: (windowId: string) => void;
  toggleMaximize: (windowId: string) => void;
  snapWindow: (windowId: string, side: "left" | "right") => void;
  moveWindow: (windowId: string, x: number, y: number) => void;
  resizeWindow: (windowId: string, bounds: WindowBounds) => void;
  togglePinDockApp: (appId: string) => void;
  toggleEnabledApp: (appId: string) => void;
  cycleFocus: () => void;
  setWindowState: (windowId: string, state: WindowStateMode) => void;
  resetActiveWorkspace: () => void;
}

function commitWorkspace(
  state: WindowManagerState,
  patch: Partial<WorkspaceLayoutSnapshot>,
): Partial<WindowManagerState> {
  const wsId = state.activeWorkspace;
  const current = state.workspaces[wsId];
  const updated: WorkspaceLayoutSnapshot = {
    windows: patch.windows ?? current.windows,
    pinnedDockApps: patch.pinnedDockApps ?? current.pinnedDockApps,
    nextZIndex: patch.nextZIndex ?? current.nextZIndex,
  };
  return {
    windows: updated.windows,
    pinnedDockApps: updated.pinnedDockApps,
    nextZIndex: updated.nextZIndex,
    workspaces: {
      ...state.workspaces,
      [wsId]: updated,
    },
  };
}

const initialWorkspaces = createDefaultWorkspaces();

export const useWindowManagerStore = create<WindowManagerState>()(
  persist(
    (set, get) => ({
      activeWorkspace: "personal",
      workspaces: initialWorkspaces,
      windows: initialWorkspaces.personal.windows,
      pinnedDockApps: initialWorkspaces.personal.pinnedDockApps,
      enabledApps: defaultEnabledApps,
      nextZIndex: initialWorkspaces.personal.nextZIndex,
      snapPreview: null,

      switchWorkspace: (workspaceId) => {
        const state = get();
        if (state.activeWorkspace === workspaceId) return;
        const target =
          state.workspaces[workspaceId] ?? createDefaultWorkspaces()[workspaceId];
        set({
          activeWorkspace: workspaceId,
          windows: target.windows,
          pinnedDockApps: target.pinnedDockApps,
          nextZIndex: target.nextZIndex,
          snapPreview: null,
        });
      },

      setSnapPreview: (snapPreview) => set({ snapPreview }),

      openApp: (appId, params) => {
        const manifest = getAppManifest(appId);
        if (!manifest) return;
        const state = get();
        const { windows, nextZIndex } = state;
        const existing =
          manifest.singleton !== false
            ? windows.find((w) => w.appId === appId)
            : undefined;

        if (existing) {
          const nextWindows = windows.map((w) => {
            if (w.windowId !== existing.windowId) {
              return { ...w, isFocused: false };
            }
            const nextState = w.state === "minimized" ? "normal" : w.state;
            return {
              ...w,
              isFocused: true,
              zIndex: nextZIndex,
              state: nextState,
              params: params ? { ...(w.params ?? {}), ...params } : w.params,
            };
          });
          set(
            commitWorkspace(state, {
              windows: nextWindows,
              nextZIndex: nextZIndex + 1,
            }),
          );
          return;
        }

        const vp = getViewport();
        const offset = (windows.length % 6) * 26;
        const rawBounds: WindowBounds = {
          x: Math.round((vp.width - manifest.defaultSize.width) / 2) + offset - 40,
          y: Math.max(
            MENU_BAR_HEIGHT + 20,
            Math.round(
              (vp.height - manifest.defaultSize.height - DOCK_SAFE_MARGIN) / 2,
            ) +
              offset -
              16,
          ),
          width: manifest.defaultSize.width,
          height: manifest.defaultSize.height,
        };
        const newWindow: KoreWindowInstance = {
          windowId: `win-${state.activeWorkspace}-${appId}-${Date.now()}`,
          appId,
          title: manifest.title,
          bounds: clampBounds(rawBounds, manifest.minSize, vp),
          zIndex: nextZIndex,
          state: "normal",
          isFocused: true,
          params,
        };

        set(
          commitWorkspace(state, {
            windows: [
              ...windows.map((w) => ({ ...w, isFocused: false })),
              newWindow,
            ],
            nextZIndex: nextZIndex + 1,
          }),
        );
      },

      closeWindow: (windowId) => {
        const state = get();
        const remaining = state.windows.filter((w) => w.windowId !== windowId);
        const topId = getTopVisibleWindowId(remaining);
        set(
          commitWorkspace(state, {
            windows: remaining.map((w) => ({
              ...w,
              isFocused: w.windowId === topId,
            })),
          }),
        );
      },

      focusWindow: (windowId) => {
        const state = get();
        const target = state.windows.find((w) => w.windowId === windowId);
        if (!target) return;
        const nextWindows = state.windows.map((w) => ({
          ...w,
          isFocused: w.windowId === windowId,
          zIndex: w.windowId === windowId ? state.nextZIndex : w.zIndex,
          state:
            w.windowId === windowId && w.state === "minimized"
              ? "normal"
              : w.state,
        }));
        set(
          commitWorkspace(state, {
            windows: nextWindows,
            nextZIndex: state.nextZIndex + 1,
          }),
        );
      },

      minimizeWindow: (windowId) => {
        const state = get();
        const nextBase = state.windows.map((w) =>
          w.windowId === windowId
            ? { ...w, state: "minimized" as const, isFocused: false }
            : w,
        );
        const topId = getTopVisibleWindowId(nextBase);
        const nextWindows = nextBase.map((w) => ({
          ...w,
          isFocused: w.windowId === topId,
        }));
        set(commitWorkspace(state, { windows: nextWindows }));
      },

      restoreWindow: (windowId) => {
        const state = get();
        const nextWindows = state.windows.map((w) => {
          if (w.windowId !== windowId) return { ...w, isFocused: false };
          const manifest = getAppManifest(w.appId);
          const minSize = manifest?.minSize ?? { width: 420, height: 300 };
          if (w.state === "minimized") {
            return {
              ...w,
              state: "normal" as const,
              isFocused: true,
              zIndex: state.nextZIndex,
            };
          }
          return {
            ...w,
            state: "normal" as const,
            bounds: w.restoreBounds
              ? clampBounds(w.restoreBounds, minSize)
              : w.bounds,
            restoreBounds: undefined,
            isFocused: true,
            zIndex: state.nextZIndex,
          };
        });
        set(
          commitWorkspace(state, {
            windows: nextWindows,
            nextZIndex: state.nextZIndex + 1,
          }),
        );
      },

      toggleMaximize: (windowId) => {
        const state = get();
        const nextWindows = state.windows.map((w) => {
          if (w.windowId !== windowId) return { ...w, isFocused: false };
          const manifest = getAppManifest(w.appId);
          const minSize = manifest?.minSize ?? { width: 420, height: 300 };

          if (w.state === "maximized") {
            return {
              ...w,
              state: "normal" as const,
              bounds: w.restoreBounds
                ? clampBounds(w.restoreBounds, minSize)
                : w.bounds,
              restoreBounds: undefined,
              isFocused: true,
              zIndex: state.nextZIndex,
            };
          }

          return {
            ...w,
            state: "maximized" as const,
            restoreBounds: w.restoreBounds ?? { ...w.bounds },
            isFocused: true,
            zIndex: state.nextZIndex,
          };
        });
        set(
          commitWorkspace(state, {
            windows: nextWindows,
            nextZIndex: state.nextZIndex + 1,
          }),
        );
      },

      snapWindow: (windowId, side) => {
        const state = get();
        const vp = getViewport();
        const gap = 8;
        const halfWidth = Math.max(360, Math.floor((vp.width - gap * 3) / 2));
        const height = Math.max(
          360,
          vp.height - MENU_BAR_HEIGHT - DOCK_SAFE_MARGIN - gap,
        );

        const nextWindows = state.windows.map((w) => {
          if (w.windowId !== windowId) return { ...w, isFocused: false };
          const savedRestore =
            w.state === "normal"
              ? { ...w.bounds }
              : (w.restoreBounds ?? { ...w.bounds });
          return {
            ...w,
            state:
              side === "left"
                ? ("snapped_left" as const)
                : ("snapped_right" as const),
            restoreBounds: savedRestore,
            isFocused: true,
            zIndex: state.nextZIndex,
            bounds: {
              x: side === "left" ? gap : halfWidth + gap * 2,
              y: MENU_BAR_HEIGHT + gap,
              width: halfWidth,
              height,
            },
          };
        });

        set({
          ...commitWorkspace(state, {
            windows: nextWindows,
            nextZIndex: state.nextZIndex + 1,
          }),
          snapPreview: null,
        });
      },

      moveWindow: (windowId, x, y) => {
        const state = get();
        const nextWindows = state.windows.map((w) => {
          if (w.windowId !== windowId) return w;
          const manifest = getAppManifest(w.appId);
          const minSize = manifest?.minSize ?? { width: 400, height: 280 };
          const wasSnappedOrMax =
            w.state === "maximized" ||
            w.state === "snapped_left" ||
            w.state === "snapped_right";
          const targetSize =
            wasSnappedOrMax && w.restoreBounds
              ? { width: w.restoreBounds.width, height: w.restoreBounds.height }
              : { width: w.bounds.width, height: w.bounds.height };

          return {
            ...w,
            state: wasSnappedOrMax ? ("normal" as const) : w.state,
            restoreBounds: wasSnappedOrMax ? undefined : w.restoreBounds,
            bounds: clampBounds({ x, y, ...targetSize }, minSize),
          };
        });
        set(commitWorkspace(state, { windows: nextWindows }));
      },

      resizeWindow: (windowId, bounds) => {
        const state = get();
        const nextWindows = state.windows.map((w) => {
          if (w.windowId !== windowId) return w;
          const manifest = getAppManifest(w.appId);
          const minSize = manifest?.minSize ?? { width: 400, height: 280 };
          return {
            ...w,
            state: "normal" as const,
            restoreBounds: undefined,
            bounds: clampBounds(bounds, minSize),
          };
        });
        set(commitWorkspace(state, { windows: nextWindows }));
      },

      setWindowState: (windowId, nextState) => {
        const state = get();
        const nextWindows = state.windows.map((w) =>
          w.windowId === windowId ? { ...w, state: nextState } : w,
        );
        set(commitWorkspace(state, { windows: nextWindows }));
      },

      togglePinDockApp: (appId) => {
        const state = get();
        const exists = state.pinnedDockApps.includes(appId);
        const nextPinned = exists
          ? state.pinnedDockApps.filter((id) => id !== appId)
          : [...state.pinnedDockApps, appId];
        set(commitWorkspace(state, { pinnedDockApps: nextPinned }));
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

      resetActiveWorkspace: () => {
        const state = get();
        const defaults = createDefaultWorkspaces()[state.activeWorkspace];
        set(commitWorkspace(state, defaults));
      },
    }),
    {
      name: "koremcp.window-manager.v3",
      partialize: (state) => ({
        activeWorkspace: state.activeWorkspace,
        workspaces: state.workspaces,
        enabledApps: state.enabledApps,
      }),
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<WindowManagerState> | undefined;
        if (!persisted || !persisted.workspaces) {
          return currentState;
        }
        const activeWs: WorkspaceId =
          persisted.activeWorkspace === "shared" ? "shared" : "personal";
        const mergedWorkspaces: Record<WorkspaceId, WorkspaceLayoutSnapshot> = {
          personal:
            persisted.workspaces.personal ?? currentState.workspaces.personal,
          shared: persisted.workspaces.shared ?? currentState.workspaces.shared,
        };
        const activeSnapshot = mergedWorkspaces[activeWs];
        return {
          ...currentState,
          activeWorkspace: activeWs,
          workspaces: mergedWorkspaces,
          windows: activeSnapshot.windows,
          pinnedDockApps: activeSnapshot.pinnedDockApps,
          nextZIndex: activeSnapshot.nextZIndex,
          enabledApps: {
            ...currentState.enabledApps,
            ...(persisted.enabledApps ?? {}),
          },
          snapPreview: null,
        };
      },
    },
  ),
);
