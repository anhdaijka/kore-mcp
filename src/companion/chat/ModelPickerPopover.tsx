import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  AlertTriangle,
  Check,
  Cpu,
  HardDrive,
  Plus,
  RefreshCw,
  Search,
  Settings2,
} from "lucide-react";
import {
  makeModelKey,
  mapReasoningEffortToProviderParams,
  useModelHubStore,
  type NormalizedModel,
} from "../../lib/ai/discovery";
import { useWindowManagerStore } from "../../kernel/useWindowManagerStore";
import type { ReasoningEffort } from "../../kernel/types";

interface ModelPickerPopoverProps {
  onClose: () => void;
  align?: "left" | "right";
}

const EFFORTS: readonly { id: ReasoningEffort; label: string }[] = [
  { id: "low", label: "Low" },
  { id: "medium", label: "Medium" },
  { id: "high", label: "High" },
  { id: "max", label: "Max" },
] as const;

export function ModelPickerPopover({
  onClose,
  align = "left",
}: ModelPickerPopoverProps) {
  const [query, setQuery] = useState("");
  const [manualOpen, setManualOpen] = useState(false);
  const [manualProviderId, setManualProviderId] = useState("prov-anthropic");
  const [manualModelId, setManualModelId] = useState("");

  const {
    providers,
    models,
    recentModelKeys,
    selectedModelKey,
    reasoningEffort,
    notices,
    isRefreshing,
    lastRefreshedAt,
    selectModel,
    setReasoningEffort,
    addManualModel,
    refreshAllModels,
  } = useModelHubStore();

  const openApp = useWindowManagerStore((s) => s.openApp);

  // Trigger live /models discovery automatically on first open if catalog is empty
  useEffect(() => {
    if (models.length === 0 && !isRefreshing && lastRefreshedAt === null) {
      void refreshAllModels(false);
    }
  }, [models.length, isRefreshing, lastRefreshedAt, refreshAllModels]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return models;
    return models.filter((m) => {
      if (q === "free") return m.isFree;
      if (q === "local") return m.isLocal;
      if (q === "thinking" || q === "reasoning") return m.supportsReasoning;
      return (
        m.name.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        m.provider.toLowerCase().includes(q) ||
        (q.includes("free") && m.isFree)
      );
    });
  }, [models, query]);

  const recentModels = useMemo(() => {
    if (query.trim()) return [];
    return recentModelKeys
      .map((key) =>
        models.find((m) => makeModelKey(m.providerId, m.id) === key),
      )
      .filter((m): m is NormalizedModel => Boolean(m));
  }, [models, recentModelKeys, query]);

  const grouped = useMemo(() => {
    const map = new Map<string, NormalizedModel[]>();
    for (const m of filtered) {
      const list = map.get(m.provider) ?? [];
      list.push(m);
      map.set(m.provider, list);
    }
    return Array.from(map.entries());
  }, [filtered]);

  const activeModel =
    models.find((m) => makeModelKey(m.providerId, m.id) === selectedModelKey) ??
    models[0];

  const mappedParam = mapReasoningEffortToProviderParams(
    activeModel?.providerType ?? "openrouter",
    reasoningEffort,
  );

  const handleAddManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualModelId.trim()) return;
    const added = addManualModel(manualProviderId, manualModelId.trim());
    if (added) {
      setManualModelId("");
      setManualOpen(false);
      onClose();
    }
  };

  const renderRow = (m: NormalizedModel) => {
    const key = makeModelKey(m.providerId, m.id);
    const selected = key === selectedModelKey;
    return (
      <button
        key={key}
        type="button"
        onClick={() => {
          selectModel(key);
          onClose();
        }}
        className="kore-hover-surface flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left cursor-pointer"
        style={{ background: selected ? "var(--kore-accent-soft)" : undefined }}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-[12px] font-medium">{m.name}</span>
            {m.isFree && (
              <span
                className="shrink-0 rounded px-1 py-0 text-[9px] font-semibold"
                style={{
                  background: "var(--kore-success-soft)",
                  color: "var(--kore-success)",
                }}
              >
                Free
              </span>
            )}
            {m.isLocal && (
              <span
                className="shrink-0 inline-flex items-center gap-0.5 rounded px-1 py-0 text-[9px] font-semibold"
                style={{
                  background: "var(--kore-surface-2)",
                  color: "var(--kore-text-secondary)",
                }}
              >
                <HardDrive size={8} />
                Local
              </span>
            )}
          </div>
          <div
            className="truncate text-[10px]"
            style={{ color: "var(--kore-text-muted)" }}
          >
            {m.provider} · {m.id}
            {m.supportsReasoning ? " · Reasoning" : ""}
          </div>
        </div>
        {selected && (
          <Check
            size={14}
            className="shrink-0"
            style={{ color: "var(--kore-accent)" }}
          />
        )}
      </button>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: 6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: 6 }}
      transition={{ type: "spring", bounce: 0, duration: 0.18 }}
      className={`kore-glass-popover absolute bottom-11 z-50 w-[360px] max-w-[calc(100vw-28px)] overflow-hidden rounded-xl ${
        align === "right" ? "right-0 origin-bottom-right" : "left-0 origin-bottom-left"
      }`}
    >
      {/* Sticky Search + Refresh + Settings */}
      <div
        className="flex items-center gap-1.5 px-3 py-2"
        style={{ borderBottom: "1px solid var(--kore-border)" }}
      >
        <Search size={14} style={{ color: "var(--kore-text-muted)" }} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search models, provider, or 'free'..."
          className="w-full bg-transparent text-[12px] outline-none"
          style={{ color: "var(--kore-text-primary)" }}
          autoFocus
        />
        <button
          type="button"
          onClick={() => setManualOpen((v) => !v)}
          title="Add manual Model ID (for CORS-blocked providers like Anthropic)"
          aria-label="Add manual model ID"
          className="kore-hover-surface rounded p-1 cursor-pointer"
          style={{
            color: manualOpen ? "var(--kore-accent)" : "var(--kore-text-secondary)",
          }}
        >
          <Plus size={13} />
        </button>
        <button
          type="button"
          onClick={() => void refreshAllModels(true)}
          title="Refresh live /models catalogs"
          aria-label="Refresh models"
          className="kore-hover-surface rounded p-1 cursor-pointer"
          style={{ color: "var(--kore-text-secondary)" }}
        >
          <RefreshCw size={12} className={isRefreshing ? "animate-spin" : ""} />
        </button>
        <button
          type="button"
          onClick={() => {
            openApp("system-settings");
            onClose();
          }}
          title="Configure AI Providers & API Keys"
          aria-label="Open AI Provider Settings"
          className="kore-hover-surface rounded p-1 cursor-pointer"
          style={{ color: "var(--kore-text-secondary)" }}
        >
          <Settings2 size={12} />
        </button>
      </div>

      {/* Inline Manual Model ID Adder (CORS fallback) */}
      {manualOpen && (
        <form
          onSubmit={handleAddManual}
          className="space-y-2 px-3 py-2.5"
          style={{
            borderBottom: "1px solid var(--kore-border)",
            background: "var(--kore-surface-1)",
          }}
        >
          <div className="text-[10px] font-medium" style={{ color: "var(--kore-text-secondary)" }}>
            Manual Model ID (for CORS-restricted endpoints like Anthropic direct)
          </div>
          <div className="flex items-center gap-1.5">
            <select
              value={manualProviderId}
              onChange={(e) => setManualProviderId(e.target.value)}
              className="rounded-lg px-2 py-1 text-[11px] outline-none"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
                color: "var(--kore-text-primary)",
              }}
            >
              {providers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
            <input
              value={manualModelId}
              onChange={(e) => setManualModelId(e.target.value)}
              placeholder="e.g. claude-sonnet-4-5"
              className="kore-mono flex-1 min-w-0 rounded-lg px-2 py-1 text-[11px] outline-none"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
                color: "var(--kore-text-primary)",
              }}
            />
            <button
              type="submit"
              className="rounded-lg px-2.5 py-1 text-[11px] font-medium text-white cursor-pointer shrink-0"
              style={{ background: "var(--kore-accent)" }}
            >
              Add
            </button>
          </div>
        </form>
      )}

      {/* Scrollable Model Groups */}
      <div className="kore-scroll max-h-[260px] overflow-y-auto p-1.5 space-y-2">
        {isRefreshing && models.length === 0 && (
          <div
            className="flex items-center justify-center gap-2 py-8 text-[12px]"
            style={{ color: "var(--kore-text-secondary)" }}
          >
            <RefreshCw size={13} className="animate-spin" />
            <span>Discovering live /models catalogs...</span>
          </div>
        )}

        {recentModels.length > 0 && (
          <div>
            <div
              className="px-2 pb-0.5 text-[10px] font-semibold"
              style={{ color: "var(--kore-text-muted)" }}
            >
              Recent
            </div>
            {recentModels.map(renderRow)}
          </div>
        )}

        {grouped.map(([providerName, items]) => (
          <div key={providerName}>
            <div
              className="flex items-center justify-between px-2 pb-0.5 text-[10px] font-semibold"
              style={{ color: "var(--kore-text-muted)" }}
            >
              <span>{providerName}</span>
              <span className="kore-tabular font-normal">{items.length}</span>
            </div>
            {items.map(renderRow)}
          </div>
        ))}

        {!isRefreshing && filtered.length === 0 && (
          <div className="space-y-2 px-3 py-6 text-center text-[11px]">
            <div style={{ color: "var(--kore-text-secondary)" }}>
              {models.length === 0
                ? "No live models discovered yet. Refresh or configure an AI provider in Settings."
                : "No models match your search."}
            </div>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => void refreshAllModels(true)}
                className="rounded-lg px-2.5 py-1 text-[11px] font-medium text-white cursor-pointer"
                style={{ background: "var(--kore-accent)" }}
              >
                Discover Live /models
              </button>
              <button
                type="button"
                onClick={() => {
                  openApp("system-settings");
                  onClose();
                }}
                className="rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer"
                style={{
                  background: "var(--kore-surface-2)",
                  color: "var(--kore-text-primary)",
                }}
              >
                Provider Settings
              </button>
            </div>
          </div>
        )}

        {notices.length > 0 && (
          <div className="space-y-1 px-1 pt-1">
            {notices.slice(0, 2).map((n) => (
              <div
                key={`${n.providerId}-${n.kind}`}
                className="flex items-start gap-1.5 rounded-lg px-2 py-1.5 text-[10px] leading-snug"
                style={{
                  background: "var(--kore-warning-soft)",
                  color: "var(--kore-warning)",
                }}
              >
                <AlertTriangle size={11} className="mt-0.5 shrink-0" />
                <span>{n.message}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Segmented Reasoning Effort Bar */}
      <div
        className="space-y-1.5 px-3 py-2"
        style={{
          borderTop: "1px solid var(--kore-border)",
          background: "var(--kore-surface-1)",
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div
            className="flex items-center gap-1 text-[10px] font-medium"
            style={{ color: "var(--kore-text-secondary)" }}
          >
            <Cpu size={12} />
            <span>Reasoning Effort</span>
          </div>
          <div
            className="flex rounded-lg p-0.5"
            style={{ background: "var(--kore-surface-2)" }}
          >
            {EFFORTS.map((e) => {
              const active = reasoningEffort === e.id;
              return (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => setReasoningEffort(e.id)}
                  className="relative rounded-md px-2 py-0.5 text-[10px] font-medium cursor-pointer transition-colors"
                  style={{
                    color: active ? "#FFFFFF" : "var(--kore-text-secondary)",
                  }}
                >
                  {active && (
                    <motion.span
                      layoutId="reasoning-effort-pill"
                      transition={{ type: "spring", bounce: 0.15, duration: 0.2 }}
                      className="absolute inset-0 rounded-md"
                      style={{ background: "var(--kore-accent)" }}
                    />
                  )}
                  <span className="relative z-10">{e.label}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div
          className="kore-mono flex items-center justify-between text-[9px]"
          style={{ color: "var(--kore-text-muted)" }}
        >
          <span>Param: {mappedParam.label}</span>
          <span>
            {activeModel?.supportsReasoning ? "Thinking model" : "Auto-mapped"}
          </span>
        </div>
      </div>
    </motion.div>
  );
}
