import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  BookText,
  Calendar,
  Edit3,
  Eye,
  FileText,
  History,
  Lightbulb,
  Music,
  Plus,
  RotateCcw,
  Save,
} from "lucide-react";
import { toast } from "sonner";
import { useKoreRepository } from "../../lib/repositories/useKoreRepository";
import { useWindowManagerStore } from "../../kernel/useWindowManagerStore";
import { MarkdownView } from "../../components/MarkdownView";
import type {
  CreativeArtifact,
  CreativeIdea,
  CreativeMedium,
} from "../../lib/repositories/types";

type StudioTab = "ideas" | "writing" | "music" | "content";

export function CreativeStudioApp() {
  const activeWorkspace = useWindowManagerStore((s) => s.activeWorkspace);
  const ideas = useKoreRepository((s) => s.creativeIdeas);
  const artifacts = useKoreRepository((s) => s.creativeArtifacts);
  const setDomain = useKoreRepository((s) => s.setDomain);

  const [tab, setTab] = useState<StudioTab>("ideas");
  const [selectedArtifactId, setSelectedArtifactId] = useState<string>("art-write-1");
  const [draftContent, setDraftContent] = useState<string | null>(null);
  const [snapshotNote, setSnapshotNote] = useState("");
  const [previewMode, setPreviewMode] = useState(false);

  // Idea Vault form
  const [ideaTitle, setIdeaTitle] = useState("");
  const [ideaMedium, setIdeaMedium] = useState<CreativeMedium>("writing");
  const [ideaNotes, setIdeaNotes] = useState("");

  const wsIdeas = useMemo(
    () => ideas.filter((i) => i.workspaceId === activeWorkspace),
    [ideas, activeWorkspace],
  );
  const wsArtifacts = useMemo(
    () => artifacts.filter((a) => a.workspaceId === activeWorkspace),
    [artifacts, activeWorkspace],
  );

  const mediumArtifacts = useMemo(() => {
    if (tab === "ideas") return [];
    return wsArtifacts.filter((a) => a.medium === tab);
  }, [wsArtifacts, tab]);

  const activeArtifact =
    mediumArtifacts.find((a) => a.id === selectedArtifactId) ??
    mediumArtifacts[0] ??
    null;

  const activeVersion = activeArtifact
    ? activeArtifact.versions.find((v) => v.id === activeArtifact.activeVersionId) ??
      activeArtifact.versions[activeArtifact.versions.length - 1]
    : null;

  const latestVersion = activeArtifact
    ? activeArtifact.versions[activeArtifact.versions.length - 1]
    : null;

  const displayedText =
    draftContent !== null ? draftContent : (activeVersion?.content ?? "");

  const switchTab = (nextTab: StudioTab) => {
    setTab(nextTab);
    setDraftContent(null);
    if (nextTab !== "ideas") {
      const first = wsArtifacts.find((a) => a.medium === nextTab);
      if (first) setSelectedArtifactId(first.id);
    }
  };

  const selectArtifact = (id: string) => {
    setSelectedArtifactId(id);
    setDraftContent(null);
  };

  const handleAddIdea = () => {
    if (!ideaTitle.trim()) return;
    const created: CreativeIdea = {
      id: `idea-${Date.now()}`,
      workspaceId: activeWorkspace,
      title: ideaTitle.trim(),
      medium: ideaMedium,
      notes: ideaNotes.trim() || "Raw spark captured in Idea Vault.",
      tags: [ideaMedium],
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setDomain("creativeIdeas", (prev) => [created, ...prev]);
    setIdeaTitle("");
    setIdeaNotes("");
    toast.success("Captured spark to Idea Vault.");
  };

  const promoteIdeaToPipeline = (idea: CreativeIdea) => {
    const versionId = `v-${Date.now()}`;
    const created: CreativeArtifact = {
      id: `art-${Date.now()}`,
      workspaceId: activeWorkspace,
      medium: idea.medium,
      subtype:
        idea.medium === "writing"
          ? "chapter"
          : idea.medium === "music"
            ? "song"
            : "blog_post",
      title: idea.title,
      status: "Draft v1",
      musicMeta:
        idea.medium === "music"
          ? { key: "G Major", bpm: 92, chords: "G — Em7 — Cadd9 — D", stage: "idea" }
          : undefined,
      contentMeta:
        idea.medium === "content"
          ? { channel: "Personal Blog", publishDate: "2027-01-20", stage: "outline" }
          : undefined,
      activeVersionId: versionId,
      versions: [
        {
          id: versionId,
          label: "v1 · Promoted from Idea Vault",
          savedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
          note: "Initial promotion",
          content: `# ${idea.title}\n\n${idea.notes}`,
        },
      ],
    };
    setDomain("creativeArtifacts", (prev) => [created, ...prev]);
    setTab(idea.medium);
    setSelectedArtifactId(created.id);
    setDraftContent(null);
    toast.success(`Promoted "${idea.title}" to ${idea.medium} pipeline.`);
  };

  const handleCreateArtifact = (medium: CreativeMedium) => {
    const versionId = `v-${Date.now()}`;
    const created: CreativeArtifact = {
      id: `art-${Date.now()}`,
      workspaceId: activeWorkspace,
      medium,
      subtype:
        medium === "writing"
          ? "lore_bible"
          : medium === "music"
            ? "song"
            : "blog_post",
      title:
        medium === "writing"
          ? "New Chapter / Character Sheet"
          : medium === "music"
            ? "Untitled Song Demo"
            : "Untitled Editorial Draft",
      status: "Active",
      musicMeta:
        medium === "music"
          ? { key: "C Major", bpm: 90, chords: "Cmaj7 — Am7 — Fmaj7 — G6", stage: "idea" }
          : undefined,
      contentMeta:
        medium === "content"
          ? { channel: "Blog", publishDate: "2027-01-15", stage: "outline" }
          : undefined,
      activeVersionId: versionId,
      versions: [
        {
          id: versionId,
          label: "v1 · Initial Draft",
          savedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
          note: "Created in Creative Studio",
          content: "",
        },
      ],
    };
    setDomain("creativeArtifacts", (prev) => [created, ...prev]);
    setSelectedArtifactId(created.id);
    setDraftContent(null);
  };

  const handleSaveSnapshot = () => {
    if (!activeArtifact) return;
    const nextNum = activeArtifact.versions.length + 1;
    const newVersionId = `v-${Date.now()}`;
    const labelSuffix = snapshotNote.trim() || "Revision";
    const newVer = {
      id: newVersionId,
      label: `v${nextNum} · ${labelSuffix}`,
      savedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
      note: snapshotNote.trim() || undefined,
      content: displayedText,
    };

    setDomain("creativeArtifacts", (prev) =>
      prev.map((a) =>
        a.id === activeArtifact.id
          ? {
              ...a,
              activeVersionId: newVersionId,
              versions: [...a.versions, newVer],
            }
          : a,
      ),
    );
    setDraftContent(null);
    setSnapshotNote("");
    toast.success(`Saved non-destructive snapshot ${newVer.label}.`);
  };

  const handleSelectVersion = (versionId: string) => {
    if (!activeArtifact) return;
    setDomain("creativeArtifacts", (prev) =>
      prev.map((a) =>
        a.id === activeArtifact.id ? { ...a, activeVersionId: versionId } : a,
      ),
    );
    setDraftContent(null);
  };

  const handleRestoreSelectedAsNew = () => {
    if (!activeArtifact || !activeVersion) return;
    const nextNum = activeArtifact.versions.length + 1;
    const newVersionId = `v-${Date.now()}`;
    const restored = {
      id: newVersionId,
      label: `v${nextNum} · Restored from ${activeVersion.label.split("·")[0]?.trim() ?? "prior"}`,
      savedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
      note: `Non-destructive restore of ${activeVersion.label}`,
      content: activeVersion.content,
    };
    setDomain("creativeArtifacts", (prev) =>
      prev.map((a) =>
        a.id === activeArtifact.id
          ? { ...a, activeVersionId: newVersionId, versions: [...a.versions, restored] }
          : a,
      ),
    );
    setDraftContent(null);
    toast.success("Restored version as a new non-destructive snapshot.");
  };

  const updateArtifactMeta = (patch: Partial<CreativeArtifact>) => {
    if (!activeArtifact) return;
    setDomain("creativeArtifacts", (prev) =>
      prev.map((a) => (a.id === activeArtifact.id ? { ...a, ...patch } : a)),
    );
  };

  return (
    <div className="p-4 space-y-4">
      {/* Header + Segmented Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-semibold">Creative Studio</h2>
          <p className="kore-tabular text-[11px]" style={{ color: "var(--kore-text-secondary)" }}>
            {wsIdeas.length} ideas · {wsArtifacts.length} versioned artifacts across Writing, Music & Content
          </p>
        </div>

        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-lg p-1"
          style={{
            background: "var(--kore-surface-2)",
            border: "1px solid var(--kore-border)",
          }}
        >
          {(
            [
              { id: "ideas", label: "Idea Vault", icon: Lightbulb },
              { id: "writing", label: "Writing", icon: BookText },
              { id: "music", label: "Music", icon: Music },
              { id: "content", label: "Content / Blog", icon: FileText },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchTab(item.id)}
                className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap cursor-pointer"
                style={{
                  background: tab === item.id ? "var(--kore-accent)" : "transparent",
                  color: tab === item.id ? "#FFFFFF" : "var(--kore-text-secondary)",
                }}
              >
                <Icon size={12} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: UNIVERSAL IDEA VAULT */}
      {tab === "ideas" && (
        <div className="space-y-3.5">
          <div
            className="rounded-xl p-3.5 space-y-2"
            style={{
              background: "var(--kore-surface-1)",
              border: "1px solid var(--kore-border)",
            }}
          >
            <div className="flex flex-wrap items-center gap-2">
              <input
                value={ideaTitle}
                onChange={(e) => setIdeaTitle(e.target.value)}
                placeholder="Capture a story premise, melody hook, or essay thesis..."
                className="flex-1 min-w-[200px] rounded-lg px-2.5 py-1.5 text-[12px] outline-none"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                }}
              />
              <select
                value={ideaMedium}
                onChange={(e) => setIdeaMedium(e.target.value as CreativeMedium)}
                className="rounded-lg px-2.5 py-1.5 text-[11px] outline-none"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                  color: "var(--kore-text-primary)",
                }}
              >
                <option value="writing">Writing</option>
                <option value="music">Music</option>
                <option value="content">Content / Blog</option>
              </select>
              <button
                type="button"
                onClick={handleAddIdea}
                className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-medium text-white whitespace-nowrap cursor-pointer"
                style={{ background: "var(--kore-accent)" }}
              >
                <Plus size={12} /> Capture Spark
              </button>
            </div>
            <input
              value={ideaNotes}
              onChange={(e) => setIdeaNotes(e.target.value)}
              placeholder="Optional notes, chord progression, or sensory details..."
              className="w-full rounded-lg px-2.5 py-1.5 text-[11px] outline-none"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
              }}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {wsIdeas.map((idea) => (
              <div
                key={idea.id}
                className="rounded-xl p-3.5 flex flex-col justify-between gap-2.5"
                style={{
                  background: "var(--kore-surface-1)",
                  border: "1px solid var(--kore-border)",
                }}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold">{idea.title}</span>
                    <span
                      className="text-[10px] capitalize shrink-0"
                      style={{ color: "var(--kore-accent)" }}
                    >
                      {idea.medium}
                    </span>
                  </div>
                  <p
                    className="text-[11px] leading-relaxed"
                    style={{ color: "var(--kore-text-secondary)" }}
                  >
                    {idea.notes}
                  </p>
                </div>
                <div className="flex items-center justify-between text-[10px]">
                  <span className="kore-tabular" style={{ color: "var(--kore-text-muted)" }}>
                    {idea.createdAt}
                  </span>
                  <button
                    type="button"
                    onClick={() => promoteIdeaToPipeline(idea)}
                    className="inline-flex items-center gap-1 font-medium cursor-pointer hover:underline"
                    style={{ color: "var(--kore-accent)" }}
                  >
                    <span>Promote to {idea.medium}</span>
                    <ArrowUpRight size={11} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TABS 2–4: WRITING / MUSIC / CONTENT MASTER-DETAIL + VERSIONING */}
      {tab !== "ideas" && (
        <div className="grid grid-cols-1 md:grid-cols-[225px_1fr] gap-3.5">
          {/* Master Rail */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => handleCreateArtifact(tab)}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-[12px] font-medium text-white cursor-pointer"
              style={{ background: "var(--kore-accent)" }}
            >
              <Plus size={13} /> New {tab === "writing" ? "Lore / Chapter" : tab === "music" ? "Song" : "Draft"}
            </button>
            <div className="space-y-1.5">
              {mediumArtifacts.map((art) => {
                const selected = activeArtifact?.id === art.id;
                return (
                  <button
                    key={art.id}
                    type="button"
                    onClick={() => selectArtifact(art.id)}
                    className="w-full rounded-xl p-3 text-left cursor-pointer"
                    style={{
                      background: "var(--kore-surface-1)",
                      border: selected
                        ? "1px solid var(--kore-accent)"
                        : "1px solid var(--kore-border)",
                    }}
                  >
                    <div className="text-[12px] font-semibold truncate">
                      {art.title}
                    </div>
                    <div
                      className="kore-tabular mt-0.5 text-[10px] capitalize"
                      style={{ color: "var(--kore-text-muted)" }}
                    >
                      {art.subtype.replace("_", " ")} · {art.versions.length} versions
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Detail Workspace */}
          {activeArtifact && activeVersion ? (
            <div
              className="rounded-xl p-4 space-y-3"
              style={{
                background: "var(--kore-surface-1)",
                border: "1px solid var(--kore-border)",
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  value={activeArtifact.title}
                  onChange={(e) => updateArtifactMeta({ title: e.target.value })}
                  className="flex-1 min-w-[180px] bg-transparent text-[14px] font-semibold outline-none"
                />
                {activeArtifact.medium === "writing" && (
                  <select
                    value={activeArtifact.subtype}
                    onChange={(e) =>
                      updateArtifactMeta({
                        subtype: e.target.value as CreativeArtifact["subtype"],
                      })
                    }
                    className="rounded-lg px-2 py-1 text-[11px] outline-none"
                    style={{
                      background: "var(--kore-surface-2)",
                      border: "1px solid var(--kore-border)",
                      color: "var(--kore-text-primary)",
                    }}
                  >
                    <option value="lore_bible">Lore Bible</option>
                    <option value="character">Character Sheet</option>
                    <option value="chapter">Chapter Draft</option>
                  </select>
                )}
              </div>

              {/* Medium-specific Spec Bar: MUSIC */}
              {activeArtifact.medium === "music" && activeArtifact.musicMeta && (
                <div
                  className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-xl p-2.5"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                  }}
                >
                  <label className="space-y-0.5 text-[10px]">
                    <span style={{ color: "var(--kore-text-muted)" }}>Key</span>
                    <input
                      value={activeArtifact.musicMeta.key}
                      onChange={(e) =>
                        updateArtifactMeta({
                          musicMeta: {
                            ...activeArtifact.musicMeta!,
                            key: e.target.value,
                          },
                        })
                      }
                      className="w-full rounded px-1.5 py-1 text-[11px] outline-none"
                      style={{ background: "var(--kore-surface-1)" }}
                    />
                  </label>
                  <label className="space-y-0.5 text-[10px]">
                    <span style={{ color: "var(--kore-text-muted)" }}>BPM</span>
                    <input
                      type="number"
                      value={activeArtifact.musicMeta.bpm}
                      onChange={(e) =>
                        updateArtifactMeta({
                          musicMeta: {
                            ...activeArtifact.musicMeta!,
                            bpm: Math.max(40, Number(e.target.value) || 80),
                          },
                        })
                      }
                      className="kore-tabular w-full rounded px-1.5 py-1 text-[11px] outline-none"
                      style={{ background: "var(--kore-surface-1)" }}
                    />
                  </label>
                  <label className="space-y-0.5 text-[10px]">
                    <span style={{ color: "var(--kore-text-muted)" }}>Demo Stage</span>
                    <select
                      value={activeArtifact.musicMeta.stage}
                      onChange={(e) =>
                        updateArtifactMeta({
                          musicMeta: {
                            ...activeArtifact.musicMeta!,
                            stage: e.target.value as NonNullable<
                              CreativeArtifact["musicMeta"]
                            >["stage"],
                          },
                        })
                      }
                      className="w-full rounded px-1.5 py-1 text-[11px] outline-none"
                      style={{
                        background: "var(--kore-surface-1)",
                        color: "var(--kore-text-primary)",
                      }}
                    >
                      <option value="idea">Idea</option>
                      <option value="acoustic_demo">Acoustic Demo</option>
                      <option value="arrangement">Arrangement</option>
                      <option value="mix_master">Mix / Master</option>
                    </select>
                  </label>
                  <label className="space-y-0.5 text-[10px] col-span-2 sm:col-span-4">
                    <span style={{ color: "var(--kore-text-muted)" }}>
                      Chord Progression
                    </span>
                    <input
                      value={activeArtifact.musicMeta.chords}
                      onChange={(e) =>
                        updateArtifactMeta({
                          musicMeta: {
                            ...activeArtifact.musicMeta!,
                            chords: e.target.value,
                          },
                        })
                      }
                      className="kore-mono w-full rounded px-2 py-1 text-[11px] outline-none"
                      style={{ background: "var(--kore-surface-1)" }}
                    />
                  </label>
                </div>
              )}

              {/* Medium-specific Spec Bar: CONTENT / EDITORIAL CALENDAR */}
              {activeArtifact.medium === "content" && activeArtifact.contentMeta && (
                <div
                  className="grid grid-cols-1 sm:grid-cols-3 gap-2 rounded-xl p-2.5"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                  }}
                >
                  <label className="space-y-0.5 text-[10px]">
                    <span style={{ color: "var(--kore-text-muted)" }}>Channel</span>
                    <input
                      value={activeArtifact.contentMeta.channel}
                      onChange={(e) =>
                        updateArtifactMeta({
                          contentMeta: {
                            ...activeArtifact.contentMeta!,
                            channel: e.target.value,
                          },
                        })
                      }
                      className="w-full rounded px-2 py-1 text-[11px] outline-none"
                      style={{ background: "var(--kore-surface-1)" }}
                    />
                  </label>
                  <label className="space-y-0.5 text-[10px]">
                    <span className="inline-flex items-center gap-1" style={{ color: "var(--kore-text-muted)" }}>
                      <Calendar size={10} /> Target Publish Date
                    </span>
                    <input
                      type="date"
                      value={activeArtifact.contentMeta.publishDate}
                      onChange={(e) =>
                        updateArtifactMeta({
                          contentMeta: {
                            ...activeArtifact.contentMeta!,
                            publishDate: e.target.value,
                          },
                        })
                      }
                      className="kore-tabular w-full rounded px-2 py-1 text-[11px] outline-none"
                      style={{ background: "var(--kore-surface-1)" }}
                    />
                  </label>
                  <label className="space-y-0.5 text-[10px]">
                    <span style={{ color: "var(--kore-text-muted)" }}>Editorial Stage</span>
                    <select
                      value={activeArtifact.contentMeta.stage}
                      onChange={(e) =>
                        updateArtifactMeta({
                          contentMeta: {
                            ...activeArtifact.contentMeta!,
                            stage: e.target.value as NonNullable<
                              CreativeArtifact["contentMeta"]
                            >["stage"],
                          },
                        })
                      }
                      className="w-full rounded px-2 py-1 text-[11px] outline-none"
                      style={{
                        background: "var(--kore-surface-1)",
                        color: "var(--kore-text-primary)",
                      }}
                    >
                      <option value="outline">Outline</option>
                      <option value="drafting">Drafting</option>
                      <option value="editing">Editing</option>
                      <option value="scheduled">Scheduled</option>
                      <option value="published">Published</option>
                    </select>
                  </label>
                </div>
              )}

              {/* Non-Destructive Version Selector Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="flex items-center gap-1.5">
                  <History size={13} style={{ color: "var(--kore-accent)" }} />
                  <select
                    value={activeVersion.id}
                    onChange={(e) => handleSelectVersion(e.target.value)}
                    className="rounded-lg px-2 py-1 text-[11px] font-medium outline-none"
                    style={{
                      background: "var(--kore-surface-2)",
                      border: "1px solid var(--kore-border)",
                      color: "var(--kore-text-primary)",
                    }}
                  >
                    {activeArtifact.versions.map((ver) => (
                      <option key={ver.id} value={ver.id}>
                        {ver.label} ({ver.savedAt})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <div
                    className="inline-flex rounded-lg p-0.5"
                    style={{
                      background: "var(--kore-surface-2)",
                      border: "1px solid var(--kore-border)",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setPreviewMode(false)}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-medium cursor-pointer"
                      style={{
                        background: !previewMode ? "var(--kore-accent)" : "transparent",
                        color: !previewMode ? "#fff" : "var(--kore-text-secondary)",
                      }}
                    >
                      <Edit3 size={10} /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode(true)}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-medium cursor-pointer"
                      style={{
                        background: previewMode ? "var(--kore-accent)" : "transparent",
                        color: previewMode ? "#fff" : "var(--kore-text-secondary)",
                      }}
                    >
                      <Eye size={10} /> Preview
                    </button>
                  </div>

                  {latestVersion && activeVersion.id !== latestVersion.id && (
                    <button
                      type="button"
                      onClick={handleRestoreSelectedAsNew}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer"
                      style={{
                        background: "rgba(255,159,10,0.16)",
                        color: "var(--kore-warning)",
                      }}
                    >
                      <RotateCcw size={11} /> Restore as New Snapshot
                    </button>
                  )}
                </div>
              </div>

              {/* Editor or GFM Markdown Preview */}
              {previewMode ? (
                <div
                  className="min-h-[210px] rounded-xl p-4"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                  }}
                >
                  <MarkdownView content={displayedText || "*Empty draft — switch to Edit to start writing.*"} />
                </div>
              ) : (
                <textarea
                  value={displayedText}
                  onChange={(e) => setDraftContent(e.target.value)}
                  rows={10}
                  placeholder="Write lore, lyrics, chords, or article copy here..."
                  className="kore-mono w-full rounded-xl p-3 text-[12px] leading-relaxed outline-none resize-y"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                    color: "var(--kore-text-primary)",
                  }}
                />
              )}

              {/* Non-Destructive Snapshot Footer */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  value={snapshotNote}
                  onChange={(e) => setSnapshotNote(e.target.value)}
                  placeholder="Snapshot label (e.g. Bridge rewrite, Final edit)..."
                  className="flex-1 min-w-[180px] rounded-lg px-2.5 py-1.5 text-[11px] outline-none"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                  }}
                />
                <button
                  type="button"
                  onClick={handleSaveSnapshot}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-[12px] font-medium text-white whitespace-nowrap cursor-pointer"
                  style={{ background: "var(--kore-accent)" }}
                >
                  <Save size={12} /> Save Snapshot (v{activeArtifact.versions.length + 1})
                </button>
              </div>
            </div>
          ) : (
            <div
              className="rounded-xl p-8 text-center text-[12px]"
              style={{
                background: "var(--kore-surface-1)",
                border: "1px solid var(--kore-border)",
                color: "var(--kore-text-secondary)",
              }}
            >
              No artifacts in this pipeline yet. Create one or promote a spark from the Idea Vault.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
