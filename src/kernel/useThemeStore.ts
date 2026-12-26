import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { KoreTheme } from "./types";

export type AccentPresetId =
  | "sapphire"
  | "indigo"
  | "emerald"
  | "amber"
  | "rose"
  | "graphite";

export type WallpaperPresetId =
  | "sapphire_silk"
  | "emerald_aurora"
  | "midnight_rose"
  | "warm_amber"
  | "carbon_minimal";

export type WindowRadiusPreset = "sharp" | "standard" | "plush";
export type UiDensityPreset = "compact" | "standard" | "comfortable";
export type DockSizePreset = "sm" | "md" | "lg";

export interface AccentDefinition {
  id: AccentPresetId;
  label: string;
  darkHex: string;
  darkHover: string;
  darkSoft: string;
  lightHex: string;
  lightHover: string;
  lightSoft: string;
}

export const ACCENT_PRESETS: readonly AccentDefinition[] = [
  {
    id: "sapphire",
    label: "Sapphire",
    darkHex: "#0a84ff",
    darkHover: "#3399ff",
    darkSoft: "rgba(10, 132, 255, 0.18)",
    lightHex: "#007aff",
    lightHover: "#0062cc",
    lightSoft: "rgba(0, 122, 255, 0.12)",
  },
  {
    id: "indigo",
    label: "Indigo",
    darkHex: "#6366f1",
    darkHover: "#818cf8",
    darkSoft: "rgba(99, 102, 241, 0.20)",
    lightHex: "#4f46e5",
    lightHover: "#4338ca",
    lightSoft: "rgba(79, 70, 229, 0.12)",
  },
  {
    id: "emerald",
    label: "Emerald",
    darkHex: "#10b981",
    darkHover: "#34d399",
    darkSoft: "rgba(16, 185, 129, 0.18)",
    lightHex: "#059669",
    lightHover: "#047857",
    lightSoft: "rgba(5, 150, 105, 0.12)",
  },
  {
    id: "amber",
    label: "Amber",
    darkHex: "#f59e0b",
    darkHover: "#fbbf24",
    darkSoft: "rgba(245, 158, 11, 0.20)",
    lightHex: "#d97706",
    lightHover: "#b45309",
    lightSoft: "rgba(217, 119, 6, 0.12)",
  },
  {
    id: "rose",
    label: "Rose",
    darkHex: "#f43f5e",
    darkHover: "#fb7185",
    darkSoft: "rgba(244, 63, 94, 0.18)",
    lightHex: "#e11d48",
    lightHover: "#be123c",
    lightSoft: "rgba(225, 29, 72, 0.12)",
  },
  {
    id: "graphite",
    label: "Graphite",
    darkHex: "#94a3b8",
    darkHover: "#cbd5e1",
    darkSoft: "rgba(148, 163, 184, 0.20)",
    lightHex: "#475569",
    lightHover: "#334155",
    lightSoft: "rgba(71, 85, 105, 0.14)",
  },
] as const;

export interface WallpaperPaletteDefinition {
  id: WallpaperPresetId;
  label: string;
  dark: { bg: string; a: string; b: string; accent: string };
  light: { bg: string; a: string; b: string; accent: string };
}

export const WALLPAPER_PRESETS: readonly WallpaperPaletteDefinition[] = [
  {
    id: "sapphire_silk",
    label: "Sapphire Silk",
    dark: { bg: "#080c14", a: "#0e2444", b: "#142b52", accent: "#0a84ff" },
    light: { bg: "#eaf1fa", a: "#cfe2fb", b: "#dbeafe", accent: "#38bdf8" },
  },
  {
    id: "emerald_aurora",
    label: "Emerald Aurora",
    dark: { bg: "#071210", a: "#0c2e26", b: "#113a36", accent: "#10b981" },
    light: { bg: "#ecfdf5", a: "#d1fae5", b: "#ccfbf1", accent: "#059669" },
  },
  {
    id: "midnight_rose",
    label: "Midnight Rose",
    dark: { bg: "#120912", a: "#2c1330", b: "#381629", accent: "#f43f5e" },
    light: { bg: "#fdf2f8", a: "#fce7f3", b: "#ede9fe", accent: "#e11d48" },
  },
  {
    id: "warm_amber",
    label: "Warm Dusk",
    dark: { bg: "#130e08", a: "#2e1f0e", b: "#3a2514", accent: "#f59e0b" },
    light: { bg: "#fffbeb", a: "#fef3c7", b: "#ffedd5", accent: "#d97706" },
  },
  {
    id: "carbon_minimal",
    label: "Carbon Minimal",
    dark: { bg: "#0a0c10", a: "#161a22", b: "#1f242e", accent: "#64748b" },
    light: { bg: "#f1f5f9", a: "#e2e8f0", b: "#cbd5e1", accent: "#475569" },
  },
] as const;

