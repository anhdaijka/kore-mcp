import { useState } from "react";
import { ExternalLink, Bookmark } from "lucide-react";
import { karakeepAdapter } from "../../lib/connectors/karakeep";
import { useSatelliteQuery } from "../../lib/query/useSatelliteQuery";
import { useConnectorMode } from "../../kernel/useConnectorMode";
import { SatelliteHeader } from "./SatelliteHeader";

export function KarakeepApp() {
  const endpoint = useConnectorMode((s) => s.getEndpoint("karakeep"));
  const { data, source, warning, isFetching, refetch } = useSatelliteQuery(
    karakeepAdapter,
    "karakeep",
  );
  const items = data ?? [];
  const [activeTag, setActiveTag] = useState<string>("all");

  const tags = ["all", ...Array.from(new Set(items.flatMap((i) => i.tags)))];
  const visible = activeTag === "all" ? items : items.filter((i) => i.tags.includes(activeTag));

  return (
    <div className="flex h-full flex-col">
      <SatelliteHeader
        title="Karakeep Clipper"
        subtitle="Bookmarks, PDFs, YouTube highlights (AGPL-3.0 contract-only)"
        mode={source}
        originalAppUrl={endpoint || "http://localhost:3000"}
        onRefresh={() => void refetch()}
        isFetching={isFetching}
        warning={warning}
      />

      <div className="p-4 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setActiveTag(tag)}
              className="rounded-full px-2.5 py-1 text-[11px] font-medium cursor-pointer"
              style={{
                background: activeTag === tag ? "var(--kore-accent)" : "var(--kore-surface-2)",
                color: activeTag === tag ? "#FFFFFF" : "var(--kore-text-secondary)",
              }}
            >
              {tag === "all" ? "All" : `#${tag}`}
            </button>
          ))}
        </div>

        <div className="space-y-2.5">
          {visible.map((item) => (
            <div
              key={item.id}
              className="rounded-xl p-3.5 space-y-2"
              style={{ background: "var(--kore-surface-1)", border: "1px solid var(--kore-border)" }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Bookmark size={14} style={{ color: "var(--kore-warning)" }} className="shrink-0" />
                  <h4 className="text-[13px] font-semibold truncate">{item.title}</h4>
                </div>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 rounded p-1 hover:bg-white/10"
                  style={{ color: "var(--kore-text-secondary)" }}
                >
                  <ExternalLink size={12} />
                </a>
              </div>

              <p className="text-[12px]" style={{ color: "var(--kore-text-secondary)" }}>
                {item.summary}
              </p>

              <blockquote
                className="rounded-lg px-3 py-1.5 text-[11px] italic"
                style={{
                  background: "var(--kore-surface-2)",
                  borderLeft: "2px solid var(--kore-warning)",
                }}
              >
                “{item.highlight}”
              </blockquote>

              <div className="flex items-center justify-between text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
                <div className="flex gap-1.5">
                  {item.tags.map((t) => (
                    <span key={t}>#{t}</span>
                  ))}
                </div>
                <span className="uppercase">{item.type} · {item.createdAt}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
