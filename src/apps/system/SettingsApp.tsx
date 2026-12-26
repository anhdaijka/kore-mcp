import { useState } from "react";
import {
  AlertTriangle,
  Brain,
  Check,
  Copy,
  Database,
  KeyRound,
  Lock,
  Palette,
  Plus,
  RefreshCw,
  RotateCcw,
  Server,
  ShieldAlert,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import osConfig from "../../config/os.config.json";
import {
  makeModelKey,
  type ProviderType,
  useModelHubStore,
} from "../../lib/ai/discovery";
import { useConnectorMode } from "../../kernel/useConnectorMode";
import { useWindowManagerStore } from "../../kernel/useWindowManagerStore";
import { useKoreRepository } from "../../lib/repositories/useKoreRepository";
import type { MemoryFact } from "../../lib/repositories/types";
import { AppearanceStudioTab } from "./AppearanceStudioTab";

type SettingsTab = "workspaces" | "providers" | "mcp" | "memory" | "appearance";
type MemoryDocKey = "agentsMd" | "userMd" | "skillsMd";

const PROVIDER_TYPE_OPTIONS: Array<{
  type: ProviderType;
  label: string;
  defaultUrl: string;
}> = [
  { type: "custom", label: "Custom OpenAI-Compatible", defaultUrl: "https://api.example.com/v1" },
  { type: "opencode", label: "OpenCode API", defaultUrl: "https://opencode.ai/zen/v1" },
  { type: "openrouter", label: "OpenRouter", defaultUrl: "https://openrouter.ai/api/v1" },
  { type: "gemini", label: "Google Gemini", defaultUrl: "https://generativelanguage.googleapis.com/v1beta" },
  { type: "openai", label: "OpenAI", defaultUrl: "https://api.openai.com/v1" },
  { type: "anthropic", label: "Anthropic", defaultUrl: "https://api.anthropic.com/v1" },
  { type: "ollama", label: "Local Ollama", defaultUrl: "http://localhost:11434" },
];

const TOOL_PROFILE_NAMES = Object.keys(osConfig.toolProfiles);

export function SettingsApp() {
  const [tab, setTab] = useState<SettingsTab>("workspaces");
  const [copied, setCopied] = useState(false);

  // Add custom provider inline form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [newType, setNewType] = useState<ProviderType>("custom");
  const [newBaseUrl, setNewBaseUrl] = useState("https://api.example.com/v1");
  const [newApiKey, setNewApiKey] = useState("");

  // MCP Token creation state
  const [tokenName, setTokenName] = useState("");
  const [tokenProfile, setTokenProfile] = useState("daily_review");
  const [activeTokenId, setActiveTokenId] = useState("tok-1");

  // 4-Layer Memory state
  const [activeDoc, setActiveDoc] = useState<MemoryDocKey>("agentsMd");
  const [newFactText, setNewFactText] = useState("");
  const [newFactCat, setNewFactCat] = useState<MemoryFact["category"]>("preference");

  // Reset Demo Data confirmation
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);

  const isPreviewMode = useConnectorMode((s) => s.isPreviewMode);
  const activeWorkspace = useWindowManagerStore((s) => s.activeWorkspace);
  const switchWorkspace = useWindowManagerStore((s) => s.switchWorkspace);

  const workspaces = useKoreRepository((s) => s.workspaces);
  const mcpTokens = useKoreRepository((s) => s.mcpTokens);
  const memoryDocs = useKoreRepository((s) => s.memoryDocs);
  const memoryFacts = useKoreRepository((s) => s.memoryFacts);
  const driverName = useKoreRepository((s) => s.driverName);
  const setDomain = useKoreRepository((s) => s.setDomain);
  const resetDemoData = useKoreRepository((s) => s.resetDemoData);

  const {
    providers,
    models,
    isRefreshing,
    notices,
    defaultFastModelKey,
    defaultReasoningModelKey,
    updateProvider,
    addCustomProvider,
    removeProvider,
    setDefaults,
    refreshAllModels,
  } = useModelHubStore();

  const supabaseUrl =
    (import.meta.env?.VITE_SUPABASE_URL as string | undefined)?.trim() || "";

  const currentWs = workspaces[activeWorkspace];
  const currentDocs = memoryDocs[activeWorkspace];
  const workspaceFacts = memoryFacts.filter((f) => f.workspaceId === activeWorkspace);
  const selectedToken = mcpTokens.find((t) => t.id === activeTokenId) ?? mcpTokens[0];

  const mcpClientSnippet = JSON.stringify(
    {
      mcpServers: {
        koremcp: {
          url: `https://<project-ref>.functions.supabase.co/mcp-gateway?workspace=${selectedToken?.workspaceId ?? activeWorkspace}&profile=${selectedToken?.profile ?? "daily_review"}`,
          headers: {
            Authorization: `Bearer ${selectedToken?.prefix ?? "kmcp_live_xxxx"}_<secret>`,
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
    toast.success("Copied MCP client configuration JSON.");
    window.setTimeout(() => setCopied(false), 1600);
  };

  const handleTypeSelect = (type: ProviderType) => {
    setNewType(type);
    const preset = PROVIDER_TYPE_OPTIONS.find((opt) => opt.type === type);
    if (preset) setNewBaseUrl(preset.defaultUrl);
  };

  const handleAddProvider = () => {
    const trimmedLabel = newLabel.trim();
    if (!trimmedLabel) return;
    addCustomProvider({
      label: trimmedLabel,
      type: newType,
      baseUrl: newBaseUrl.trim() || undefined,
      apiKey: newApiKey.trim() || undefined,
      enabled: true,
    });
    setNewLabel("");
    setNewApiKey("");
    setShowAddForm(false);
    void refreshAllModels(true);
  };

  const handleCreateToken = () => {
    const cleaned = tokenName.trim();
    if (!cleaned) return;
    const rand = Math.random().toString(16).slice(2, 6);
    const created = {
      id: `tok-${Date.now()}`,
      name: cleaned,
      prefix: `kmcp_live_${rand}`,
      workspaceId: activeWorkspace,
      profile: tokenProfile,
      createdAt: new Date().toISOString().slice(0, 10),
      lastUsedAt: "Never",
    };
    setDomain("mcpTokens", (prev) => [created, ...prev]);
    setActiveTokenId(created.id);
    setTokenName("");
    toast.success(`Issued scoped MCP token ${created.prefix}...`);
  };

  const handleRevokeToken = (id: string) => {
    setDomain("mcpTokens", (prev) => prev.filter((t) => t.id !== id));
    toast.info("Revoked scoped MCP token.");
  };

  const handleDocChange = (value: string) => {
    setDomain("memoryDocs", (prev) => ({
      ...prev,
      [activeWorkspace]: {
        ...prev[activeWorkspace],
        [activeDoc]: value,
      },
    }));
  };

  const handleAddFact = () => {
    const cleaned = newFactText.trim();
    if (!cleaned) return;
    const next: MemoryFact = {
      id: `mf-${Date.now()}`,
      workspaceId: activeWorkspace,
      category: newFactCat,
      fact: cleaned,
      confidence: 0.95,
      source: "manual_settings",
      updatedAt: new Date().toISOString(),
    };
    setDomain("memoryFacts", (prev) => [next, ...prev]);
    setNewFactText("");
    toast.success("Saved durable memory fact to IndexedDB.");
  };

  const handleDeleteFact = (id: string) => {
    setDomain("memoryFacts", (prev) => prev.filter((f) => f.id !== id));
  };

  const handleResetDemo = async () => {
    setResetting(true);
    await resetDemoData();
    setResetting(false);
    setConfirmReset(false);
    toast.success("Restored clean demo data across all 11 apps.");
  };

  return (
    <div className="flex h-full">
      {/* macOS Sidebar */}
      <aside
        className="w-[195px] shrink-0 p-3 space-y-1"
        style={{
          borderRight: "1px solid var(--kore-border)",
          background: "var(--kore-surface-1)",
        }}
      >
        {(
          [
            { id: "workspaces", label: "Workspaces", icon: Users },
            { id: "providers", label: "AI Providers", icon: KeyRound },
            { id: "mcp", label: "MCP Tokens", icon: Server },
            { id: "memory", label: "4-Layer Memory", icon: Brain },
            { id: "appearance", label: "Appearance & OS", icon: Palette },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[12px] font-medium whitespace-nowrap cursor-pointer transition-colors"
              style={{
                background: active ? "var(--kore-accent)" : "transparent",
                color: active ? "#FFFFFF" : "var(--kore-text-secondary)",
              }}
            >
              <Icon size={14} className="shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </aside>

      {/* Main Content */}
      <div className="kore-scroll flex-1 overflow-y-auto p-5 space-y-4">
        {/* TAB 1: WORKSPACES */}
        {tab === "workspaces" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-[15px] font-semibold">Workspaces & Local Storage</h3>
                <p className="text-[11px]" style={{ color: "var(--kore-text-secondary)" }}>
                  Switch between isolated Personal and Shared contexts or manage local IndexedDB seed state.
                </p>
              </div>
              <div
                className="inline-flex items-center gap-1 rounded-lg p-1"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                }}
              >
                {(["personal", "shared"] as const).map((ws) => (
                  <button
                    key={ws}
                    type="button"
                    onClick={() => switchWorkspace(ws)}
                    className="rounded-md px-3 py-1 text-[11px] font-medium capitalize whitespace-nowrap cursor-pointer"
                    style={{
                      background:
                        activeWorkspace === ws ? "var(--kore-accent)" : "transparent",
                      color:
                        activeWorkspace === ws ? "#FFFFFF" : "var(--kore-text-secondary)",
                    }}
                  >
                    {ws}
                  </button>
                ))}
              </div>
            </div>

            {/* Active Workspace Metadata */}
            <div
              className="rounded-xl p-4 space-y-3"
              style={{
                background: "var(--kore-surface-1)",
                border: "1px solid var(--kore-border)",
              }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[14px] font-semibold">{currentWs.name}</div>
                  <div
                    className="text-[11px]"
                    style={{ color: "var(--kore-text-muted)" }}
                  >
                    ID: {currentWs.id} · Policy: {currentWs.approvalPolicy}
                  </div>
                </div>
                <select
                  value={currentWs.currency}
                  onChange={(e) =>
                    setDomain("workspaces", (prev) => ({
                      ...prev,
                      [activeWorkspace]: {
                        ...prev[activeWorkspace],
                        currency: e.target.value,
                      },
                    }))
                  }
                  className="rounded-lg px-2.5 py-1 text-[11px] outline-none"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                    color: "var(--kore-text-primary)",
                  }}
                >
                  <option value="VND">Currency: VND</option>
                  <option value="USD">Currency: USD</option>
                  <option value="EUR">Currency: EUR</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <div
                  className="text-[11px] font-semibold"
                  style={{ color: "var(--kore-text-secondary)" }}
                >
                  Members ({currentWs.members.length})
                </div>
                {currentWs.members.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between rounded-lg px-3 py-2 text-[12px]"
                    style={{
                      background: "var(--kore-surface-2)",
                    }}
                  >
                    <div>
                      <span className="font-medium">{m.name}</span>
                      <span
                        className="ml-2 text-[11px]"
                        style={{ color: "var(--kore-text-muted)" }}
                      >
                        {m.email}
                      </span>
                    </div>
                    <span
                      className="text-[11px] capitalize font-medium"
                      style={{ color: "var(--kore-accent)" }}
                    >
                      {m.role}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Flow C: Preview Mode vs. Supabase Connected Mode Handoff Card */}
            <div
              className="rounded-xl p-4 space-y-3"
              style={{
                background: "var(--kore-surface-1)",
                border: "1px solid var(--kore-border)",
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {isPreviewMode ? (
                    <ShieldAlert size={15} style={{ color: "var(--kore-warning)" }} />
                  ) : (
                    <Lock size={15} style={{ color: "var(--kore-success)" }} />
                  )}
                  <div className="text-[13px] font-semibold">
                    Runtime Mode & Supabase Handoff
                  </div>
                </div>
                <span
                  className="kore-mono rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                  style={{
                    background: isPreviewMode
                      ? "var(--kore-warning-soft)"
                      : "var(--kore-success-soft)",
                    color: isPreviewMode
                      ? "var(--kore-warning)"
                      : "var(--kore-success)",
                  }}
                >
                  {isPreviewMode
                    ? "Preview Mode · VITE_SUPABASE_URL unset"
                    : "Connected Mode · Supabase Active"}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
                <div
                  className="rounded-lg p-3 space-y-1"
                  style={{
                    background: isPreviewMode
                      ? "rgba(255, 159, 10, 0.08)"
                      : "var(--kore-surface-2)",
                    border: isPreviewMode
                      ? "1px solid rgba(255, 159, 10, 0.35)"
                      : "1px solid var(--kore-border)",
                  }}
                >
                  <div className="font-semibold">
                    Local Preview Mode {isPreviewMode ? "(Current)" : ""}
                  </div>
                  <p style={{ color: "var(--kore-text-secondary)" }}>
                    BYOK API keys stay strictly in browser <code className="kore-mono">localStorage</code>; native app records persist in IndexedDB; all 12 Satellite Windows run deterministic Mock adapters.
                  </p>
                </div>

                <div
                  className="rounded-lg p-3 space-y-1"
                  style={{
                    background: !isPreviewMode
                      ? "rgba(48, 209, 88, 0.08)"
                      : "var(--kore-surface-2)",
                    border: !isPreviewMode
                      ? "1px solid rgba(48, 209, 88, 0.35)"
                      : "1px solid var(--kore-border)",
                  }}
                >
                  <div className="font-semibold">
                    Supabase Connected Mode {!isPreviewMode ? "(Current)" : "(Ready on Sync)"}
                  </div>
                  <p style={{ color: "var(--kore-text-secondary)" }}>
                    Set <code className="kore-mono">VITE_SUPABASE_URL</code> +{" "}
                    <code className="kore-mono">VITE_SUPABASE_ANON_KEY</code> to switch automatically to Supabase Vault (<code className="kore-mono">vault.secrets</code>), <code className="kore-mono">ai-proxy</code>, <code className="kore-mono">mcp-gateway</code>, and Postgres RLS.
                  </p>
                  {supabaseUrl && (
                    <div className="kore-mono text-[10px] truncate" style={{ color: "var(--kore-success)" }}>
                      Endpoint: {supabaseUrl}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Preview Mode IndexedDB Reset Card */}
            <div
              className="rounded-xl p-4 space-y-2.5"
              style={{
                background: "var(--kore-surface-1)",
                border: "1px solid var(--kore-border)",
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Database size={15} style={{ color: "var(--kore-accent)" }} />
                  <div>
                    <div className="text-[13px] font-semibold">
                      Preview Repository Storage ({driverName})
                    </div>
                    <div
                      className="text-[11px]"
                      style={{ color: "var(--kore-text-secondary)" }}
                    >
                      All edits across Learning, Habits, Career OKRs, Creative Studio, and Quick Finance persist locally in IndexedDB.
                    </div>
                  </div>
                </div>
              </div>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium cursor-pointer"
                  style={{
                    background: "rgba(255,69,58,0.14)",
                    color: "var(--kore-danger)",
                  }}
                >
                  <RotateCcw size={12} />
                  <span>Reset Demo Data</span>
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span
                    className="text-[11px] font-medium"
                    style={{ color: "var(--kore-warning)" }}
                  >
                    Restore all 11 apps to default seed records?
                  </span>
                  <button
                    type="button"
                    disabled={resetting}
                    onClick={() => void handleResetDemo()}
                    className="rounded-lg px-3 py-1 text-[11px] font-medium text-white cursor-pointer"
                    style={{ background: "var(--kore-danger)" }}
                  >
                    {resetting ? "Resetting..." : "Confirm Reset"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg px-2.5 py-1 text-[11px] cursor-pointer"
                    style={{ background: "var(--kore-surface-2)" }}
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: AI PROVIDERS */}
        {tab === "providers" && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-[15px] font-semibold">
                  AI Providers & Live /models Discovery
                </h3>
                <p
                  className="text-[11px]"
                  style={{ color: "var(--kore-text-secondary)" }}
                >
                  Zero hardcoded static models — catalogs sync dynamically from provider{" "}
                  <code className="kore-mono">/models</code> endpoints (10-min cache).
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium cursor-pointer"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                    color: "var(--kore-text-primary)",
                  }}
                >
                  <Plus size={12} />
                  Add Provider
                </button>
                <button
                  type="button"
                  onClick={() => void refreshAllModels(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium text-white cursor-pointer"
                  style={{ background: "var(--kore-accent)" }}
                >
                  <RefreshCw
                    size={12}
                    className={isRefreshing ? "animate-spin" : ""}
                  />
                  Discover Models ({models.length})
                </button>
              </div>
            </div>

            <div
              className="flex items-start gap-2.5 rounded-xl p-3 text-[11px]"
              style={{
                background: isPreviewMode
                  ? "rgba(255, 159, 10, 0.11)"
                  : "rgba(48, 209, 88, 0.11)",
                border: isPreviewMode
                  ? "1px solid rgba(255, 159, 10, 0.3)"
                  : "1px solid rgba(48, 209, 88, 0.3)",
                color: "var(--kore-text-primary)",
              }}
            >
              {isPreviewMode ? (
                <ShieldAlert
                  size={15}
                  className="shrink-0 mt-0.5"
                  style={{ color: "var(--kore-warning)" }}
                />
              ) : (
                <Lock
                  size={15}
                  className="shrink-0 mt-0.5"
                  style={{ color: "var(--kore-success)" }}
                />
              )}
              <div className="space-y-0.5">
                <div className="font-semibold">
                  {isPreviewMode
                    ? "Preview Mode Security Notice (Browser localStorage)"
                    : "Production Mode (Supabase Vault Encrypted)"}
                </div>
                <p style={{ color: "var(--kore-text-secondary)" }}>
                  {isPreviewMode
                    ? "API keys entered here stay strictly in this browser's localStorage for instant Live Preview testing. For multi-device security and server-side CORS proxy (Anthropic/custom), connect Supabase Vault & Edge ai-proxy."
                    : "All BYOK credentials are encrypted in Supabase Vault and forwarded through server-side Edge Functions."}
                </p>
              </div>
            </div>

            {showAddForm && (
              <div
                className="rounded-xl p-3.5 space-y-2.5"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-accent)",
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold">
                    Add Custom AI Provider
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="text-[11px] cursor-pointer"
                    style={{ color: "var(--kore-text-muted)" }}
                  >
                    Cancel
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    value={newLabel}
                    onChange={(e) => setNewLabel(e.target.value)}
                    placeholder="Display Name (e.g. LM Studio, DeepSeek, Groq)"
                    className="rounded-lg px-2.5 py-1.5 text-[11px] outline-none"
                    style={{
                      background: "var(--kore-surface-1)",
                      border: "1px solid var(--kore-border)",
                    }}
                  />
                  <select
                    value={newType}
                    onChange={(e) =>
                      handleTypeSelect(e.target.value as ProviderType)
                    }
                    className="rounded-lg px-2.5 py-1.5 text-[11px] outline-none cursor-pointer"
                    style={{
                      background: "var(--kore-surface-1)",
                      border: "1px solid var(--kore-border)",
                      color: "var(--kore-text-primary)",
                    }}
                  >
                    {PROVIDER_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.type} value={opt.type}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <input
                    value={newBaseUrl}
                    onChange={(e) => setNewBaseUrl(e.target.value)}
                    placeholder="Base URL (e.g. http://localhost:1234/v1)"
                    className="rounded-lg px-2.5 py-1.5 text-[11px] outline-none kore-mono"
                    style={{
                      background: "var(--kore-surface-1)",
                      border: "1px solid var(--kore-border)",
                    }}
                  />
                  <input
                    type="password"
                    value={newApiKey}
                    onChange={(e) => setNewApiKey(e.target.value)}
                    placeholder="API Key (optional for local endpoints)"
                    className="rounded-lg px-2.5 py-1.5 text-[11px] outline-none"
                    style={{
                      background: "var(--kore-surface-1)",
                      border: "1px solid var(--kore-border)",
                    }}
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={!newLabel.trim()}
                    onClick={handleAddProvider}
                    className="rounded-lg px-3 py-1.5 text-[11px] font-medium text-white cursor-pointer disabled:opacity-45"
                    style={{ background: "var(--kore-accent)" }}
                  >
                    Save & Discover
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              {providers.map((p) => {
                const count = models.filter((m) => m.providerId === p.id).length;
                return (
                  <div
                    key={p.id}
                    className="rounded-xl p-3 space-y-2"
                    style={{
                      background: "var(--kore-surface-1)",
                      border: "1px solid var(--kore-border)",
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[13px] font-semibold truncate">
                          {p.label}
                        </span>
                        <span
                          className="text-[11px]"
                          style={{ color: "var(--kore-text-muted)" }}
                        >
                          · {p.type}
                          {count > 0 ? ` · ${count} models` : ""}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {p.isCustom && (
                          <button
                            type="button"
                            onClick={() => removeProvider(p.id)}
                            title="Remove custom provider"
                            className="flex h-6 w-6 items-center justify-center rounded-md cursor-pointer"
                            style={{ color: "var(--kore-danger)" }}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                        <input
                          type="checkbox"
                          checked={p.enabled}
                          onChange={(e) =>
                            updateProvider(p.id, { enabled: e.target.checked })
                          }
                          aria-label={`Enable ${p.label}`}
                          className="cursor-pointer"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="password"
                        value={p.apiKey ?? ""}
                        onChange={(e) =>
                          updateProvider(p.id, { apiKey: e.target.value })
                        }
                        placeholder={
                          p.type === "ollama"
                            ? "No API key needed"
                            : "Paste API key (Preview localStorage)"
                        }
                        className="rounded-lg px-2.5 py-1.5 text-[11px] outline-none"
                        style={{
                          background: "var(--kore-surface-2)",
                          border: "1px solid var(--kore-border)",
                        }}
                      />
                      <input
                        value={p.baseUrl ?? ""}
                        onChange={(e) =>
                          updateProvider(p.id, { baseUrl: e.target.value })
                        }
                        placeholder="Optional custom base URL"
                        className="rounded-lg px-2.5 py-1.5 text-[11px] outline-none kore-mono"
                        style={{
                          background: "var(--kore-surface-2)",
                          border: "1px solid var(--kore-border)",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {models.length > 0 && (
              <div
                className="rounded-xl p-3 space-y-2"
                style={{
                  background: "var(--kore-surface-1)",
                  border: "1px solid var(--kore-border)",
                }}
              >
                <div className="text-[12px] font-semibold">
                  Default Model Routing
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="space-y-1 text-[11px]">
                    <span style={{ color: "var(--kore-text-secondary)" }}>
                      Fast / Quick Capture Model
                    </span>
                    <select
                      value={defaultFastModelKey}
                      onChange={(e) =>
                        setDefaults(e.target.value, defaultReasoningModelKey)
                      }
                      className="w-full rounded-lg px-2 py-1.5 text-[11px] outline-none"
                      style={{
                        background: "var(--kore-surface-2)",
                        border: "1px solid var(--kore-border)",
                        color: "var(--kore-text-primary)",
                      }}
                    >
                      <option value="">Auto (Active Picker Model)</option>
                      {models.map((m) => {
                        const key = makeModelKey(m.providerId, m.id);
                        return (
                          <option key={key} value={key}>
                            {m.provider} / {m.name}
                          </option>
                        );
                      })}
                    </select>
                  </label>
                  <label className="space-y-1 text-[11px]">
                    <span style={{ color: "var(--kore-text-secondary)" }}>
                      Deep Reasoning / Plan Model
                    </span>
                    <select
                      value={defaultReasoningModelKey}
                      onChange={(e) =>
                        setDefaults(defaultFastModelKey, e.target.value)
                      }
                      className="w-full rounded-lg px-2 py-1.5 text-[11px] outline-none"
                      style={{
                        background: "var(--kore-surface-2)",
                        border: "1px solid var(--kore-border)",
                        color: "var(--kore-text-primary)",
                      }}
                    >
                      <option value="">Auto (Active Picker Model)</option>
                      {models.map((m) => {
                        const key = makeModelKey(m.providerId, m.id);
                        return (
                          <option key={key} value={key}>
                            {m.provider} / {m.name}
                          </option>
                        );
                      })}
                    </select>
                  </label>
                </div>
              </div>
            )}

            {notices.length > 0 && (
              <div className="space-y-1.5">
                {notices.map((n) => (
                  <div
                    key={`${n.providerId}-${n.kind}`}
                    className="flex items-start gap-2 rounded-xl p-3 text-[11px]"
                    style={{
                      background:
                        n.kind === "error"
                          ? "rgba(255, 69, 58, 0.12)"
                          : "rgba(255, 159, 10, 0.12)",
                      color:
                        n.kind === "error"
                          ? "var(--kore-danger)"
                          : "var(--kore-warning)",
                    }}
                  >
                    <AlertTriangle size={13} className="shrink-0 mt-0.5" />
                    <div>
                      <strong className="mr-1">{n.providerLabel}:</strong>
                      {n.message}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* TAB 3: MCP TOKENS */}
        {tab === "mcp" && (
          <div className="space-y-4">
            <div>
              <h3 className="text-[15px] font-semibold">
                Scoped MCP Tokens & Client Config
              </h3>
              <p
                className="text-[11px]"
                style={{ color: "var(--kore-text-secondary)" }}
              >
                Issue workspace-scoped <code className="kore-mono">kmcp_*</code>{" "}
                tokens and paste the generated JSON into Claude Desktop, Claude Code, or Cursor.
              </p>
            </div>

            {/* Issue Token Row */}
            <div className="flex flex-wrap items-center gap-2">
              <input
                value={tokenName}
                onChange={(e) => setTokenName(e.target.value)}
                placeholder="Token label (e.g. MacBook Claude Code)"
                className="flex-1 min-w-[180px] rounded-lg px-3 py-1.5 text-[12px] outline-none"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                }}
              />
              <select
                value={tokenProfile}
                onChange={(e) => setTokenProfile(e.target.value)}
                className="rounded-lg px-2.5 py-1.5 text-[12px] outline-none"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                  color: "var(--kore-text-primary)",
                }}
              >
                {TOOL_PROFILE_NAMES.map((p) => (
                  <option key={p} value={p}>
                    Profile: {p}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!tokenName.trim()}
                onClick={handleCreateToken}
                className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[12px] font-medium text-white whitespace-nowrap cursor-pointer disabled:opacity-40"
                style={{ background: "var(--kore-accent)" }}
              >
                <Plus size={12} /> Issue Token
              </button>
            </div>

            {/* Active Tokens List */}
            <div className="space-y-1.5">
              {mcpTokens.map((tok) => {
                const selected = selectedToken?.id === tok.id;
                return (
                  <div
                    key={tok.id}
                    onClick={() => setActiveTokenId(tok.id)}
                    className="flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 cursor-pointer"
                    style={{
                      background: "var(--kore-surface-1)",
                      border: selected
                        ? "1px solid var(--kore-accent)"
                        : "1px solid var(--kore-border)",
                    }}
                  >
                    <div className="min-w-0">
                      <div className="text-[12px] font-semibold truncate">
                        {tok.name}
                      </div>
                      <div
                        className="kore-tabular text-[11px]"
                        style={{ color: "var(--kore-text-muted)" }}
                      >
                        <code className="kore-mono">{tok.prefix}…</code> ·{" "}
                        {tok.workspaceId} · {tok.profile} · Last used {tok.lastUsedAt}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRevokeToken(tok.id);
                      }}
                      className="rounded-md p-1.5 cursor-pointer"
                      style={{ color: "var(--kore-danger)" }}
                      title="Revoke token"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* JSON Snippet */}
            <div className="relative">
              <pre
                className="kore-mono overflow-x-auto rounded-xl p-3.5 text-[11px]"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                }}
              >
                {mcpClientSnippet}
              </pre>
              <button
                type="button"
                onClick={copySnippet}
                className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer"
                style={{ background: "var(--kore-accent)", color: "#FFFFFF" }}
              >
                {copied ? <Check size={11} /> : <Copy size={11} />}
                {copied ? "Copied" : "Copy JSON"}
              </button>
            </div>
          </div>
        )}

        {/* TAB 4: 4-LAYER MEMORY EDITORS */}
        {tab === "memory" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-[15px] font-semibold">
                  4-Layer Memory Editors ({activeWorkspace})
                </h3>
                <p
                  className="text-[11px]"
                  style={{ color: "var(--kore-text-secondary)" }}
                >
                  Edit workspace instructions (<code className="kore-mono">AGENTS.md</code>,{" "}
                  <code className="kore-mono">USER.md</code>,{" "}
                  <code className="kore-mono">SKILLS</code>) and structured{" "}
                  <code className="kore-mono">memory_facts</code>. Changes auto-save to IndexedDB.
                </p>
              </div>
              <div
                className="inline-flex items-center gap-1 rounded-lg p-1"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                }}
              >
                {(
                  [
                    { id: "agentsMd", label: "AGENTS.md" },
                    { id: "userMd", label: "USER.md" },
                    { id: "skillsMd", label: "SKILLS" },
                  ] as const
                ).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setActiveDoc(d.id)}
                    className="rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap cursor-pointer"
                    style={{
                      background:
                        activeDoc === d.id ? "var(--kore-accent)" : "transparent",
                      color:
                        activeDoc === d.id ? "#FFFFFF" : "var(--kore-text-secondary)",
                    }}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              value={currentDocs[activeDoc]}
              onChange={(e) => handleDocChange(e.target.value)}
              rows={9}
              className="kore-mono w-full rounded-xl p-3.5 text-[12px] leading-relaxed outline-none resize-y"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
                color: "var(--kore-text-primary)",
              }}
            />

            {/* Layer 4: Structured Memory Facts */}
            <div className="space-y-2.5 pt-2" style={{ borderTop: "1px solid var(--kore-border)" }}>
              <div className="text-[13px] font-semibold">
                Durable Memory Facts ({workspaceFacts.length})
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={newFactText}
                  onChange={(e) => setNewFactText(e.target.value)}
                  placeholder="Add a durable workspace preference or fact..."
                  className="flex-1 min-w-[200px] rounded-lg px-3 py-1.5 text-[12px] outline-none"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                  }}
                />
                <select
                  value={newFactCat}
                  onChange={(e) =>
                    setNewFactCat(e.target.value as MemoryFact["category"])
                  }
                  className="rounded-lg px-2.5 py-1.5 text-[12px] outline-none"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                    color: "var(--kore-text-primary)",
                  }}
                >
                  <option value="preference">Preference</option>
                  <option value="wealth">Wealth</option>
                  <option value="workflow">Workflow</option>
                  <option value="learning">Learning</option>
                  <option value="personal">Personal</option>
                </select>
                <button
                  type="button"
                  disabled={!newFactText.trim()}
                  onClick={handleAddFact}
                  className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[12px] font-medium text-white whitespace-nowrap cursor-pointer disabled:opacity-40"
                  style={{ background: "var(--kore-accent)" }}
                >
                  <Plus size={12} /> Add Fact
                </button>
              </div>

              <div className="space-y-1.5">
                {workspaceFacts.map((fact) => (
                  <div
                    key={fact.id}
                    className="flex items-start justify-between gap-2 rounded-xl px-3 py-2"
                    style={{
                      background: "var(--kore-surface-1)",
                      border: "1px solid var(--kore-border)",
                    }}
                  >
                    <div className="min-w-0">
                      <div className="text-[12px] font-medium">{fact.fact}</div>
                      <div
                        className="kore-tabular text-[10px] capitalize"
                        style={{ color: "var(--kore-text-muted)" }}
                      >
                        {fact.category} · {Math.round(fact.confidence * 100)}% confidence ·{" "}
                        {fact.source}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteFact(fact.id)}
                      className="rounded-md p-1 cursor-pointer shrink-0"
                      style={{ color: "var(--kore-danger)" }}
                      aria-label="Delete memory fact"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: APPEARANCE & POWER-USER STUDIO */}
        {tab === "appearance" && <AppearanceStudioTab />}
      </div>
    </div>
  );
}