export interface AppearancePreferences {
  theme: KoreTheme;
  accent: AccentPresetId;
  wallpaperPreset: WallpaperPresetId;
  ambient3dWallpaper: boolean;
  customWallpaperUrl: string | null;
  wallpaperDim: number;
  glassBlurPx: number;
  windowOpacity: number;
  windowRadius: WindowRadiusPreset;
  uiDensity: UiDensityPreset;
  dockSize: DockSizePreset;
  dockMagnification: boolean;
  showDesktopIcons: boolean;
  showClockSeconds: boolean;
  reducedMotion: boolean;
}

export const DEFAULT_APPEARANCE: AppearancePreferences = {
  theme: "dark_sapphire",
  accent: "sapphire",
  wallpaperPreset: "sapphire_silk",
  ambient3dWallpaper: true,
  customWallpaperUrl: null,
  wallpaperDim: 18,
  glassBlurPx: 24,
  windowOpacity: 80,
  windowRadius: "standard",
  uiDensity: "standard",
  dockSize: "md",
  dockMagnification: true,
  showDesktopIcons: true,
  showClockSeconds: false,
  reducedMotion: false,
};

function detectSystemReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function applyAppearanceToDocument(
  prefs: AppearancePreferences,
  effectiveReducedMotion: boolean,
): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.setAttribute("data-theme", prefs.theme);
  root.setAttribute("data-reduced-motion", String(effectiveReducedMotion));
  root.setAttribute("data-density", prefs.uiDensity);

  const accentDef =
    ACCENT_PRESETS.find((a) => a.id === prefs.accent) ?? ACCENT_PRESETS[0];
  const isDark = prefs.theme === "dark_sapphire";

  root.style.setProperty("--kore-accent", isDark ? accentDef.darkHex : accentDef.lightHex);
  root.style.setProperty(
    "--kore-accent-hover",
    isDark ? accentDef.darkHover : accentDef.lightHover,
  );
  root.style.setProperty(
    "--kore-accent-soft",
    isDark ? accentDef.darkSoft : accentDef.lightSoft,
  );

  const blurPx = Math.max(0, Math.min(32, Math.round(prefs.glassBlurPx)));
  root.style.setProperty("--kore-window-blur", `${blurPx}px`);

  const alpha = Math.max(0.68, Math.min(0.96, prefs.windowOpacity / 100)).toFixed(2);
  root.style.setProperty(
    "--kore-window-bg",
    isDark ? `rgba(22, 27, 38, ${alpha})` : `rgba(248, 250, 252, ${alpha})`,
  );

  const radiusPx =
    prefs.windowRadius === "sharp" ? 8 : prefs.windowRadius === "plush" ? 20 : 14;
  root.style.setProperty("--kore-radius-window", `${radiusPx}px`);

  const fontScale =
    prefs.uiDensity === "compact"
      ? "94%"
      : prefs.uiDensity === "comfortable"
        ? "105%"
        : "100%";
  root.style.fontSize = fontScale;

  const wp =
    WALLPAPER_PRESETS.find((w) => w.id === prefs.wallpaperPreset) ?? WALLPAPER_PRESETS[0];
  const pal = isDark ? wp.dark : wp.light;
  root.style.setProperty("--kore-canvas-1", pal.bg);
  root.style.setProperty("--kore-canvas-2", pal.a);
}

interface ThemeState extends AppearancePreferences {
  systemReducedMotion: boolean;
  setTheme: (theme: KoreTheme) => void;
  toggleTheme: () => void;
  setReducedMotion: (reduced: boolean) => void;
  setSystemReducedMotion: (reduced: boolean) => void;
  setAmbient3dWallpaper: (enabled: boolean) => void;
  updateAppearance: (patch: Partial<AppearancePreferences>) => void;
  resetAppearance: () => void;
  exportProfileJson: () => string;
  importProfileJson: (raw: string) => { ok: boolean; error?: string };
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      ...DEFAULT_APPEARANCE,
      systemReducedMotion: detectSystemReducedMotion(),

      setTheme: (theme) => set({ theme }),
      toggleTheme: () =>
        set((s) => ({
          theme: s.theme === "dark_sapphire" ? "light_clean" : "dark_sapphire",
        })),
      setReducedMotion: (reducedMotion) => set({ reducedMotion }),
      setSystemReducedMotion: (systemReducedMotion) => set({ systemReducedMotion }),
      setAmbient3dWallpaper: (ambient3dWallpaper) => set({ ambient3dWallpaper }),
      updateAppearance: (patch) => set(patch),
      resetAppearance: () => set({ ...DEFAULT_APPEARANCE }),

