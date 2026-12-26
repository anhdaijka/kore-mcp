import { useState } from "react";
import { Copy, Check, KeyRound, Palette, RefreshCw, Server, Sparkles } from "lucide-react";
import { useModelHubStore } from "../../lib/ai/discovery";
import { useThemeStore } from "../../kernel/useThemeStore";
import { usePetStore } from "../../companion/pet/usePetStore";
import { useConnectorMode } from "../../kernel/useConnectorMode";

type SettingsTab = "providers" | "mcp" | "appearance";

export function SettingsApp() {
  const [tab, setTab] = useState<SettingsTab>("providers");
  const [copied, setCopied] = useState(false);

  const isPreviewMode = useConnectorMode((s) => s.isPreviewMode);
  const { providers, models, isRefreshing, notices, updateProvider, refreshAllModels } =
    useModelHubStore();
  const {
    theme,
    setTheme,
    reducedMotion,
    setReducedMotion,
    ambient3dWallpaper,
    setAmbient3dWallpaper,
  } = useThemeStore();
  const { mode: petMode, setMode: setPetMode, hidden, setHidden } = usePetStore();

  const mcpClientSnippet = JSON.stringify(
    {
      mcpServers: {
        koremcp: {
          url: "https://<project-ref>.functions.supabase.co/mcp-gateway?workspace=personal&profile=daily_review",
          headers: {
            Authorization: "Bearer kmcp_<your-scoped-token>",
          },
        },
      },
    },
    null,
    2,
  );

  const copySnippet = () => {
    void navigator.clipboard?.writeText(mcpClientSnippet);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="flex h-full">
      {/* Sidebar */}
      <aside
        className="w-[185px] shrink-0 p-3 space-y-1"
        style={{ borderRight: "1px solid var(--kore-border)", background: "var(--kore-surface-1)" }}
      >
        {(
          [
            { id: "providers", label: "AI Providers", icon: KeyRound },
            { id: "mcp", label: "MCP Gateway", icon: Server },
            { id: "appearance", label: "Theme & Pet", icon: Palette },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[12px] font-medium cursor-pointer"
              style={{
                background: active ? "var(--kore-accent)" : "transparent",
                color: active ? "#FFFFFF" : "var(--kore-text-secondary)",
              }}
            >
              <Icon size={14} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </aside>

      {/* Main Content */}
      <div className="kore-scroll flex-1 overflow-y-auto p-5 space-y-4">
        {tab === "providers" && (
          <>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-[15px] font-semibold">AI Providers & Live /models</h3>
                <p className="text-[11px]" style={{ color: "var(--kore-text-secondary)" }}>
                  {isPreviewMode
                    ? "Preview Mode: keys are stored locally in browser localStorage. Production uses Supabase Vault."
                    : "Connected Mode: keys are encrypted in Supabase Vault."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void refreshAllModels(true)}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium text-white cursor-pointer"
                style={{ background: "var(--kore-accent)" }}
              >
                <RefreshCw size={12} className={isRefreshing ? "animate-spin" : ""} />
                Discover Models ({models.length})
              </button>
            </div>

            <div className="space-y-2.5">
              {providers.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl p-3 space-y-2"
                  style={{ background: "var(--kore-surface-1)", border: "1px solid var(--kore-border)" }}
                >
                  <div className="flex items-center justify-between">
                    <div className="text-[13px] font-semibold">
                      {p.label}{" "}
                      <span className="text-[10px] font-normal uppercase" style={{ color: "var(--kore-text-muted)" }}>
                        ({p.type})
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={p.enabled}
                      onChange={(e) => updateProvider(p.id, { enabled: e.target.checked })}
                      className="cursor-pointer"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="password"
                      value={p.apiKey ?? ""}
                      onChange={(e) => updateProvider(p.id, { apiKey: e.target.value })}
                      placeholder={p.type === "ollama" ? "No API key needed" : "Paste API key (Preview localStorage)"}
                      className="rounded-lg px-2.5 py-1.5 text-[11px] outline-none"
                      style={{ background: "var(--kore-surface-2)", border: "1px solid var(--kore-border)" }}
                    />
                    <input
                      value={p.baseUrl ?? ""}
                      onChange={(e) => updateProvider(p.id, { baseUrl: e.target.value })}
                      placeholder="Optional custom base URL"
                      className="rounded-lg px-2.5 py-1.5 text-[11px] outline-none"
                      style={{ background: "var(--kore-surface-2)", border: "1px solid var(--kore-border)" }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {notices.length > 0 && (
              <div
                className="rounded-xl p-3 text-[11px] space-y-1"
                style={{ background: "rgba(255,159,10,0.12)", color: "var(--kore-warning)" }}
              >
                {notices.map((n) => (
                  <div key={n}>{n}</div>
                ))}
              </div>
            )}
          </>
        )}

        {tab === "mcp" && (
          <div className="space-y-3">
            <h3 className="text-[15px] font-semibold">Unified MCP Gateway Config</h3>
            <p className="text-[12px]" style={{ color: "var(--kore-text-secondary)" }}>
              Copy this snippet into Claude Desktop, Claude Code, or Cursor to connect via your scoped{" "}
              <code className="kore-mono">kmcp_*</code> token.
            </p>
            <div className="relative">
              <pre
                className="kore-mono overflow-x-auto rounded-xl p-3.5 text-[11px]"
                style={{ background: "var(--kore-surface-2)", border: "1px solid var(--kore-border)" }}
              >
                {mcpClientSnippet}
              </pre>
              <button
                type="button"
                onClick={copySnippet}
                className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-medium cursor-pointer"
                style={{ background: "var(--kore-accent)", color: "#FFFFFF" }}
              >
                {copied ? <Check size={11} /> : <Copy size={11} />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
        )}

        {tab === "appearance" && (
          <div className="space-y-4">
            <div className="space-y-2">
              <h3 className="text-[14px] font-semibold">OS Theme</h3>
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
                    className="rounded-xl px-4 py-2 text-[12px] font-medium cursor-pointer"
                    style={{
                      background: theme === t.id ? "var(--kore-accent)" : "var(--kore-surface-2)",
                      color: theme === t.id ? "#FFFFFF" : "var(--kore-text-primary)",
                    }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-[14px] font-semibold flex items-center gap-1.5">
                <Sparkles size={14} style={{ color: "var(--kore-accent)" }} /> Pixel Pet Companion
              </h3>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setPetMode(petMode === "docked" ? "free" : "docked")}
                  className="rounded-lg px-3 py-1.5 text-[12px] cursor-pointer"
                  style={{ background: "var(--kore-surface-2)" }}
                >
                  Position: <strong className="capitalize">{petMode}</strong>
                </button>
                <button
                  type="button"
                  onClick={() => setHidden(!hidden)}
                  className="rounded-lg px-3 py-1.5 text-[12px] cursor-pointer"
                  style={{ background: "var(--kore-surface-2)" }}
                >
                  {hidden ? "Show Pet" : "Hide Pet"}
                </button>
                <button
                  type="button"
                  onClick={() => setReducedMotion(!reducedMotion)}
                  className="rounded-lg px-3 py-1.5 text-[12px] cursor-pointer"
                  style={{ background: "var(--kore-surface-2)" }}
                >
                  Reduced Motion: <strong>{reducedMotion ? "On" : "Off"}</strong>
                </button>
                <button
                  type="button"
                  onClick={() => setAmbient3dWallpaper(!ambient3dWallpaper)}
                  className="rounded-lg px-3 py-1.5 text-[12px] cursor-pointer"
                  style={{ background: "var(--kore-surface-2)" }}
                >
                  Ambient 3D Wallpaper: <strong>{ambient3dWallpaper ? "On" : "Off"}</strong>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
