import { useMemo, useState } from "react";
import { Bookmark, ExternalLink, FileText, Globe, Plus, Search, ShieldAlert, Video, X } from "lucide-react";
import { karakeepAdapter, type KarakeepItem } from "../../lib/connectors/karakeep";
import { useSatelliteQuery } from "../../lib/query/useSatelliteQuery";
import { useConnectorMode } from "../../kernel/useConnectorMode";
import { useApprovalsStore } from "../../kernel/useApprovalsStore";
import { wrapUntrustedContent } from "../../lib/ai/chatClient";
import { SatelliteWindowShell } from "./SatelliteWindowShell";

export function KarakeepApp() {
  const endpoint = useConnectorMode((s) => s.getEndpoint("karakeep"));
  const proposeAction = useApprovalsStore((s) => s.proposeAction);
  const { data: fetchedItems, status, asOf, warning, isFetching, refetch } = useSatelliteQuery(
    karakeepAdapter,
    "karakeep",
  );

  const [localClips, setLocalClips] = useState<KarakeepItem[]>([]);
  const [selectedTag, setSelectedTag] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [clipModalOpen, setClipModalOpen] = useState(false);

  // Quick Clip Form State
  const [clipTitle, setClipTitle] = useState("");
  const [clipUrl, setClipUrl] = useState("");
  const [clipType, setClipType] = useState<KarakeepItem["type"]>("link");
  const [clipTags, setClipTags] = useState("reading, research");
  const [clipHighlight, setClipHighlight] = useState("");

  const allItems = useMemo(
    () => [...localClips, ...(fetchedItems ?? [])],
    [localClips, fetchedItems],
  );

  const allTags = useMemo(
    () => Array.from(new Set(allItems.flatMap((i) => i.tags))),
    [allItems],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allItems.filter((item) => {
      const tagOk = selectedTag === "all" || item.tags.includes(selectedTag);
      if (!tagOk) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.highlight.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [allItems, selectedTag, query]);

  const handleSaveClip = (alsoPropose: boolean) => {
    if (!clipTitle.trim() || !clipUrl.trim()) return;
    const parsedTags = clipTags
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);
    const newClip: KarakeepItem = {
      id: `kk-local-${Date.now()}`,
      title: clipTitle.trim(),
      url: clipUrl.trim(),
      type: clipType,
      tags: parsedTags.length > 0 ? parsedTags : ["inbox"],
      summary: "Captured via KoreMCP Quick Clip (untrusted external preview).",
      highlight: clipHighlight.trim() || "Saved for read-later review.",
      createdAt: "2026-12-26",
    };
    setLocalClips((prev) => [newClip, ...prev]);

    if (alsoPropose) {
      proposeAction({
        toolName: "karakeep__propose_clip",
        targetAppId: "sat-karakeep",
        sourceChannel: "satellite",
        humanSummary: `Save web clip "${newClip.title}" to Karakeep (${newClip.type.toUpperCase()})`,
        payload: {
          title: newClip.title,
          url: newClip.url,
          type: newClip.type,
          tags: newClip.tags,
          untrustedExcerpt: wrapUntrustedContent("karakeep_clip", newClip.highlight),
        },
        diffPreview: {
          before: { clipCount: allItems.length },
          after: { clipCount: allItems.length + 1, title: newClip.title },
        },
      });
    }

    setClipTitle("");
    setClipUrl("");
    setClipHighlight("");
    setClipModalOpen(false);
  };

  const typeIcon = (type: KarakeepItem["type"]) => {
    if (type === "pdf") return <FileText size={13} />;
    if (type === "youtube") return <Video size={13} />;
    return <Globe size={13} />;
  };

  return (
    <SatelliteWindowShell
      icon="bookmark"
      accentColor="#FF9F0A"
      title="Karakeep"
      subtitle="Web, PDF & YouTube read-later clips · untrusted external snippets"
      status={status}
      asOf={asOf}
      originalAppUrl={endpoint || "http://localhost:3002"}
      onRefresh={() => void refetch()}
      isFetching={isFetching}
      warning={warning}
    >
      <div className="p-4 space-y-4">
        {/* Search + Tag Bar + Quick Clip Trigger */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            className="flex flex-1 min-w-[200px] items-center gap-2 rounded-lg px-2.5 py-1.5"
            style={{
              background: "var(--kore-surface-2)",
              border: "1px solid var(--kore-border)",
            }}
          >
            <Search size={12} style={{ color: "var(--kore-text-muted)" }} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search titles, highlights, tags..."
              className="flex-1 bg-transparent text-[12px] outline-none"
              style={{ color: "var(--kore-text-primary)" }}
            />
          </div>

          <button
            type="button"
            onClick={() => setClipModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium text-white hover:opacity-90 active:scale-95 transition-transform cursor-pointer"
            style={{ background: "var(--kore-accent)" }}
          >
            <Plus size={13} />
            <span>Quick Clip</span>
          </button>
        </div>

        {/* Tag Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedTag("all")}
            className="rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer"
            style={{
              background: selectedTag === "all" ? "var(--kore-accent)" : "var(--kore-surface-2)",
              color: selectedTag === "all" ? "#FFFFFF" : "var(--kore-text-secondary)",
            }}
          >
            All ({allItems.length})
          </button>
          {allTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setSelectedTag(tag)}
              className="rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer"
              style={{
                background:
                  selectedTag === tag ? "var(--kore-accent)" : "var(--kore-surface-2)",
                color: selectedTag === tag ? "#FFFFFF" : "var(--kore-text-secondary)",
              }}
            >
              #{tag}
            </button>
          ))}
        </div>

        {/* Clipped Cards */}
        <div className="space-y-2.5">
          {filtered.length === 0 ? (
            <div
              className="rounded-xl p-6 text-center text-[12px]"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
                color: "var(--kore-text-muted)",
              }}
            >
              No clips match this filter.
            </div>
          ) : (
            filtered.map((item) => (
              <article
                key={item.id}
                className="rounded-xl p-3.5 space-y-2"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="rounded-lg p-1.5 shrink-0"
                      style={{
                        background: "var(--kore-surface-3)",
                        color: "var(--kore-warning)",
                      }}
                    >
                      {typeIcon(item.type)}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-[13px] font-semibold truncate">{item.title}</h3>
                      <div className="text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
                        {item.type.toUpperCase()} · {item.createdAt}
                      </div>
                    </div>
                  </div>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg p-1.5 hover:bg-white/10 shrink-0"
                    style={{ color: "var(--kore-text-secondary)" }}
                    aria-label={`Open ${item.title}`}
                  >
                    <ExternalLink size={13} />
                  </a>
                </div>

                <p className="text-[12px]" style={{ color: "var(--kore-text-secondary)" }}>
                  {item.summary}
                </p>

                <blockquote
                  className="rounded-lg px-3 py-2 text-[11px] italic"
                  style={{
                    background: "var(--kore-surface-1)",
                    border: "1px solid var(--kore-border)",
                    color: "var(--kore-text-secondary)",
                  }}
                >
                  “{item.highlight}”
                </blockquote>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1">
                    {item.tags.map((t) => (
                      <span
                        key={t}
                        className="rounded-md px-1.5 py-0.5 text-[10px]"
                        style={{
                          background: "var(--kore-surface-3)",
                          color: "var(--kore-text-secondary)",
                        }}
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                  <span
                    className="inline-flex items-center gap-1 text-[10px]"
                    style={{ color: "var(--kore-text-muted)" }}
                  >
                    <ShieldAlert size={10} />
                    <span>Untrusted external preview</span>
                  </span>
                </div>
              </article>
            ))
          )}
        </div>

        {/* Quick Clip Modal */}
        {clipModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: "rgba(0, 0, 0, 0.55)", backdropFilter: "blur(8px)" }}
          >
            <div
              className="w-full max-w-md rounded-2xl p-4 space-y-3"
              style={{
                background: "var(--kore-surface-1)",
                border: "1px solid var(--kore-border)",
                boxShadow: "0 24px 60px rgba(0, 0, 0, 0.45)",
              }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bookmark size={14} style={{ color: "var(--kore-warning)" }} />
                  <h3 className="text-[13px] font-semibold">Quick Clip to Karakeep</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setClipModalOpen(false)}
                  className="rounded-lg p-1 hover:bg-white/10 cursor-pointer"
                  aria-label="Close Quick Clip modal"
                >
                  <X size={14} />
                </button>
              </div>

              <div className="space-y-2.5 text-[12px]">
                <input
                  value={clipTitle}
                  onChange={(e) => setClipTitle(e.target.value)}
                  placeholder="Title (e.g., Postgres RLS Best Practices)"
                  className="w-full rounded-lg px-3 py-2 outline-none"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                  }}
                />
                <input
                  value={clipUrl}
                  onChange={(e) => setClipUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-lg px-3 py-2 outline-none"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                  }}
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={clipType}
                    onChange={(e) => setClipType(e.target.value as KarakeepItem["type"])}
                    className="rounded-lg px-2.5 py-2 outline-none"
                    style={{
                      background: "var(--kore-surface-2)",
                      border: "1px solid var(--kore-border)",
                    }}
                  >
                    <option value="link">Web Link</option>
                    <option value="pdf">PDF Paper</option>
                    <option value="youtube">YouTube Video</option>
                  </select>
                  <input
                    value={clipTags}
                    onChange={(e) => setClipTags(e.target.value)}
                    placeholder="tags (comma separated)"
                    className="rounded-lg px-2.5 py-2 outline-none"
                    style={{
                      background: "var(--kore-surface-2)",
                      border: "1px solid var(--kore-border)",
                    }}
                  />
                </div>
                <textarea
                  value={clipHighlight}
                  onChange={(e) => setClipHighlight(e.target.value)}
                  rows={3}
                  placeholder="Key highlight or quote (auto-wrapped in <untrusted_content> on AI handoff)..."
                  className="w-full rounded-lg px-3 py-2 outline-none resize-none"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                  }}
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleSaveClip(true)}
                  disabled={!clipTitle.trim() || !clipUrl.trim()}
                  className="rounded-lg px-3 py-1.5 text-[11px] font-medium cursor-pointer disabled:opacity-40"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                  }}
                >
                  Save + Propose Sync
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveClip(false)}
                  disabled={!clipTitle.trim() || !clipUrl.trim()}
                  className="rounded-lg px-3 py-1.5 text-[11px] font-medium text-white cursor-pointer disabled:opacity-40"
                  style={{ background: "var(--kore-accent)" }}
                >
                  Save Clip
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </SatelliteWindowShell>
  );
}