      exportProfileJson: () => {
        const s = get();
        const snapshot: AppearancePreferences = {
          theme: s.theme,
          accent: s.accent,
          wallpaperPreset: s.wallpaperPreset,
          ambient3dWallpaper: s.ambient3dWallpaper,
          customWallpaperUrl: s.customWallpaperUrl,
          wallpaperDim: s.wallpaperDim,
          glassBlurPx: s.glassBlurPx,
          windowOpacity: s.windowOpacity,
          windowRadius: s.windowRadius,
          uiDensity: s.uiDensity,
          dockSize: s.dockSize,
          dockMagnification: s.dockMagnification,
          showDesktopIcons: s.showDesktopIcons,
          showClockSeconds: s.showClockSeconds,
          reducedMotion: s.reducedMotion,
        };
        return JSON.stringify({ koremcpAppearanceProfile: "2.0", preferences: snapshot }, null, 2);
      },

      importProfileJson: (raw) => {
        try {
          const parsed = JSON.parse(raw) as {
            preferences?: Partial<AppearancePreferences>;
          };
          const prefs = parsed?.preferences;
          if (!prefs || typeof prefs !== "object") {
            return { ok: false, error: "Invalid profile JSON: missing 'preferences' object." };
          }
          const next: Partial<AppearancePreferences> = {};
          if (prefs.theme === "dark_sapphire" || prefs.theme === "light_clean") {
            next.theme = prefs.theme;
          }
          if (ACCENT_PRESETS.some((a) => a.id === prefs.accent)) {
            next.accent = prefs.accent;
          }
          if (WALLPAPER_PRESETS.some((w) => w.id === prefs.wallpaperPreset)) {
            next.wallpaperPreset = prefs.wallpaperPreset;
          }
          if (typeof prefs.ambient3dWallpaper === "boolean") {
            next.ambient3dWallpaper = prefs.ambient3dWallpaper;
          }
          if (prefs.customWallpaperUrl === null || typeof prefs.customWallpaperUrl === "string") {
            next.customWallpaperUrl = prefs.customWallpaperUrl;
          }
          if (typeof prefs.wallpaperDim === "number") {
            next.wallpaperDim = Math.max(0, Math.min(70, prefs.wallpaperDim));
          }
          if (typeof prefs.glassBlurPx === "number") {
            next.glassBlurPx = Math.max(0, Math.min(32, prefs.glassBlurPx));
          }
          if (typeof prefs.windowOpacity === "number") {
            next.windowOpacity = Math.max(68, Math.min(96, prefs.windowOpacity));
          }
          if (
            prefs.windowRadius === "sharp" ||
            prefs.windowRadius === "standard" ||
            prefs.windowRadius === "plush"
          ) {
            next.windowRadius = prefs.windowRadius;
          }
          if (
            prefs.uiDensity === "compact" ||
            prefs.uiDensity === "standard" ||
            prefs.uiDensity === "comfortable"
          ) {
            next.uiDensity = prefs.uiDensity;
          }
          if (prefs.dockSize === "sm" || prefs.dockSize === "md" || prefs.dockSize === "lg") {
            next.dockSize = prefs.dockSize;
          }
          if (typeof prefs.dockMagnification === "boolean") {
            next.dockMagnification = prefs.dockMagnification;
          }
          if (typeof prefs.showDesktopIcons === "boolean") {
            next.showDesktopIcons = prefs.showDesktopIcons;
          }
          if (typeof prefs.showClockSeconds === "boolean") {
            next.showClockSeconds = prefs.showClockSeconds;
          }
          if (typeof prefs.reducedMotion === "boolean") {
            next.reducedMotion = prefs.reducedMotion;
          }
          set(next);
          return { ok: true };
        } catch (err) {
          return {
            ok: false,
            error: err instanceof Error ? err.message : "Failed to parse JSON.",
          };
        }
      },
    }),
    {
      name: "koremcp.theme.v3",
      partialize: (state) => ({
        theme: state.theme,
        accent: state.accent,
        wallpaperPreset: state.wallpaperPreset,
        ambient3dWallpaper: state.ambient3dWallpaper,
        customWallpaperUrl: state.customWallpaperUrl,
        wallpaperDim: state.wallpaperDim,
        glassBlurPx: state.glassBlurPx,
        windowOpacity: state.windowOpacity,
        windowRadius: state.windowRadius,
        uiDensity: state.uiDensity,
        dockSize: state.dockSize,
        dockMagnification: state.dockMagnification,
        showDesktopIcons: state.showDesktopIcons,
        showClockSeconds: state.showClockSeconds,
        reducedMotion: state.reducedMotion,
      }),
    },
  ),
);

export function useEffectiveReducedMotion(): boolean {
  const reducedMotion = useThemeStore((s) => s.reducedMotion);
  const systemReducedMotion = useThemeStore((s) => s.systemReducedMotion);
  return reducedMotion || systemReducedMotion;
}
