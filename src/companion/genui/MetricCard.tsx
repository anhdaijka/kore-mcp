import { ArrowUpRight } from "lucide-react";
import { kernelBus } from "../../kernel/kernelBus";
import type { MetricCardBlock } from "./types";

interface MetricCardProps {
  block: MetricCardBlock;
}

export function MetricCard({ block }: MetricCardProps) {
  return (
    <div
      className="w-full rounded-xl p-3 space-y-2"
      style={{
        background: "var(--kore-surface-1)",
        border: "1px solid var(--kore-border)",
      }}
    >
      {block.title && (
        <div
          className="text-[11px] font-semibold"
          style={{ color: "var(--kore-text-secondary)" }}
        >
          {block.title}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        {block.items.map((item) => {
          const deltaColor =
            item.tone === "positive"
              ? "var(--kore-success)"
              : item.tone === "warning"
                ? "var(--kore-warning)"
                : item.tone === "danger"
                  ? "var(--kore-danger)"
                  : "var(--kore-text-secondary)";

          return (
            <div
              key={item.label}
              className="rounded-lg p-2.5 space-y-1"
              style={{ background: "var(--kore-surface-2)" }}
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className="truncate text-[10px]"
                  style={{ color: "var(--kore-text-secondary)" }}
                >
                  {item.label}
                </span>
                {item.appId && (
                  <button
                    type="button"
                    onClick={() =>
                      kernelBus.emit("kore:open-app", { appId: item.appId! })
                    }
                    className="rounded p-0.5 hover:opacity-80 cursor-pointer shrink-0"
                    style={{ color: "var(--kore-accent)" }}
                    aria-label={`Open ${item.label} source app`}
                  >
                    <ArrowUpRight size={11} />
                  </button>
                )}
              </div>
              <div className="kore-tabular text-[15px] font-semibold tracking-tight">
                {item.value}
              </div>
              {(item.delta || item.subtitle) && (
                <div className="kore-tabular flex items-center gap-1.5 text-[10px]">
                  {item.delta && (
                    <span className="font-medium" style={{ color: deltaColor }}>
                      {item.delta}
                    </span>
                  )}
                  {item.subtitle && (
                    <span
                      className="truncate"
                      style={{ color: "var(--kore-text-muted)" }}
                    >
                      {item.subtitle}
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {block.disclaimer && (
        <div
          className="text-[10px] leading-snug"
          style={{ color: "var(--kore-text-muted)" }}
        >
          {block.disclaimer}
        </div>
      )}
    </div>
  );
}
