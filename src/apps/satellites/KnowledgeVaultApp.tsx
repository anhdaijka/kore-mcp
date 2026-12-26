import { useMemo, useState } from "react";
import { ArrowUpRight, Edit3, Eye, FileText, Link2, Search, Sparkles } from "lucide-react";
import { knowledgeAdapter, type VaultNote } from "../../lib/connectors/knowledge";
import { useSatelliteQuery } from "../../lib/query/useSatelliteQuery";
import { useConnectorMode } from "../../kernel/useConnectorMode";
import { MarkdownView } from "../../components/MarkdownView";
import { SatelliteWindowShell } from "./SatelliteWindowShell";

function extractWikiLinks(markdown: string): string[] {
  const matches = markdown.match(/\[\[([^\]]+)\]\]/g) ?? [];
  return Array.from(new Set(matches.map((m) => m.slice(2, -2).trim()).filter(Boolean)));
}

export function KnowledgeVaultApp() {
  const endpoint = useConnectorMode((s) => s.getEndpoint("kb_git"));
  const { data: fetchedNotes, status, asOf, warning, isFetching, refetch } = useSatelliteQuery(
    knowledgeAdapter,
    "kb_git",
  );

  const [editedBodies, setEditedBodies] = useState<Record<string, string>>({});
  const [selectedId, setSelectedId] = useState<string>("kb-1");
  const [search, setSearch] = useState("");
  const [editorMode, setEditorMode] = useState<"read" | "edit">("read");

  const notes: VaultNote[] = useMemo(() => {
    return (fetchedNotes ?? []).map((note) => {
      const overrideBody = editedBodies[note.id];
      if (overrideBody === undefined) return note;
      return {
        ...note,
        body: overrideBody,
        links: extractWikiLinks(overrideBody),
      };
    });
  }, [fetchedNotes, editedBodies]);

  // Hybrid lexical + tag + frontmatter scoring with inline citation snippet
  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) {
      return notes.map((note) => ({ note, score: 1, citation: note.excerpt }));
    }
    const tokens = q.split(/\s+/).filter(Boolean);
    return notes
      .map((note) => {
        const hayTitle = note.title.toLowerCase();
        const hayBody = note.body.toLowerCase();
        const hayTags = note.tags.join(" ").toLowerCase();
        let score = 0;
        for (const t of tokens) {
          if (hayTitle.includes(t)) score += 3;
          if (hayTags.includes(t)) score += 2;
          if (hayBody.includes(t)) score += 1.5;
        }
        const matchedLine =
          note.body
            .split("\n")
            .find((line) => tokens.some((t) => line.toLowerCase().includes(t))) ?? note.excerpt;
        return {
          note,
          score,
          citation: matchedLine.replace(/^#+\s*/, "").trim().slice(0, 110),
        };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score);
  }, [notes, search]);

  const activeNote =
    notes.find((n) => n.id === selectedId) ?? searchResults[0]?.note ?? notes[0];

  const backlinks = useMemo(() => {
    if (!activeNote) return [];
    const targetLower = activeNote.title.toLowerCase();
    return notes.filter(
      (n) =>
        n.id !== activeNote.id &&
        n.links.some((link) => link.toLowerCase() === targetLower),
    );
  }, [notes, activeNote]);

  const navigateToWikiLink = (linkTitle: string) => {
    const target = notes.find((n) => n.title.toLowerCase() === linkTitle.toLowerCase());
    if (target) {
      setSelectedId(target.id);
      setEditorMode("read");
    }
  };

  return (
    <SatelliteWindowShell
      icon="book-open"
      accentColor="#5E5CE6"
      title="Knowledge Vault"
      subtitle="Obsidian / Git Markdown · YAML frontmatter, [[wiki-links]] & hybrid search"
      status={status}
      asOf={asOf}
      originalAppUrl={endpoint || "https://github.com"}
      onRefresh={() => void refetch()}
      isFetching={isFetching}
      warning={warning}
    >
      <div className="flex flex-col h-full min-h-[420px]">
        {/* Hybrid Search Bar */}
        <div
          className="px-4 py-2.5 flex items-center gap-2 shrink-0"
          style={{ borderBottom: "1px solid var(--kore-border)" }}
        >
          <div
            className="flex flex-1 items-center gap-2 rounded-lg px-2.5 py-1.5"
            style={{
              background: "var(--kore-surface-2)",
              border: "1px solid var(--kore-border)",
            }}
          >
            <Search size={13} style={{ color: "var(--kore-text-muted)" }} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Hybrid search across titles, #tags, YAML frontmatter, and body..."
              className="flex-1 bg-transparent text-[12px] outline-none"
              style={{ color: "var(--kore-text-primary)" }}
            />
            {search.trim() && (
              <span
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium"
                style={{
                  background: "rgba(94, 92, 230, 0.16)",
                  color: "#A5B4FC",
                }}
              >
                <Sparkles size={10} />
                <span>{searchResults.length} cited</span>
              </span>
            )}
          </div>
        </div>

        {/* Master-Detail Split */}
        <div className="flex flex-1 min-h-0 flex-col md:flex-row">
          {/* Left Note List with Citations */}
          <aside
            className="w-full md:w-64 shrink-0 overflow-y-auto kore-scroll p-2.5 space-y-1.5"
            style={{ borderRight: "1px solid var(--kore-border)" }}
          >
            {searchResults.length === 0 ? (
              <div
                className="px-2 py-6 text-center text-[11px]"
                style={{ color: "var(--kore-text-muted)" }}
              >
                No vault notes match "{search}".
              </div>
            ) : (
              searchResults.map(({ note, citation, score }) => {
                const active = note.id === activeNote?.id;
                return (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => setSelectedId(note.id)}
                    className="w-full text-left rounded-xl p-2.5 transition-colors cursor-pointer"
                    style={{
                      background: active ? "var(--kore-accent-soft)" : "transparent",
                      border: active
                        ? "1px solid rgba(10, 132, 255, 0.35)"
                        : "1px solid transparent",
                    }}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="flex items-center gap-1.5 text-[12px] font-medium truncate">
                        <FileText size={12} className="shrink-0" />
                        <span className="truncate">{note.title}</span>
                      </span>
                      {search.trim() && (
                        <span
                          className="kore-tabular text-[9px] rounded px-1 py-0.5 shrink-0"
                          style={{
                            background: "var(--kore-surface-3)",
                            color: "var(--kore-text-secondary)",
                          }}
                        >
                          {Math.min(99, Math.round(score * 18))}%
                        </span>
                      )}
                    </div>
                    <div
                      className="text-[10px] mt-1 line-clamp-2"
                      style={{ color: "var(--kore-text-secondary)" }}
                    >
                      {citation}
                    </div>
                    <div
                      className="text-[10px] mt-1 truncate"
                      style={{ color: "var(--kore-text-muted)" }}
                    >
                      {note.path}
                    </div>
                  </button>
                );
              })
            )}
          </aside>

          {/* Right Reader/Editor + YAML Inspector + Backlinks */}
          {activeNote && (
            <div className="flex-1 min-w-0 overflow-y-auto kore-scroll p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-[15px] font-semibold">{activeNote.title}</h3>
                  <div className="text-[11px]" style={{ color: "var(--kore-text-muted)" }}>
                    {activeNote.path} · Updated {activeNote.updatedAt}
                  </div>
                </div>
                <div
                  className="inline-flex rounded-lg p-0.5"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setEditorMode("read")}
                    className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium cursor-pointer"
                    style={{
                      background:
                        editorMode === "read" ? "var(--kore-accent)" : "transparent",
                      color:
                        editorMode === "read" ? "#FFFFFF" : "var(--kore-text-secondary)",
                    }}
                  >
                    <Eye size={11} />
                    <span>Reader</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorMode("edit")}
                    className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium cursor-pointer"
                    style={{
                      background:
                        editorMode === "edit" ? "var(--kore-accent)" : "transparent",
                      color:
                        editorMode === "edit" ? "#FFFFFF" : "var(--kore-text-secondary)",
                    }}
                  >
                    <Edit3 size={11} />
                    <span>Markdown</span>
                  </button>
                </div>
              </div>

              {/* YAML Frontmatter Inspector */}
              <div
                className="rounded-xl p-3 space-y-1.5"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                }}
              >
                <div
                  className="text-[10px] font-semibold uppercase tracking-wider"
                  style={{ color: "var(--kore-text-muted)" }}
                >
                  YAML Frontmatter Inspector
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-[11px]">
                  {Object.entries(activeNote.frontmatter).map(([key, val]) => (
                    <div key={key} className="flex items-baseline gap-2">
                      <span
                        className="font-mono text-[10px] shrink-0"
                        style={{ color: "#A5B4FC" }}
                      >
                        {key}:
                      </span>
                      <span
                        className="truncate"
                        style={{ color: "var(--kore-text-secondary)" }}
                      >
                        {Array.isArray(val) ? val.join(", ") : val}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Body Reader or Live Markdown Editor */}
              {editorMode === "edit" ? (
                <textarea
                  value={activeNote.body}
                  onChange={(e) =>
                    setEditedBodies((prev) => ({
                      ...prev,
                      [activeNote.id]: e.target.value,
                    }))
                  }
                  rows={10}
                  className="w-full rounded-xl p-3 font-mono text-[12px] leading-relaxed outline-none resize-y"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                    color: "var(--kore-text-primary)",
                  }}
                />
              ) : (
                <div
                  className="rounded-xl p-4"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                  }}
                >
                  <MarkdownView content={activeNote.body} />
                </div>
              )}

              {/* Outgoing Wiki-Links & Incoming Backlinks */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div
                  className="rounded-xl p-3 space-y-2"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                  }}
                >
                  <div
                    className="flex items-center gap-1.5 text-[11px] font-semibold"
                    style={{ color: "var(--kore-text-secondary)" }}
                  >
                    <Link2 size={12} />
                    <span>Outgoing [[Wiki-Links]] ({activeNote.links.length})</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeNote.links.map((link) => {
                      const exists = notes.some(
                        (n) => n.title.toLowerCase() === link.toLowerCase(),
                      );
                      return (
                        <button
                          key={link}
                          type="button"
                          onClick={() => navigateToWikiLink(link)}
                          disabled={!exists}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] transition-colors cursor-pointer disabled:opacity-50"
                          style={{
                            background: "var(--kore-surface-3)",
                            color: exists ? "var(--kore-accent)" : "var(--kore-text-muted)",
                          }}
                        >
                          <span>[[{link}]]</span>
                          {exists && <ArrowUpRight size={10} />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div
                  className="rounded-xl p-3 space-y-2"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                  }}
                >
                  <div
                    className="flex items-center gap-1.5 text-[11px] font-semibold"
                    style={{ color: "var(--kore-text-secondary)" }}
                  >
                    <Link2 size={12} />
                    <span>Incoming Backlinks ({backlinks.length})</span>
                  </div>
                  {backlinks.length === 0 ? (
                    <div className="text-[11px]" style={{ color: "var(--kore-text-muted)" }}>
                      No other notes reference this document yet.
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {backlinks.map((bl) => (
                        <button
                          key={bl.id}
                          type="button"
                          onClick={() => setSelectedId(bl.id)}
                          className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-[11px] hover:bg-white/5 cursor-pointer"
                          style={{ background: "var(--kore-surface-3)" }}
                        >
                          <span className="font-medium truncate">{bl.title}</span>
                          <ArrowUpRight size={11} style={{ color: "var(--kore-accent)" }} />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </SatelliteWindowShell>
  );
}
