import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { KoreTheme } from "./types";

interface ThemeState {
  theme: KoreTheme;
  reducedMotion: boolean;
  ambient3dWallpaper: boolean;
  setTheme: (theme: KoreTheme) => void;
  toggleTheme: () => void;
  setReducedMotion: (reduced: boolean) => void;
  setAmbient3dWallpaper: (enabled: boolean) => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: "dark_sapphire",
      reducedMotion: false,
      ambient3dWallpaper: true,
      setTheme: (theme) => set({ theme }),
      toggleTheme: () =>
        set((s) => ({
          theme: s.theme === "dark_sapphire" ? "light_clean" : "dark_sapphire",
        })),
      setReducedMotion: (reducedMotion) => set({ reducedMotion }),
      setAmbient3dWallpaper: (ambient3dWallpaper) => set({ ambient3dWallpaper }),
    }),
    { name: "koremcp.theme.v2" },
  ),
);
