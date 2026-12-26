# KoreMCP v2 — OS Kernel, Window Manager & Apple HIG Spec (`02-KERNEL-AND-APPLE-HIG.md`)

## 1. OS Kernel Subsystems (`src/kernel/`)

### 1.1. App Manifest & Process Registry (`AppRegistry`)
Every built-in System App, Native Mini-App, and Satellite App registers a typed `KoreAppManifest`:
```ts
export interface KoreAppManifest {
  id: string;                             // e.g., "finance-actual", "learning-srs", "dev-hub"
  title: string;
  category: "system" | "mind" | "craft" | "wealth" | "life" | "expression";
  kind: "system" | "native" | "satellite";
  icon: string;                           // Lucide icon or custom crisp squircle glyph
  accentColor: string;                    // Apple semantic tint
  defaultSize: { width: number; height: number };
  minSize: { width: number; height: number };
  singleton?: boolean;                    // Default true; false allows multi-window (e.g. Notes)
  satelliteConnectorId?: string;          // Links to mcp-registry / Mock-Live adapter
  originalAppUrlKey?: string;             // Powers "Open Original App" external button
  toolProfile?: string;                   // Auto-suggested AI Tool Profile when focused
  enabledByDefault: boolean;
}
```

### 1.2. Window Manager (`useWindowManagerStore` — Zustand)
- **Window State:** `windowId`, `appId`, `title`, `bounds { x, y, width, height }`, `zIndex`, `state ('normal' | 'minimized' | 'maximized' | 'snapped_left' | 'snapped_right')`, `isFocused`, `params` (deep-link entity payload).
- **Interactions:**
  - Drag by title bar with viewport boundary clamping (never loses title bar under Menu Bar).
  - 8-edge/corner smooth resizing respecting `minSize`.
  - macOS **Traffic Lights** (`Close` red, `Minimize` yellow, `Maximize/Restore` green) with hover glyphs.
  - **Window Snapping:** Dragging to left/right edge or pressing `Alt + Left/Right` snaps cleanly into 50/50 split-view.
  - **Keyboard Shortcuts:** `Cmd/Ctrl + K` (Spotlight), `Cmd/Ctrl + J` (Toggle Pixel Pet Chat Sheet), `Cmd/Ctrl + W` (Close focused window), `Cmd/Ctrl + ,` (System Settings), `Alt + Tab` (Cycle open windows).
- **Persistence:** Saves open window layout and pinned Dock apps per Workspace to `localStorage` / `workspace_configs`.

### 1.3. Inter-App Event Bus (`kernelBus`)
Typed pub/sub allowing zero-coupling workflows across apps:
- `kore:open-app` (`{ appId, params }`) — e.g., clicking a citation badge in Chat opens Knowledge Vault focused on that exact note.
- `kore:capture-submitted` — notifies Inbox & triggers Pixel Pet triage animation.
- `kore:approval-created` / `kore:approval-resolved` — updates Menu Bar badge, Approval Center, and Pixel Pet state.
- `kore:cross-action` — e.g., `Mealie/Recipes` emits `add_to_shopping_list` consumed by `Shared Life`.

### 1.4. Adaptive Shell (Desktop macOS vs. Mobile iPadOS/iOS)
- **`>= 1024px` (Desktop Shell):** Full multi-window workspace, fixed 28px Top Menu Bar, floating bottom Dock with subtle magnification, draggable Pixel Pet Companion.
- **`< 1024px` (Mobile / Tablet Shell):** Single active full-screen app card with swipe/tab switcher, compact status header, 4-tab bottom bar (`Desktop`, `Apps`, `Capture`, `Approvals`) + docked Pixel Pet FAB.

## 2. Apple Design Standard (Apple HIG) Specification

### 2.1. Visual Materials & Depth Tokens
- **Default Theme (`dark_sapphire`):**
  - Wallpaper/Desktop Canvas: Deep slate/obsidian subtle radial gradient (`#0B0F17` -> `#111827`) with optional user wallpaper upload.
  - Window Surface: `rgba(22, 27, 38, 0.78)` + `backdrop-filter: blur(28px) saturate(180%)`.
  - Elevated Popover (Model Picker, Spotlight, Menu): `rgba(28, 34, 48, 0.88)` + `backdrop-filter: blur(32px) saturate(190%)`.
  - Borders: Crisp hairline `1px solid rgba(255, 255, 255, 0.10)` (outer) + inner top specular highlight `inset 0 1px 0 rgba(255, 255, 255, 0.06)`.
  - Primary Accent: Apple-inspired Sapphire Blue (`#0A84FF` dark / `#007AFF` light). Strictly NO neon cyan/magenta/purple clutter.
- **Light Theme (`light_clean`):**
  - Surface: `rgba(248, 250, 252, 0.80)` + `backdrop-filter: blur(28px) saturate(180%)`, border `1px solid rgba(15, 23, 42, 0.08)`.
- **Shadows:** Multi-layer ambient + directional soft shadow (`0 24px 60px -12px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.08)`).

### 2.2. Typography & Layout Rhythm
- **Font Stack:** `-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Inter", system-ui, sans-serif`; monospace `"SF Mono", "JetBrains Mono", ui-monospace, monospace`.
- **Tabular Numerals:** Apply `font-variant-numeric: tabular-nums` on ALL financial amounts, portfolio percentages, timers, clocks, and KPI metrics.
- **Spacing & Radius:** Window radius `14px`, Card radius `12px`, Popover radius `12px`, Button/Input radius `8px`, Dock radius `18px`. Generous whitespace and clear visual hierarchy (Title -> Secondary metadata -> Action).

### 2.3. Motion Principles
- Spring-based easing (`cubic-bezier(0.22, 1, 0.36, 1)`, 180–260ms) for window open/minimize, popover reveal, and approval card slide-in.
- Respect `@media (prefers-reduced-motion: reduce)` by switching window transitions to simple opacity fades and keeping the Pixel Pet in calm static/minimal frames.
