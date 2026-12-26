import { useRef, useState } from "react";
import {
  Check,
  Download,
  Image as ImageIcon,
  Keyboard,
  LayoutGrid,
  Monitor,
  Palette,
  RotateCcw,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import {
  ACCENT_PRESETS,
  useThemeStore,
  WALLPAPER_PRESETS,
  type DockSizePreset,
  type UiDensityPreset,
  type WindowRadiusPreset,
} from "../../kernel/useThemeStore";
import { usePetStore } from "../../companion/pet/usePetStore";

const SHORTCUTS: readonly { keys: string; desc: string }[] = [
  { keys: "⌘ / Ctrl + K", desc: "Open Spotlight Command Palette & Workspace Switcher" },
  { keys: "⌘ / Ctrl + J", desc: "Toggle Pixel Pet Command Chat Sheet" },
  { keys: "⌘ / Ctrl + ,", desc: "Open System Settings" },
  { keys: "⌘ / Ctrl + W", desc: "Close focused OS Window" },
  { keys: "Alt + ← / →", desc: "Snap focused window Left 50% / Right 50%" },
  { keys: "Alt + Tab", desc: "Cycle focus between open OS Windows" },
];

export function AppearanceStudioTab() {
  const [showImport, setShowImport] = useState(false);
  const [importDraft, setImportDraft] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    theme,
    accent,
    wallpaperPreset,
    ambient3dWallpaper,
    customWallpaperUrl,
    wallpaperDim,
    glassBlurPx,
    windowOpacity,
    windowRadius,
    uiDensity,
    dockSize,
    dockMagnification,
    showDesktopIcons,
    showClockSeconds,
    reducedMotion,
    setTheme,
    updateAppearance,
    resetAppearance,
    exportProfileJson,
    importProfileJson,
  } = useThemeStore();

  const { mode: petMode, setMode: setPetMode, hidden, setHidden } = usePetStore();

  const handleUploadWallpaper = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      toast.error("Please choose an image under 4 MB for fast localStorage caching.");
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updateAppearance({ customWallpaperUrl: reader.result });
        toast.success(`Applied custom wallpaper: ${file.name}`);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleExportProfile = () => {
    const json = exportProfileJson();
    void navigator.clipboard?.writeText(json);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "koremcp-appearance-profile.json";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported OS Appearance Profile JSON & copied to clipboard.");
  };

  const handleImportProfile = () => {
    const result = importProfileJson(importDraft);
    if (!result.ok) {
      toast.error(result.error ?? "Invalid profile JSON.");
      return;
    }
    setImportDraft("");
    setShowImport(false);
    toast.success("Imported OS Appearance Profile cleanly.");
  };

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-[15px] font-semibold">
          Appearance, Desktop & Power-User Studio
        </h3>
        <p className="text-[11px]" style={{ color: "var(--kore-text-secondary)" }}>
          Tune Apple HIG glass optics, accent colors, 3D shaders or custom wallpapers, Dock ergonomics, and export your OS profile.
        </p>
      </div>

      {/* 1. Theme & Accent Color */}
      <section
        className="rounded-xl p-4 space-y-4"
        style={{
          background: "var(--kore-surface-1)",
          border: "1px solid var(--kore-border)",
        }}
      >
        <div className="flex items-center gap-2 text-[13px] font-semibold">
          <Palette size={14} style={{ color: "var(--kore-accent)" }} />
          Theme & Accent Color
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            {(
              [
                { id: "dark_sapphire", label: "Dark Sapphire" },
                { id: "light_clean", label: "Light Clean" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTheme(t.id)}
                className="rounded-lg px-3.5 py-1.5 text-[12px] font-medium cursor-pointer transition-colors"
                style={{
                  background:
                    theme === t.id ? "var(--kore-accent)" : "var(--kore-surface-2)",
                  color: theme === t.id ? "#FFFFFF" : "var(--kore-text-primary)",
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {ACCENT_PRESETS.map((preset) => {
              const selected = accent === preset.id;
              const swatchHex =
                theme === "dark_sapphire" ? preset.darkHex : preset.lightHex;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => updateAppearance({ accent: preset.id })}
                  title={`Accent: ${preset.label}`}
                  aria-label={`Set accent color ${preset.label}`}
                  className="flex h-6 w-6 items-center justify-center rounded-full cursor-pointer transition-transform hover:scale-110"
                  style={{
                    background: swatchHex,
                    boxShadow: selected
                      ? `0 0 0 2px var(--kore-surface-1), 0 0 0 4px ${swatchHex}`
                      : undefined,
                  }}
                >
                  {selected && <Check size={12} className="text-white" strokeWidth={3} />}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2. Wallpaper Studio */}
      <section
        className="rounded-xl p-4 space-y-3.5"
        style={{
          background: "var(--kore-surface-1)",
          border: "1px solid var(--kore-border)",
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[13px] font-semibold">
            <ImageIcon size={14} style={{ color: "var(--kore-accent)" }} />
            Wallpaper Studio
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
              }}
            >
              <Upload size={11} /> Upload Image
            </button>
            {customWallpaperUrl && (
              <button
                type="button"
                onClick={() => updateAppearance({ customWallpaperUrl: null })}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer"
                style={{
                  background: "var(--kore-danger-soft)",
                  color: "var(--kore-danger)",
                }}
              >
                <Trash2 size={11} /> Clear Image
              </button>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleUploadWallpaper}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {WALLPAPER_PRESETS.map((wp) => {
            const pal = theme === "dark_sapphire" ? wp.dark : wp.light;
            const selected = !customWallpaperUrl && wallpaperPreset === wp.id;
            return (
              <button
                key={wp.id}
                type="button"
                onClick={() =>
                  updateAppearance({
                    wallpaperPreset: wp.id,
                    customWallpaperUrl: null,
                  })
                }
                className="flex flex-col items-start gap-1.5 rounded-xl p-2 text-left cursor-pointer transition-all"
                style={{
                  background: "var(--kore-surface-2)",
                  border: selected
                    ? "1.5px solid var(--kore-accent)"
                    : "1px solid var(--kore-border)",
                }}
              >
                <div
                  className="h-9 w-full rounded-lg"
                  style={{
                    background: `linear-gradient(135deg, ${pal.bg} 0%, ${pal.a} 55%, ${pal.accent} 100%)`,
                  }}
                />
                <span className="text-[10px] font-medium truncate w-full">
                  {wp.label}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <label className="flex items-center gap-2 text-[12px] cursor-pointer">
            <input
              type="checkbox"
              checked={ambient3dWallpaper}
              onChange={(e) =>
                updateAppearance({ ambient3dWallpaper: e.target.checked })
              }
              className="cursor-pointer"
            />
            <span>Three.js 3D Ambient Shader (30fps · auto-pauses while dragging)</span>
          </label>

          <div className="flex items-center gap-2.5 min-w-[200px]">
            <span className="text-[11px]" style={{ color: "var(--kore-text-secondary)" }}>
              Contrast Scrim
            </span>
            <input
              type="range"
              min={0}
              max={70}
              value={wallpaperDim}
              onChange={(e) =>
                updateAppearance({ wallpaperDim: Number(e.target.value) })
              }
              aria-label="Wallpaper contrast scrim"
              className="flex-1 accent-[var(--kore-accent)] cursor-pointer"
            />
            <span className="kore-tabular w-8 text-right text-[11px]">
              {wallpaperDim}%
            </span>
          </div>
        </div>
      </section>

      {/* 3. Window Glass Optics & Geometry */}
      <section
        className="rounded-xl p-4 space-y-3.5"
        style={{
          background: "var(--kore-surface-1)",
          border: "1px solid var(--kore-border)",
        }}
      >
        <div className="flex items-center gap-2 text-[13px] font-semibold">
          <Sliders size={14} style={{ color: "var(--kore-accent)" }} />
          Window Glass Optics & Geometry
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span style={{ color: "var(--kore-text-secondary)" }}>Glass Blur Strength</span>
              <span className="kore-tabular font-medium">{glassBlurPx}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={32}
              value={glassBlurPx}
              onChange={(e) =>
                updateAppearance({ glassBlurPx: Number(e.target.value) })
              }
              aria-label="Glass blur strength"
              className="w-full accent-[var(--kore-accent)] cursor-pointer"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span style={{ color: "var(--kore-text-secondary)" }}>Window Surface Opacity</span>
              <span className="kore-tabular font-medium">{windowOpacity}%</span>
            </div>
            <input
              type="range"
              min={68}
              max={96}
              value={windowOpacity}
              onChange={(e) =>
                updateAppearance({ windowOpacity: Number(e.target.value) })
              }
              aria-label="Window surface opacity"
              className="w-full accent-[var(--kore-accent)] cursor-pointer"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div className="space-y-1.5">
            <div className="text-[11px]" style={{ color: "var(--kore-text-secondary)" }}>
              Corner Radius
            </div>
            <div className="flex gap-1.5">
              {(
                [
                  { id: "sharp", label: "Sharp" },
                  { id: "standard", label: "Standard" },
                  { id: "plush", label: "Plush" },
                ] as Array<{ id: WindowRadiusPreset; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateAppearance({ windowRadius: opt.id })}
                  className="flex-1 rounded-lg py-1.5 text-[11px] font-medium cursor-pointer"
                  style={{
                    background:
                      windowRadius === opt.id
                        ? "var(--kore-accent)"
                        : "var(--kore-surface-2)",
                    color:
                      windowRadius === opt.id ? "#fff" : "var(--kore-text-primary)",
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px]" style={{ color: "var(--kore-text-secondary)" }}>
              UI Density & Scale
            </div>
            <div className="flex gap-1.5">
              {(
                [
                  { id: "compact", label: "Compact" },
                  { id: "standard", label: "Standard" },
                  { id: "comfortable", label: "Comfortable" },
                ] as Array<{ id: UiDensityPreset; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateAppearance({ uiDensity: opt.id })}
                  className="flex-1 rounded-lg py-1.5 text-[11px] font-medium cursor-pointer"
                  style={{
                    background:
                      uiDensity === opt.id
                        ? "var(--kore-accent)"
                        : "var(--kore-surface-2)",
                    color: uiDensity === opt.id ? "#fff" : "var(--kore-text-primary)",
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Dock, Desktop & Pixel Pet */}
      <section
        className="rounded-xl p-4 space-y-3.5"
        style={{
          background: "var(--kore-surface-1)",
          border: "1px solid var(--kore-border)",
        }}
      >
        <div className="flex items-center gap-2 text-[13px] font-semibold">
          <LayoutGrid size={14} style={{ color: "var(--kore-accent)" }} />
          Dock, Desktop & Pixel Pet
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px]" style={{ color: "var(--kore-text-secondary)" }}>
              Dock Size:
            </span>
            {(
              [
                { id: "sm", label: "S" },
                { id: "md", label: "M" },
                { id: "lg", label: "L" },
              ] as Array<{ id: DockSizePreset; label: string }>
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => updateAppearance({ dockSize: s.id })}
                className="h-7 w-7 rounded-lg text-[11px] font-semibold cursor-pointer"
                style={{
                  background:
                    dockSize === s.id ? "var(--kore-accent)" : "var(--kore-surface-2)",
                  color: dockSize === s.id ? "#fff" : "var(--kore-text-primary)",
                }}
              >
                {s.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              updateAppearance({ dockMagnification: !dockMagnification })
            }
            className="rounded-lg px-3 py-1.5 text-[11px] cursor-pointer"
            style={{ background: "var(--kore-surface-2)" }}
          >
            Dock Magnification: <strong>{dockMagnification ? "On" : "Off"}</strong>
          </button>

          <button
            type="button"
            onClick={() =>
              updateAppearance({ showDesktopIcons: !showDesktopIcons })
            }
            className="rounded-lg px-3 py-1.5 text-[11px] cursor-pointer"
            style={{ background: "var(--kore-surface-2)" }}
          >
            Desktop Icons: <strong>{showDesktopIcons ? "Shown" : "Hidden"}</strong>
          </button>

          <button
            type="button"
            onClick={() =>
              updateAppearance({ showClockSeconds: !showClockSeconds })
            }
            className="rounded-lg px-3 py-1.5 text-[11px] cursor-pointer"
            style={{ background: "var(--kore-surface-2)" }}
          >
            Clock Seconds: <strong>{showClockSeconds ? "On" : "Off"}</strong>
          </button>

          <button
            type="button"
            onClick={() => updateAppearance({ reducedMotion: !reducedMotion })}
            className="rounded-lg px-3 py-1.5 text-[11px] cursor-pointer"
            style={{ background: "var(--kore-surface-2)" }}
          >
            Reduced Motion: <strong>{reducedMotion ? "On" : "Off"}</strong>
          </button>
        </div>

        <div
          className="flex flex-wrap items-center gap-2 pt-2.5"
          style={{ borderTop: "1px solid var(--kore-border)" }}
        >
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold mr-1">
            <Sparkles size={12} style={{ color: "var(--kore-accent)" }} />
            Pixel Pet:
          </span>
          <button
            type="button"
            onClick={() => setPetMode(petMode === "docked" ? "free" : "docked")}
            className="rounded-lg px-3 py-1 text-[11px] cursor-pointer"
            style={{ background: "var(--kore-surface-2)" }}
          >
            Mode: <strong className="capitalize">{petMode}</strong>
          </button>
          <button
            type="button"
            onClick={() => setHidden(!hidden)}
            className="rounded-lg px-3 py-1 text-[11px] cursor-pointer"
            style={{ background: "var(--kore-surface-2)" }}
          >
            {hidden ? "Show Pet" : "Hide Pet"}
          </button>
        </div>
      </section>

      {/* 5. Keyboard Shortcuts Cheat Sheet */}
      <section
        className="rounded-xl p-4 space-y-2.5"
        style={{
          background: "var(--kore-surface-1)",
          border: "1px solid var(--kore-border)",
        }}
      >
        <div className="flex items-center gap-2 text-[13px] font-semibold">
          <Keyboard size={14} style={{ color: "var(--kore-accent)" }} />
          OS Keyboard Shortcuts
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {SHORTCUTS.map((sc) => (
            <div
              key={sc.keys}
              className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[11px]"
              style={{ background: "var(--kore-surface-2)" }}
            >
              <span style={{ color: "var(--kore-text-secondary)" }}>{sc.desc}</span>
              <kbd
                className="kore-mono shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold"
                style={{
                  background: "var(--kore-surface-1)",
                  border: "1px solid var(--kore-border)",
                }}
              >
                {sc.keys}
              </kbd>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Profile Backup & Reset */}
      <section
        className="rounded-xl p-4 space-y-3"
        style={{
          background: "var(--kore-surface-1)",
          border: "1px solid var(--kore-border)",
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[13px] font-semibold">
            <Monitor size={14} style={{ color: "var(--kore-accent)" }} />
            OS Appearance Profile JSON
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportProfile}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium cursor-pointer"
              style={{
                background: "var(--kore-accent-soft)",
                color: "var(--kore-accent)",
              }}
            >
              <Download size={12} /> Export JSON
            </button>
            <button
              type="button"
              onClick={() => setShowImport((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium cursor-pointer"
              style={{ background: "var(--kore-surface-2)" }}
            >
              <Upload size={12} /> Import JSON
            </button>
            <button
              type="button"
              onClick={() => {
                resetAppearance();
                toast.info("Restored default OS appearance settings.");
              }}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium cursor-pointer"
              style={{
                background: "var(--kore-danger-soft)",
                color: "var(--kore-danger)",
              }}
            >
              <RotateCcw size={12} /> Reset Defaults
            </button>
          </div>
        </div>

        {showImport && (
          <div className="space-y-2 pt-1">
            <textarea
              value={importDraft}
              onChange={(e) => setImportDraft(e.target.value)}
              rows={4}
              placeholder='Paste exported {"koremcpAppearanceProfile": "2.0", "preferences": {...}} JSON here...'
              className="kore-mono w-full rounded-lg p-2.5 text-[11px] outline-none"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
              }}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowImport(false)}
                className="rounded-lg px-2.5 py-1 text-[11px] cursor-pointer"
                style={{ background: "var(--kore-surface-2)" }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!importDraft.trim()}
                onClick={handleImportProfile}
                className="rounded-lg px-3 py-1 text-[11px] font-medium text-white cursor-pointer disabled:opacity-40"
                style={{ background: "var(--kore-accent)" }}
              >
                Apply Profile
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
