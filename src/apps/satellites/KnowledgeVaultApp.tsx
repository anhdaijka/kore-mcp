import { useState } from "react";
import { FileText, Link2, Search } from "lucide-react";
import { knowledgeAdapter } from "../../lib/connectors/knowledge";
import { useSatelliteQuery } from "../../lib/query/useSatelliteQuery";
import { SatelliteHeader } from "./SatelliteHeader";

export function KnowledgeVaultApp() {
  const { data, source, warning, isFetching, refetch } = useSatelliteQuery(
    knowledgeAdapter,
    "kb_git",
  );
  const notes = data ?? [];
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string>("kb-1");

  const filtered = notes.filter((n) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      n.title.toLowerCase().includes(q) ||
      n.body.toLowerCase().includes(q) ||
      n.tags.some((t) => t.toLowerCase().includes(q))
    );
  });

  const active = filtered.find((n) => n.id === selectedId) ?? filtered[0];

  return (
    <div className="flex h-full flex-col">
      <SatelliteHeader
        title="Knowledge Vault"
        subtitle="Git-synced Markdown notes with [[wiki-links]] & hybrid search"
        mode={source}
        originalAppUrl="https://github.com"
        onRefresh={() => void refetch()}
        isFetching={isFetching}
        warning={warning}
      />

      <div className="flex flex-1 min-h-0">
        {/* Sidebar */}
        <div
          className="w-[230px] shrink-0 flex flex-col p-3 gap-2 overflow-y-auto kore-scroll"
          style={{ borderRight: "1px solid var(--kore-border)" }}
        >
          <div
            className="flex items-center gap-1.5 rounded-lg px-2 py-1.5"
            style={{ background: "var(--kore-surface-2)" }}
          >
            <Search size={12} style={{ color: "var(--kore-text-muted)" }} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search vault..."
              className="w-full bg-transparent text-[11px] outline-none"
            />
          </div>

          {filtered.map((note) => (
            <button
              key={note.id}
              type="button"
              onClick={() => setSelectedId(note.id)}
              className="rounded-lg p-2 text-left cursor-pointer hover:bg-white/10"
              style={{
                background: active?.id === note.id ? "var(--kore-accent-soft)" : undefined,
              }}
            >
              <div className="flex items-center gap-1.5 text-[12px] font-medium truncate">
                <FileText size={12} style={{ color: "var(--kore-accent)" }} />
                <span className="truncate">{note.title}</span>
              </div>
              <div className="mt-0.5 text-[10px] truncate" style={{ color: "var(--kore-text-muted)" }}>
                {note.path}
              </div>
            </button>
          ))}
        </div>

        {/* Viewer */}
        <div className="flex-1 p-5 overflow-y-auto kore-scroll">
          {active ? (
            <div className="space-y-3">
              <div>
                <div className="text-[10px] kore-mono" style={{ color: "var(--kore-text-muted)" }}>
                  {active.path} · Updated {active.updatedAt}
                </div>
                <h3 className="mt-1 text-[18px] font-semibold tracking-tight">{active.title}</h3>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {active.tags.map((t) => (
                    <span
                      key={t}
                      className="rounded-full px-2 py-0.5 text-[10px]"
                      style={{ background: "var(--kore-surface-2)", color: "var(--kore-text-secondary)" }}
                    >
                      #{t}
                    </span>
                  ))}
                </div>
              </div>

              <div
                className="rounded-xl p-4 text-[13px] leading-relaxed whitespace-pre-wrap"
                style={{ background: "var(--kore-surface-1)", border: "1px solid var(--kore-border)" }}
              >
                {active.body}
              </div>

              <div>
                <div
                  className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold"
                  style={{ color: "var(--kore-text-secondary)" }}
                >
                  <Link2 size={12} /> Outgoing [[wiki-links]]
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {active.links.map((link) => (
                    <span
                      key={link}
                      className="rounded-md px-2 py-1 text-[11px] font-medium"
                      style={{ background: "var(--kore-accent-soft)", color: "var(--kore-accent)" }}
                    >
                      [[{link}]]
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-[12px]" style={{ color: "var(--kore-text-muted)" }}>
              No matching notes.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
