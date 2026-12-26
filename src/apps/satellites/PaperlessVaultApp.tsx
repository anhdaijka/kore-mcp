import { useMemo, useState } from "react";
import { AlertTriangle, CalendarClock, FileSearch, FileText, Search } from "lucide-react";
import {
  daysUntilExpiration,
  paperlessAdapter,
} from "../../lib/connectors/paperless";
import { useSatelliteQuery } from "../../lib/query/useSatelliteQuery";
import { useConnectorMode } from "../../kernel/useConnectorMode";
import { SatelliteWindowShell } from "./SatelliteWindowShell";

type RadarBand = "all" | "7d" | "30d" | "90d";

export function PaperlessVaultApp() {
  const endpoint = useConnectorMode((s) => s.getEndpoint("paperless"));
  const { data: documents, status, asOf, warning, isFetching, refetch } = useSatelliteQuery(
    paperlessAdapter,
    "paperless",
  );

  const [query, setQuery] = useState("");
  const [band, setBand] = useState<RadarBand>("all");
  const [selectedId, setSelectedId] = useState<string>("doc-1");

  const enriched = useMemo(
    () =>
      (documents ?? []).map((doc) => ({
        ...doc,
        daysLeft: daysUntilExpiration(doc.expiresAt),
      })),
    [documents],
  );

  const counts = useMemo(
    () => ({
      d7: enriched.filter((d) => d.daysLeft !== null && d.daysLeft <= 7).length,
      d30: enriched.filter((d) => d.daysLeft !== null && d.daysLeft > 7 && d.daysLeft <= 30).length,
      d90: enriched.filter((d) => d.daysLeft !== null && d.daysLeft > 30 && d.daysLeft <= 90).length,
    }),
    [enriched],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enriched.filter((doc) => {
      if (band === "7d" && !(doc.daysLeft !== null && doc.daysLeft <= 7)) return false;
      if (band === "30d" && !(doc.daysLeft !== null && doc.daysLeft <= 30)) return false;
      if (band === "90d" && !(doc.daysLeft !== null && doc.daysLeft <= 90)) return false;
      if (!q) return true;
      return (
        doc.title.toLowerCase().includes(q) ||
        doc.correspondent.toLowerCase().includes(q) ||
        doc.ocrExcerpt.toLowerCase().includes(q) ||
        doc.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [enriched, band, query]);

  const activeDoc = filtered.find((d) => d.id === selectedId) ?? filtered[0];

  const badgeForDays = (daysLeft: number | null) => {
    if (daysLeft === null) {
      return {
        label: "No Expiry",
        bg: "var(--kore-surface-3)",
        color: "var(--kore-text-muted)",
      };
    }
    if (daysLeft <= 7) {
      return {
        label: `${daysLeft}d · Urgent (≤7d)`,
        bg: "rgba(255, 69, 58, 0.16)",
        color: "var(--kore-danger)",
      };
    }
    if (daysLeft <= 30) {
      return {
        label: `${daysLeft}d · Soon (≤30d)`,
        bg: "rgba(255, 159, 10, 0.16)",
        color: "var(--kore-warning)",
      };
    }
    if (daysLeft <= 90) {
      return {
        label: `${daysLeft}d · Upcoming (≤90d)`,
        bg: "rgba(99, 102, 241, 0.16)",
        color: "#A5B4FC",
      };
    }
    return {
      label: `Valid (${daysLeft}d)`,
      bg: "rgba(48, 209, 88, 0.14)",
      color: "var(--kore-success)",
    };
  };

  return (
    <SatelliteWindowShell
      icon="file-search"
      accentColor="#6366F1"
      title="Paperless-ngx Vault"
      subtitle="OCR document archive · 90 / 30 / 7-day expiration radar"
      status={status}
      asOf={asOf}
      originalAppUrl={endpoint || "http://localhost:8010"}
      onRefresh={() => void refetch()}
      isFetching={isFetching}
      warning={warning}
    >
      <div className="p-4 space-y-4">
        {/* 90 / 30 / 7-Day Expiration Radar KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {(
            [
              {
                id: "7d",
                label: "Expiring ≤ 7 Days",
                count: counts.d7,
                color: "var(--kore-danger)",
                Icon: AlertTriangle,
              },
              {
                id: "30d",
                label: "Expiring 8–30 Days",
                count: counts.d30,
                color: "var(--kore-warning)",
                Icon: CalendarClock,
              },
              {
                id: "90d",
                label: "Expiring 31–90 Days",
                count: counts.d90,
                color: "#818CF8",
                Icon: CalendarClock,
              },
              {
                id: "all",
                label: "Total OCR Vault",
                count: enriched.length,
                color: "var(--kore-text-primary)",
                Icon: FileSearch,
              },
            ] as const
          ).map(({ id, label, count, color, Icon }) => {
            const active = band === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setBand(id)}
                className="rounded-xl p-3 text-left transition-colors cursor-pointer"
                style={{
                  background: active ? "var(--kore-accent-soft)" : "var(--kore-surface-2)",
                  border: active
                    ? "1px solid rgba(10, 132, 255, 0.4)"
                    : "1px solid var(--kore-border)",
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-medium" style={{ color: "var(--kore-text-secondary)" }}>
                    {label}
                  </span>
                  <Icon size={12} style={{ color }} />
                </div>
                <div className="kore-tabular text-[20px] font-semibold mt-1" style={{ color }}>
                  {count}
                </div>
              </button>
            );
          })}
        </div>

        {/* Full-Text OCR Search */}
        <div
          className="flex items-center gap-2 rounded-xl px-3 py-2"
          style={{
            background: "var(--kore-surface-2)",
            border: "1px solid var(--kore-border)",
          }}
        >
          <Search size={13} style={{ color: "var(--kore-text-muted)" }} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Full-text OCR search (policy numbers, serials, lease terms, correspondents)..."
            className="flex-1 bg-transparent text-[12px] outline-none"
            style={{ color: "var(--kore-text-primary)" }}
          />
        </div>

        {/* Documents Master-Detail */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-6 space-y-2">
            {filtered.length === 0 ? (
              <div
                className="rounded-xl p-6 text-center text-[12px]"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                  color: "var(--kore-text-muted)",
                }}
              >
                No OCR documents match your radar filter.
              </div>
            ) : (
              filtered.map((doc) => {
                const badge = badgeForDays(doc.daysLeft);
                const selected = doc.id === activeDoc?.id;
                return (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => setSelectedId(doc.id)}
                    className="w-full text-left rounded-xl p-3 space-y-1.5 transition-colors cursor-pointer"
                    style={{
                      background: selected ? "var(--kore-accent-soft)" : "var(--kore-surface-2)",
                      border: selected
                        ? "1px solid rgba(10, 132, 255, 0.4)"
                        : "1px solid var(--kore-border)",
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[12px] font-semibold leading-snug">{doc.title}</span>
                      <span
                        className="kore-tabular rounded-full px-2 py-0.5 text-[10px] font-medium shrink-0"
                        style={{ background: badge.bg, color: badge.color }}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <div className="text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
                      {doc.correspondent} · {doc.docType} · {doc.pageCount} pages
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* OCR Inspector Pane */}
          <div className="lg:col-span-6">
            {activeDoc && (
              <div
                className="rounded-xl p-4 space-y-3 h-full"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                }}
              >
                <div className="flex items-center gap-2">
                  <FileText size={15} style={{ color: "#818CF8" }} />
                  <h3 className="text-[13px] font-semibold">{activeDoc.title}</h3>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div
                    className="rounded-lg p-2"
                    style={{ background: "var(--kore-surface-1)" }}
                  >
                    <div className="text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
                      Correspondent
                    </div>
                    <div className="font-medium mt-0.5">{activeDoc.correspondent}</div>
                  </div>
                  <div
                    className="rounded-lg p-2"
                    style={{ background: "var(--kore-surface-1)" }}
                  >
                    <div className="text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
                      Expires At
                    </div>
                    <div className="kore-tabular font-medium mt-0.5">
                      {activeDoc.expiresAt ?? "Permanent Archive"}
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <div
                    className="text-[10px] font-semibold uppercase tracking-wider"
                    style={{ color: "var(--kore-text-muted)" }}
                  >
                    Extracted OCR Text Preview
                  </div>
                  <div
                    className="rounded-lg p-3 font-mono text-[11px] leading-relaxed"
                    style={{
                      background: "var(--kore-surface-1)",
                      border: "1px solid var(--kore-border)",
                      color: "var(--kore-text-secondary)",
                    }}
                  >
                    {activeDoc.ocrExcerpt}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {activeDoc.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md px-2 py-0.5 text-[10px]"
                      style={{
                        background: "var(--kore-surface-3)",
                        color: "var(--kore-text-secondary)",
                      }}
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </SatelliteWindowShell>
  );
}
