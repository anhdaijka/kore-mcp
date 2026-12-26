import { useEffect, useMemo, useState } from "react";
import {
  Archive,
  ArrowRight,
  ArrowUpRight,
  Brain,
  Check,
  Inbox,
  Link2,
  Plus,
  Search,
  Send,
  Trash2,
} from "lucide-react";
import { MOCK_KNOWLEDGE_NOTES } from "../../lib/connectors/knowledge";
import { MOCK_KARAKEEP_ITEMS } from "../../lib/connectors/karakeep";
import { MOCK_DEVHUB_DATA } from "../../lib/connectors/devhub";
import { MOCK_ACTUAL_DATA } from "../../lib/connectors/actual";
import { useWindowManagerStore } from "../../kernel/useWindowManagerStore";
import { useCaptureInboxStore } from "../../kernel/useCaptureInboxStore";
import { useApprovalsStore } from "../../kernel/useApprovalsStore";
import { useKoreRepository } from "../../lib/repositories/useKoreRepository";
import { formatMoney } from "../../lib/utils/finance";

type FinderTab = "all" | "links" | "facts" | "inbox";

interface UnifiedItem {
  id: string;
  appId: string;
  source: string;
  title: string;
  detail: string;
  timestamp?: string;
}

const SATELLITE_RECENT_ITEMS: UnifiedItem[] = [
  ...MOCK_KNOWLEDGE_NOTES.map((n) => ({
    id: n.id,
    appId: "sat-knowledge-git",
    source: "Knowledge",
    title: n.title,
    detail: n.excerpt,
  })),
  ...MOCK_KARAKEEP_ITEMS.map((k) => ({
    id: k.id,
    appId: "sat-karakeep",
    source: "Karakeep",
    title: k.title,
    detail: k.summary,
  })),
  ...MOCK_DEVHUB_DATA.prs.map((p) => ({
    id: `pr-${p.id}`,
    appId: "sat-dev-hub",
    source: "GitHub",
    title: `${p.repo}#${p.id}: ${p.title}`,
    detail: `Status: ${p.status}`,
  })),
  ...MOCK_ACTUAL_DATA.transactions.map((t) => ({
    id: t.id,
    appId: "sat-actual-budget",
    source: "Actual",
    title: t.payee,
    detail: `${t.date} · ${formatMoney(t.amount, "VND")} · ${t.category}`,
  })),
];

