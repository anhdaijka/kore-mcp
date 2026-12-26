import type { ReactNode } from "react";
import { AlertCircle, CheckCircle2, ExternalLink, RefreshCw, WifiOff } from "lucide-react";
import type { ConnectorStatus } from "../../lib/connectors/types";
import { SquircleAppIcon } from "../../shell/AppIcon";

interface SatelliteWindowShellProps {
  icon: string;
  accentColor: string;
  title: string;
  subtitle: string;
  status: ConnectorStatus;
  asOf?: string | null;
  originalAppUrl: string;
  onRefresh?: () => void;
  isFetching?: boolean;
  warning?: string;
  footer?: ReactNode;
  children: ReactNode;
}

export function SatelliteWindowShell({
  icon,
  accentColor,
  title,
  subtitle,
  status,
  asOf,
  originalAppUrl,
  onRefresh,
  isFetching = false,
  warning,
  footer,
  children,
}: SatelliteWindowShellProps) {
  const statusStyles =
    status === "live"
      ? {
          bg: "rgba(48, 209, 88, 0.16)",
          color: "var(--kore-success)",
          label: "Live",
          Icon: CheckCircle2,
        }
      : status === "offline"
        ? {
            bg: "rgba(255, 69, 58, 0.16)",
            color: "var(--kore-danger)",
            label: "Offline",
            Icon: WifiOff,
          }
        : {
            bg: "rgba(255, 159, 10, 0.16)",
            color: "var(--kore-warning)",
            label: "Mock",
            Icon: AlertCircle,
          };

  const StatusIcon = statusStyles.Icon;

  return (
    <div className="flex h-full flex-col">
      {/* Standardized Satellite Chrome Header */}
      <div
        className="shrink-0 px-4 py-3 space-y-2"
        style={{
          borderBottom: "1px solid var(--kore-border)",
          background: "var(--kore-surface-1)",
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <SquircleAppIcon name={icon} accentColor={accentColor} size="sm" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-[14px] font-semibold tracking-tight truncate">
                  {title}
                </h2>
                <span
                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap shrink-0"
                  style={{
                    background: statusStyles.bg,
                    color: statusStyles.color,
                  }}
                >
                  <StatusIcon size={10} />
                  <span>{statusStyles.label}</span>
                </span>
              </div>
              <p
                className="kore-tabular text-[11px] truncate"
                style={{ color: "var(--kore-text-secondary)" }}
              >
                {subtitle}
                {asOf ? ` · As of ${asOf.slice(0, 16).replace("T", " ")}` : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap hover:bg-white/10 active:scale-95 transition-transform cursor-pointer"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                  color: "var(--kore-text-primary)",
                }}
              >
                <RefreshCw size={12} className={isFetching ? "animate-spin" : ""} />
                <span>Refresh</span>
              </button>
            )}
            <a
              href={originalAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-white whitespace-nowrap hover:opacity-90"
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

      {/* Scrollable Window Body */}
      <div className="kore-scroll flex-1 min-h-0 overflow-y-auto">{children}</div>

      {/* Optional Compliance / Domain Footer */}
      {footer && (
        <div
          className="shrink-0 px-4 py-2 text-[10px]"
          style={{
            borderTop: "1px solid var(--kore-border)",
            background: "var(--kore-surface-1)",
            color: "var(--kore-text-muted)",
          }}
        >
          {footer}
        </div>
      )}
    </div>
  );
}
