import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Check, RefreshCw, Search, Cpu, HardDrive } from "lucide-react";
import { useModelHubStore, type NormalizedModel } from "../../lib/ai/discovery";
import type { ReasoningEffort } from "../../kernel/types";

interface ModelPickerPopoverProps {
  onClose: () => void;
}

const EFFORTS: Array<{ id: ReasoningEffort; label: string }> = [
  { id: "low", label: "Low" },
  { id: "medium", label: "Medium" },
  { id: "high", label: "High" },
  { id: "max", label: "Max" },
];

export function ModelPickerPopover({ onClose }: ModelPickerPopoverProps) {
  const [query, setQuery] = useState("");
  const {
    models,
    recentModelIds,
    selectedModelId,
    reasoningEffort,
    notices,
    isRefreshing,
    selectModel,
    setReasoningEffort,
    refreshAllModels,
  } = useModelHubStore();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return models;
    return models.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        m.provider.toLowerCase().includes(q) ||
        (q === "free" && m.isFree) ||
        (q === "local" && m.isLocal),
    );
  }, [models, query]);

  const recentModels = useMemo(() => {
    if (query.trim()) return [];
    return recentModelIds
      .map((id) => models.find((m) => m.id === id))
      .filter((m): m is NormalizedModel => Boolean(m));
  }, [models, recentModelIds, query]);

  const grouped = useMemo(() => {
    const map = new Map<string, NormalizedModel[]>();
    for (const m of filtered) {
      const list = map.get(m.provider) ?? [];
      list.push(m);
      map.set(m.provider, list);
    }
    return Array.from(map.entries());
  }, [filtered]);

  const activeModel = models.find((m) => m.id === selectedModelId);

  const renderRow = (m: NormalizedModel) => {
    const selected = m.id === selectedModelId;
    return (
      <button
        key={`${m.providerId}-${m.id}`}
        type="button"
        onClick={() => {
          selectModel(m.id);
          onClose();
        }}
        className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10 cursor-pointer"
        style={{ background: selected ? "var(--kore-accent-soft)" : undefined }}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-[12px] font-medium">{m.name}</span>
            {m.isFree && (
              <span
                className="shrink-0 rounded px-1 py-0 text-[9px] font-semibold uppercase"
                style={{ background: "rgba(48, 209, 88, 0.18)", color: "var(--kore-success)" }}
              >
                Free
              </span>
            )}
            {m.isLocal && (
              <span
                className="shrink-0 inline-flex items-center gap-0.5 rounded px-1 py-0 text-[9px] font-semibold uppercase"
                style={{ background: "var(--kore-surface-2)", color: "var(--kore-text-secondary)" }}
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
          </div>
        </div>
        {selected && <Check size={14} style={{ color: "var(--kore-accent)" }} />}
      </button>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: 6 }}
      transition={{ type: "spring", bounce: 0, duration: 0.2 }}
      className="kore-glass-popover absolute bottom-11 left-0 z-50 w-[340px] max-w-[calc(100vw-32px)] overflow-hidden rounded-xl origin-bottom-left"
    >
      {/* Search + Refresh */}
      <div
        className="flex items-center gap-2 px-3 py-2"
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
          onClick={() => void refreshAllModels(true)}
          title="Refresh live /models catalogs"
          className="rounded p-1 hover:bg-white/10 cursor-pointer"
          style={{ color: "var(--kore-text-secondary)" }}
        >
          <RefreshCw size={12} className={isRefreshing ? "animate-spin" : ""} />
        </button>
      </div>

      {/* Model Lists */}
      <div className="kore-scroll max-h-[260px] overflow-y-auto p-1.5 space-y-2">
        {recentModels.length > 0 && (
          <div>
            <div
              className="px-2 pb-0.5 text-[10px] font-semibold uppercase tracking-wider"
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
              className="px-2 pb-0.5 text-[10px] font-semibold uppercase tracking-wider"
              style={{ color: "var(--kore-text-muted)" }}
            >
              {providerName}
            </div>
            {items.map(renderRow)}
          </div>
        ))}

        {filtered.length === 0 && (
          <div
            className="py-6 text-center text-[12px]"
            style={{ color: "var(--kore-text-muted)" }}
          >
            No matching models found.
          </div>
        )}

        {notices.length > 0 && (
          <div
            className="mx-1 rounded-lg px-2 py-1.5 text-[10px]"
            style={{
              background: "rgba(255, 159, 10, 0.12)",
              color: "var(--kore-warning)",
            }}
          >
            {notices[0]}
          </div>
        )}
      </div>

      {/* Reasoning Effort Footer */}
      <div
        className="flex items-center justify-between gap-2 px-3 py-2"
        style={{
          borderTop: "1px solid var(--kore-border)",
          background: "var(--kore-surface-1)",
        }}
      >
        <div
          className="flex items-center gap-1 text-[10px] font-medium"
          style={{ color: "var(--kore-text-secondary)" }}
        >
          <Cpu size={12} />
          <span>Reasoning{activeModel && !activeModel.supportsReasoning ? " (Auto)" : ""}</span>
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
                    transition={{ type: "spring", bounce: 0.15, duration: 0.24 }}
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
    </motion.div>
  );
}