export function FinderApp() {
  const [tab, setTab] = useState<FinderTab>("all");
  const [query, setQuery] = useState("");
  const [captureDraft, setCaptureDraft] = useState("");

  const openApp = useWindowManagerStore((s) => s.openApp);
  const activeWorkspace = useWindowManagerStore((s) => s.activeWorkspace);
  const finderParams = useWindowManagerStore(
    (s) => s.windows.find((w) => w.appId === "system-finder")?.params,
  );

  const items = useCaptureInboxStore((s) => s.items);
  const submitCapture = useCaptureInboxStore((s) => s.submitCapture);
  const setStatus = useCaptureInboxStore((s) => s.setStatus);
  const removeItem = useCaptureInboxStore((s) => s.removeItem);
  const proposeAction = useApprovalsStore((s) => s.proposeAction);

  const entityLinks = useKoreRepository((s) => s.entityLinks);
  const memoryFacts = useKoreRepository((s) => s.memoryFacts);
  const objectives = useKoreRepository((s) => s.objectives);
  const creativeArtifacts = useKoreRepository((s) => s.creativeArtifacts);
  const roadmaps = useKoreRepository((s) => s.roadmaps);

  useEffect(() => {
    if (finderParams?.tab === "inbox") {
      setTab("inbox");
    }
  }, [finderParams?.tab]);

  const workspaceInbox = useMemo(
    () => items.filter((item) => item.workspaceId === activeWorkspace),
    [items, activeWorkspace],
  );

  const workspaceLinks = useMemo(
    () => entityLinks.filter((l) => l.workspaceId === activeWorkspace),
    [entityLinks, activeWorkspace],
  );

  const workspaceFacts = useMemo(
    () => memoryFacts.filter((f) => f.workspaceId === activeWorkspace),
    [memoryFacts, activeWorkspace],
  );

  const openInboxCount = useMemo(
    () => workspaceInbox.filter((item) => item.status === "inbox").length,
    [workspaceInbox],
  );

  const allVaultEntries = useMemo<UnifiedItem[]>(() => {
    const captureEntries: UnifiedItem[] = workspaceInbox
      .filter((item) => item.status !== "archived")
      .map((item) => ({
        id: item.id,
        appId: "system-finder",
        source: "Capture Inbox",
        title: item.text,
        detail: `${item.source.replace("_", " ")} · ${item.status}`,
      }));

    const factEntries: UnifiedItem[] = workspaceFacts.map((f) => ({
      id: f.id,
      appId: "system-settings",
      source: `Memory (${f.category})`,
      title: f.fact,
      detail: `Confidence ${Math.round(f.confidence * 100)}% · Source: ${f.source}`,
    }));

    const linkEntries: UnifiedItem[] = workspaceLinks.map((l) => ({
      id: l.id,
      appId: l.sourceAppId,
      source: "Entity Link",
      title: `${l.sourceTitle} → ${l.targetTitle}`,
      detail: `Relation: ${l.relation.replace("_", " ")}`,
    }));

    const nativeRecent: UnifiedItem[] = [
      ...roadmaps
        .filter((r) => r.workspaceId === activeWorkspace)
        .map((r) => ({
          id: r.id,
          appId: "native-learning-srs",
          source: "Learning",
          title: r.title,
          detail: `Target ${r.examDate} · ${r.progressPct}% complete`,
        })),
      ...objectives
        .filter((o) => o.workspaceId === activeWorkspace && o.horizon === "quarterly")
        .map((o) => ({
          id: o.id,
          appId: "native-career-okr",
          source: "Career OKR",
          title: o.title,
          detail: `${o.periodLabel} · ${o.keyResults.length} key results`,
        })),
      ...creativeArtifacts
        .filter((a) => a.workspaceId === activeWorkspace)
        .map((a) => ({
          id: a.id,
          appId: "native-creative-studio",
          source: "Creative Studio",
          title: a.title,
          detail: `${a.medium} · ${a.versions.length} versions`,
        })),
    ];

    return [
      ...captureEntries,
      ...linkEntries,
      ...factEntries,
      ...nativeRecent,
      ...SATELLITE_RECENT_ITEMS,
    ];
  }, [
    workspaceInbox,
    workspaceFacts,
    workspaceLinks,
    roadmaps,
    objectives,
    creativeArtifacts,
    activeWorkspace,
  ]);

  const q = query.trim().toLowerCase();

  const filteredVault = useMemo(() => {
    if (!q) return allVaultEntries;
    return allVaultEntries.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.detail.toLowerCase().includes(q) ||
        e.source.toLowerCase().includes(q),
    );
  }, [allVaultEntries, q]);

  const filteredLinks = useMemo(() => {
    if (!q) return workspaceLinks;
    return workspaceLinks.filter(
      (l) =>
        l.sourceTitle.toLowerCase().includes(q) ||
        l.targetTitle.toLowerCase().includes(q) ||
        l.relation.toLowerCase().includes(q),
    );
  }, [workspaceLinks, q]);

  const filteredFacts = useMemo(() => {
    if (!q) return workspaceFacts;
    return workspaceFacts.filter(
      (f) =>
        f.fact.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q) ||
        f.source.toLowerCase().includes(q),
    );
  }, [workspaceFacts, q]);

  const filteredInbox = useMemo(() => {
    if (!q) return workspaceInbox;
    return workspaceInbox.filter(
      (item) =>
        item.text.toLowerCase().includes(q) ||
        item.status.toLowerCase().includes(q) ||
        item.source.toLowerCase().includes(q),
    );
  }, [workspaceInbox, q]);

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!captureDraft.trim()) return;
    submitCapture({
      text: captureDraft,
      source: "spotlight",
      workspaceId: activeWorkspace,
    });
    setCaptureDraft("");
  };

  const handlePromoteToApproval = (id: string, text: string) => {
    proposeAction({
      toolName: "core__propose_capture_triage",
      targetAppId: "sat-knowledge-git",
      sourceChannel: "spotlight",
      humanSummary: `File captured note: "${text}"`,
      payload: { captureId: id, text, workspace: activeWorkspace },
      diffPreview: { before: null, after: { captureId: id, text } },
    });
    setStatus(id, "triaged");
  };

  return (
    <div className="p-4 space-y-3.5">
      {/* Top Controls: Segmented Switch + Workspace Indicator */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-lg p-1"
          style={{
            background: "var(--kore-surface-2)",
            border: "1px solid var(--kore-border)",
          }}
        >
          {(
            [
              { id: "all", label: "All Vault", count: allVaultEntries.length },
              { id: "links", label: "Entity Links", count: workspaceLinks.length },
              { id: "facts", label: "Memory Facts", count: workspaceFacts.length },
              { id: "inbox", label: "Capture Inbox", count: openInboxCount },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[12px] font-medium whitespace-nowrap cursor-pointer transition-colors"
                style={{
                  background: active ? "var(--kore-accent)" : "transparent",
                  color: active ? "#FFFFFF" : "var(--kore-text-secondary)",
                }}
              >
                <span>{item.label}</span>
                <span className="kore-tabular text-[11px] opacity-80">
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>

        <span
          className="text-[11px] capitalize"
          style={{ color: "var(--kore-text-muted)" }}
        >
          {activeWorkspace} workspace
        </span>
      </div>

      {/* Unified Search Bar */}
      <div
        className="flex items-center gap-2 rounded-xl px-3 py-2"
        style={{
          background: "var(--kore-surface-2)",
          border: "1px solid var(--kore-border)",
        }}
      >
        <Search size={15} style={{ color: "var(--kore-text-muted)" }} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search entity_links, memory_facts, capture_inbox, and recent OS items..."
          className="w-full bg-transparent text-[13px] outline-none"
        />
      </div>

      {/* TAB: All Vault */}
      {tab === "all" && (
        <div className="space-y-1.5">
          {filteredVault.length === 0 ? (
            <div
              className="rounded-xl px-4 py-8 text-center text-[12px]"
              style={{
                background: "var(--kore-surface-1)",
                border: "1px solid var(--kore-border)",
                color: "var(--kore-text-secondary)",
              }}
            >
              No matching records found for “{query}”.
            </div>
          ) : (
            filteredVault.map((item) => (
              <button
                key={`${item.source}-${item.id}`}
                type="button"
                onClick={() => {
                  if (item.source === "Capture Inbox") {
                    setTab("inbox");
                  } else {
                    openApp(item.appId);
                  }
                }}
                className="kore-hover-surface flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left cursor-pointer"
                style={{
                  background: "var(--kore-surface-1)",
                  border: "1px solid var(--kore-border)",
                }}
              >
                <div className="min-w-0 pr-3">
                  <div className="flex items-center gap-2">
                    <span
                      className="text-[11px] font-semibold shrink-0"
                      style={{ color: "var(--kore-accent)" }}
                    >
                      {item.source}
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-[11px]"
                      style={{ color: "var(--kore-text-muted)" }}
                    >
                      ·
                    </span>
                    <span className="truncate text-[13px] font-medium">
                      {item.title}
                    </span>
                  </div>
                  <p
                    className="mt-0.5 truncate text-[11px]"
                    style={{ color: "var(--kore-text-muted)" }}
                  >
                    {item.detail}
                  </p>
                </div>
                <ArrowUpRight
                  size={14}
                  style={{ color: "var(--kore-text-muted)" }}
                  className="shrink-0"
                />
              </button>
            ))
          )}
        </div>
      )}

      {/* TAB: Entity Links */}
      {tab === "links" && (
        <div className="space-y-2">
          {filteredLinks.length === 0 ? (
            <div
              className="rounded-xl px-4 py-8 text-center text-[12px]"
              style={{
                background: "var(--kore-surface-1)",
                border: "1px solid var(--kore-border)",
                color: "var(--kore-text-secondary)",
              }}
            >
              No cross-app entity links in {activeWorkspace} workspace.
            </div>
          ) : (
            filteredLinks.map((link) => (
              <div
                key={link.id}
                className="rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                style={{
                  background: "var(--kore-surface-1)",
                  border: "1px solid var(--kore-border)",
                }}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
                    <Link2 size={13} style={{ color: "var(--kore-accent)" }} />
                    <button
                      type="button"
                      onClick={() => openApp(link.sourceAppId)}
                      className="font-medium hover:underline cursor-pointer text-left"
                    >
                      {link.sourceTitle}
                    </button>
                    <ArrowRight size={12} style={{ color: "var(--kore-text-muted)" }} />
                    <button
                      type="button"
                      onClick={() => openApp(link.targetAppId)}
                      className="font-medium hover:underline cursor-pointer text-left"
                      style={{ color: "var(--kore-accent)" }}
                    >
                      {link.targetTitle}
                    </button>
                  </div>
                  <div
                    className="kore-tabular text-[11px]"
                    style={{ color: "var(--kore-text-muted)" }}
                  >
                    {link.sourceType} · {link.relation.replace("_", " ")} · {link.targetType} ·{" "}
                    {link.createdAt.slice(0, 10)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openApp(link.targetAppId)}
                  className="rounded-lg px-2.5 py-1 text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
                  style={{
                    background: "var(--kore-surface-2)",
                    color: "var(--kore-text-primary)",
                  }}
                >
                  Open Target
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: Memory Facts */}
      {tab === "facts" && (
        <div className="space-y-2">
          {filteredFacts.length === 0 ? (
            <div
              className="rounded-xl px-4 py-8 text-center text-[12px]"
              style={{
                background: "var(--kore-surface-1)",
                border: "1px solid var(--kore-border)",
                color: "var(--kore-text-secondary)",
              }}
            >
              No durable memory facts in {activeWorkspace} workspace.
            </div>
          ) : (
            filteredFacts.map((fact) => (
              <div
                key={fact.id}
                className="rounded-xl p-3 flex items-start justify-between gap-3"
                style={{
                  background: "var(--kore-surface-1)",
                  border: "1px solid var(--kore-border)",
                }}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-start gap-2">
                    <Brain
                      size={14}
                      className="shrink-0 mt-0.5"
                      style={{ color: "var(--kore-accent)" }}
                    />
                    <span className="text-[13px] font-medium leading-snug">
                      {fact.fact}
                    </span>
                  </div>
                  <div
                    className="kore-tabular pl-5 text-[11px]"
                    style={{ color: "var(--kore-text-muted)" }}
                  >
                    <span className="capitalize">{fact.category}</span> · Confidence{" "}
                    {Math.round(fact.confidence * 100)}% · Source: {fact.source} · Updated{" "}
                    {fact.updatedAt.slice(0, 10)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openApp("system-settings")}
                  className="text-[11px] whitespace-nowrap shrink-0 cursor-pointer hover:underline"
                  style={{ color: "var(--kore-accent)" }}
                >
                  Manage
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: Capture Inbox */}
      {tab === "inbox" && (
        <div className="space-y-3">
          <form onSubmit={handleQuickAdd} className="flex items-center gap-2">
            <input
              value={captureDraft}
              onChange={(e) => setCaptureDraft(e.target.value)}
              placeholder="Capture a quick note, task, or bookmark idea..."
              className="flex-1 rounded-xl px-3 py-2 text-[13px] outline-none"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
              }}
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12px] font-medium text-white whitespace-nowrap cursor-pointer"
              style={{ background: "var(--kore-accent)" }}
            >
              <Plus size={14} />
              <span>Capture</span>
            </button>
          </form>

          {filteredInbox.length === 0 ? (
            <div
              className="rounded-xl px-4 py-8 text-center text-[12px]"
              style={{
                background: "var(--kore-surface-1)",
                border: "1px solid var(--kore-border)",
                color: "var(--kore-text-secondary)",
              }}
            >
              <Inbox size={18} className="mx-auto mb-1.5 opacity-60" />
              No captured items in the {activeWorkspace} workspace yet. Press{" "}
              <strong style={{ color: "var(--kore-text-primary)" }}>⌘K</strong> to capture
              from anywhere.
            </div>
          ) : (
            <div className="space-y-2">
              {filteredInbox.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl px-3.5 py-3"
                  style={{
                    background: "var(--kore-surface-1)",
                    border: "1px solid var(--kore-border)",
                    opacity: item.status === "archived" ? 0.65 : 1,
                  }}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="text-[13px] font-medium leading-snug">
                      {item.text}
                    </div>
                    <div
                      className="kore-tabular flex items-center gap-1.5 text-[11px]"
                      style={{ color: "var(--kore-text-muted)" }}
                    >
                      <span className="capitalize">{item.source.replace("_", " ")}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className="capitalize font-medium"
                        style={{
                          color:
                            item.status === "triaged"
                              ? "var(--kore-success)"
                              : item.status === "inbox"
                                ? "var(--kore-warning)"
                                : "var(--kore-text-muted)",
                        }}
                      >
                        {item.status}
                      </span>
                      <span aria-hidden="true">·</span>
                      <time>
                        {new Date(item.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </time>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {item.status === "inbox" && (
                      <button
                        type="button"
                        onClick={() => handlePromoteToApproval(item.id, item.text)}
                        className="kore-hover-surface inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer"
                        style={{
                          background: "var(--kore-accent-soft)",
                          color: "var(--kore-accent)",
                        }}
                      >
                        <Send size={11} />
                        <span>Propose</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setStatus(
                          item.id,
                          item.status === "triaged" ? "inbox" : "triaged",
                        )
                      }
                      className="kore-hover-surface rounded-lg p-1.5 cursor-pointer"
                      style={{ color: "var(--kore-success)" }}
                      title={
                        item.status === "triaged"
                          ? "Move back to Inbox"
                          : "Mark Triaged"
                      }
                      aria-label="Toggle triaged status"
                    >
                      <Check size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setStatus(
                          item.id,
                          item.status === "archived" ? "inbox" : "archived",
                        )
                      }
                      className="kore-hover-surface rounded-lg p-1.5 cursor-pointer"
                      style={{ color: "var(--kore-text-secondary)" }}
                      title={item.status === "archived" ? "Restore" : "Archive"}
                      aria-label="Archive capture item"
                    >
                      <Archive size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="kore-hover-surface rounded-lg p-1.5 cursor-pointer"
                      style={{ color: "var(--kore-danger)" }}
                      title="Delete permanently"
                      aria-label="Delete capture item"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
