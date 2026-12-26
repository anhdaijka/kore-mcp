import { ExternalLink, RefreshCw } from "lucide-react";
import type { ConnectorMode } from "../../kernel/types";

interface SatelliteHeaderProps {
  title: string;
  subtitle: string;
  mode: ConnectorMode;
  originalAppUrl: string;
  onRefresh?: () => void;
  isFetching?: boolean;
  warning?: string;
}

export function SatelliteHeader({
  title,
  subtitle,
  mode,
  originalAppUrl,
  onRefresh,
  isFetching = false,
  warning,
}: SatelliteHeaderProps) {
  return (
    <div
      className="shrink-0 px-4 py-3 space-y-2"
      style={{
        borderBottom: "1px solid var(--kore-border)",
        background: "var(--kore-surface-1)",
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-[15px] font-semibold tracking-tight truncate">{title}</h2>
            <span
              className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase"
              style={{
                background:
                  mode === "live" ? "rgba(48, 209, 88, 0.16)" : "rgba(255, 159, 10, 0.16)",
                color: mode === "live" ? "var(--kore-success)" : "var(--kore-warning)",
              }}
            >
              {mode === "live" ? "Live" : "Mock Preview"}
            </span>
          </div>
          <p className="text-[11px] truncate" style={{ color: "var(--kore-text-secondary)" }}>
            {subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium hover:bg-white/10 active:scale-95 transition-transform cursor-pointer"
              style={{ background: "var(--kore-surface-2)", color: "var(--kore-text-primary)" }}
            >
              <RefreshCw size={12} className={isFetching ? "animate-spin" : ""} />
              Refresh
            </button>
          )}
          <a
            href={originalAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-white hover:opacity-90"
            style={{ background: "var(--kore-accent)" }}
          >
            <span>Open Original App</span>
            <ExternalLink size={12} />
          </a>
        </div>
      </div>

      {warning && (
        <div
          className="rounded-lg px-2.5 py-1.5 text-[11px]"
          style={{
            background: "rgba(255, 159, 10, 0.12)",
            color: "var(--kore-warning)",
          }}
        >
          {warning}
        </div>
      )}
    </div>
  );
}
