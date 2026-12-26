import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ChevronDown,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Layers,
  Paperclip,
  Plus,
  Send,
  X,
} from "lucide-react";
import { usePetStore } from "../pet/usePetStore";
import {
  makeModelKey,
  mapReasoningEffortToProviderParams,
  useModelHubStore,
} from "../../lib/ai/discovery";
import {
  canRunLiveByok,
  invokeLiveByokChat,
  wrapUntrustedContent,
} from "../../lib/ai/chatClient";
import { useWindowManagerStore } from "../../kernel/useWindowManagerStore";
import { useApprovalsStore } from "../../kernel/useApprovalsStore";
import { getAppManifest } from "../../kernel/AppRegistry";
import { MOCK_KNOWLEDGE_NOTES } from "../../lib/connectors/knowledge";
import { MOCK_DEVHUB_DATA } from "../../lib/connectors/devhub";
import { MOCK_ACTUAL_DATA } from "../../lib/connectors/actual";
import { MOCK_GHOSTFOLIO_DATA } from "../../lib/connectors/ghostfolio";
import { ModelPickerPopover } from "./ModelPickerPopover";
import {
  TOOL_PROFILES,
  useCompanionChatStore,
  type ComposerAttachment,
  type ComposerMention,
  type ToolProfileId,
} from "./useCompanionChatStore";
import { ApprovalCard } from "../genui/ApprovalCard";
import { MetricCard } from "../genui/MetricCard";
import { DataTable } from "../genui/DataTable";
import { InteractiveChart } from "../genui/InteractiveChart";
import { CitationBadge } from "../genui/CitationBadge";
import type { GenUiBlock } from "../genui/types";
import { MarkdownView } from "../../components/MarkdownView";

interface SlashSkillItem {
  slug: string;
  desc: string;
}

const SLASH_COMMANDS: readonly SlashSkillItem[] = [
  { slug: "/weekly-review", desc: "Cross-app KPIs, spending chart & citations" },
  { slug: "/monthly-close", desc: "Envelope reconciliation & net worth snapshot" },
  { slug: "/pr-audit", desc: "Audit open GitHub pull requests table" },
  { slug: "/capture", desc: "Propose saving a durable memory fact" },
  { slug: "/briefing", desc: "Morning digest with FSRS & pending approvals" },
] as const;

const ATTACHMENT_PRESETS: readonly Omit<ComposerAttachment, "id">[] = [
  { name: "coffee-receipt-ocr.jpg", kind: "receipt_ocr", sizeLabel: "312 KB" },
  { name: "q4-portfolio-statement.pdf", kind: "pdf", sizeLabel: "1.4 MB" },
  { name: "vcb-transactions-dec.csv", kind: "csv", sizeLabel: "84 KB" },
] as const;

interface CompanionChatPanelProps {
  initialPrompt?: string;
  onConsumeInitialPrompt?: () => void;
  compact?: boolean;
}

function parseExpenseDetails(text: string): {
  amount: string;
  payee: string;
  category: string;
} {
  const numMatch = text.match(/(\d[\d,.]*)\s*(k|m|vnd|usd)?/i);
  let amount = "-145000";
  if (numMatch) {
    const raw = numMatch[1].replace(/,/g, "");
    const parsed = Number(raw);
    if (!Number.isNaN(parsed) && parsed > 0) {
      const suffix = (numMatch[2] ?? "").toLowerCase();
      const scaled =
        suffix === "k"
          ? Math.round(parsed * 1000)
          : suffix === "m"
            ? Math.round(parsed * 1_000_000)
            : Math.round(parsed);
      amount = `-${scaled}`;
    }
  }
  const lower = text.toLowerCase();
  const category = lower.includes("coffee")
    ? "Coffee & Cafes"
    : lower.includes("grab") || lower.includes("taxi")
      ? "Transport"
      : lower.includes("grocer")
        ? "Groceries"
        : "Dining Out";
  const payee = lower.includes("coffee")
    ? "The Workshop Coffee"
    : lower.includes("pho")
      ? "Pho 24"
      : "Quick Expense Entry";
  return { amount, payee, category };
}

export function CompanionChatPanel({
  initialPrompt,
  onConsumeInitialPrompt,
  compact = false,
}: CompanionChatPanelProps) {
  const setFsmState = usePetStore((s) => s.setFsmState);
  const alertTemporarily = usePetStore((s) => s.alertTemporarily);
  const touchActivity = usePetStore((s) => s.touchActivity);

  const {
    providers,
    models,
    selectedModelKey,
    reasoningEffort,
    refreshAllModels,
    lastRefreshedAt,
    isRefreshing,
  } = useModelHubStore();

  const windows = useWindowManagerStore((s) => s.windows);
  const activeWorkspace = useWindowManagerStore((s) => s.activeWorkspace);
  const { actions, proposeAction } = useApprovalsStore();

  const {
    messages,
    mode,
    toolProfile,
    manualProfileOverride,
    isBusy,
    lastModelUsed,
    mentions,
    attachments,
    setMode,
    setToolProfile,
    setIsBusy,
    setLastModelUsed,
    addMessage,
    addMention,
    removeMention,
    addAttachment,
    removeAttachment,
    clearComposerContext,
  } = useCompanionChatStore();

  const [input, setInput] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [slashIndex, setSlashIndex] = useState(0);
  const [mentionIndex, setMentionIndex] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Trigger initial live /models discovery once in background if never fetched
  useEffect(() => {
    if (models.length === 0 && !isRefreshing && lastRefreshedAt === null) {
      void refreshAllModels(false);
    }
  }, [models.length, isRefreshing, lastRefreshedAt, refreshAllModels]);

  // Auto-sync active Tool Profile with focused OS Window unless user manually overrode
  const focusedAppId = windows.find((w) => w.isFocused && w.state !== "minimized")?.appId;
  useEffect(() => {
    if (manualProfileOverride || !focusedAppId) return;
    const manifest = getAppManifest(focusedAppId);
    const suggested = manifest?.toolProfile as ToolProfileId | undefined;
    if (suggested && TOOL_PROFILES.some((p) => p.id === suggested)) {
      setToolProfile(suggested, false);
    }
  }, [focusedAppId, manualProfileOverride, setToolProfile]);

  useEffect(() => {
    if (initialPrompt) {
      setInput(initialPrompt);
      onConsumeInitialPrompt?.();
      window.setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [initialPrompt, onConsumeInitialPrompt]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages.length]);

  const activeModel =
    models.find((m) => makeModelKey(m.providerId, m.id) === selectedModelKey) ??
    models[0];
  const activeProvider = activeModel
    ? providers.find((p) => p.id === activeModel.providerId)
    : undefined;
  const liveByokReady = canRunLiveByok(activeProvider);

  const showSlash = input.startsWith("/") && !input.includes(" ");
  const filteredSlash = useMemo(() => {
    if (!showSlash) return [];
    const q = input.trim().toLowerCase();
    return SLASH_COMMANDS.filter(
      (c) => c.slug.includes(q) || c.desc.toLowerCase().includes(q),
    );
  }, [input, showSlash]);

  const mentionMatch = input.match(/(?:^|\s)@([^\s]*)$/);
  const showMention = Boolean(mentionMatch);
  const mentionQuery = (mentionMatch?.[1] ?? "").toLowerCase();

  const availableMentions = useMemo<ComposerMention[]>(() => {
    const list: ComposerMention[] = [
      ...windows.map((w) => ({
        id: `win:${w.windowId}`,
        type: "window" as const,
        appId: w.appId,
        title: w.title,
      })),
      ...MOCK_KNOWLEDGE_NOTES.slice(0, 3).map((n) => ({
        id: `note:${n.id}`,
        type: "note" as const,
        noteId: n.id,
        title: n.title,
        path: n.path,
      })),
      ...MOCK_DEVHUB_DATA.prs.slice(0, 2).map((pr) => ({
        id: `pr:${pr.repo}#${pr.id}`,
        type: "pr" as const,
        repo: pr.repo,
        number: pr.id,
        title: pr.title,
      })),
      {
        id: "acct:vcb-main",
        type: "account" as const,
        accountId: "vcb-main",
        name: "VCB Main",
        currency: "VND",
      },
    ];
    if (!mentionQuery) return list.slice(0, 7);
    return list
      .filter((m) => {
        const text =
          m.type === "window"
            ? m.title
            : m.type === "note"
              ? `${m.title} ${m.path}`
              : m.type === "pr"
                ? `${m.repo}#${m.number} ${m.title}`
                : `${m.name} ${m.currency}`;
        return text.toLowerCase().includes(mentionQuery);
      })
      .slice(0, 7);
  }, [windows, mentionQuery]);

  const selectMentionItem = (mention: ComposerMention) => {
    addMention(mention);
    setInput((prev) => prev.replace(/(^|\s)@[^\s]*$/, "$1"));
    inputRef.current?.focus();
  };

  const renderMentionLabel = (m: ComposerMention): string => {
    switch (m.type) {
      case "window":
        return `@window:${m.title}`;
      case "note":
        return `@note:${m.title}`;
      case "pr":
        return `@pr:${m.repo}#${m.number}`;
      case "account":
        return `@account:${m.name}`;
    }
  };

  const runPrompt = async (rawPrompt: string) => {
    const trimmed = rawPrompt.trim();
    if (!trimmed || isBusy) return;

    touchActivity();
    const attachedMentions = [...mentions];
    const attachedFiles = [...attachments];

    addMessage({
      id: `m-u-${Date.now()}`,
      role: "user",
      content: trimmed,
      mentions: attachedMentions.length > 0 ? attachedMentions : undefined,
      attachments: attachedFiles.length > 0 ? attachedFiles : undefined,
    });

    setInput("");
    clearComposerContext();
    setPickerOpen(false);
    setProfileOpen(false);
    setAttachMenuOpen(false);
    setIsBusy(true);

    const modelComposite = activeModel
      ? `${activeModel.provider} / ${activeModel.name}`
      : "Preview Mock Agent";
    const switchedFrom =
      lastModelUsed && lastModelUsed !== modelComposite ? lastModelUsed : undefined;
    setLastModelUsed(modelComposite);

    const mapped = mapReasoningEffortToProviderParams(
      activeModel?.providerType ?? "openrouter",
      reasoningEffort,
    );

    const lower = trimmed.toLowerCase();

    // Detect Act-mode demo tools (always gated by ApprovalCard!)
    const isMemoryProposal =
      mode === "act" &&
      (lower.includes("core__propose_memory_fact") ||
        lower.includes("memory") ||
        lower.includes("remember") ||
        lower.includes("fact") ||
        lower.startsWith("/capture"));

    const isTxProposal =
      mode === "act" &&
      !isMemoryProposal &&
      (lower.includes("fin_lite__propose_tx") ||
        lower.includes("expense") ||
        lower.includes("log ") ||
        lower.includes("coffee") ||
        lower.includes("lunch") ||
        lower.includes("spend") ||
        lower.includes("tx") ||
        attachedFiles.some((f) => f.kind === "receipt_ocr"));

    setFsmState("thinking", "Thinking...", null);

    // Step 1: Act-mode Approval Gate demo tools (full Pet FSM lifecycle)
    if (isTxProposal || isMemoryProposal) {
      const toolName = isTxProposal
        ? "fin_lite__propose_tx"
        : "core__propose_memory_fact";

      await new Promise((r) => window.setTimeout(r, 420));
      setFsmState("tool_calling", null, toolName);

      await new Promise((r) => window.setTimeout(r, 520));

      if (isTxProposal) {
        const parsed = parseExpenseDetails(trimmed);
        const proposed = proposeAction({
          toolName: "fin_lite__propose_tx",
          targetAppId: "native-quick-finance",
          sourceChannel: "pet_chat",
          humanSummary: `Log ${Math.abs(Number(parsed.amount)).toLocaleString()} VND at ${parsed.payee} (${parsed.category})`,
          payload: {
            account: "VCB Main",
            payee: parsed.payee,
            amount: parsed.amount,
            currency: "VND",
            category: parsed.category,
            workspace: activeWorkspace,
            date: new Date().toISOString().slice(0, 10),
          },
          diffPreview: {
            before: { envelope: parsed.category, logged: false },
            after: {
              account: "VCB Main",
              payee: parsed.payee,
              amount: parsed.amount,
              currency: "VND",
              category: parsed.category,
            },
          },
        });

        addMessage({
          id: `m-a-${Date.now()}`,
          role: "assistant",
          content:
            "I prepared a transaction proposal via `fin_lite__propose_tx`. Review, edit fields or JSON if needed, and approve to record it immutably.",
          pendingActionId: proposed.id,
          citations: [
            {
              appId: "native-quick-finance",
              label: "Quick Finance",
              refId: "ledger-lite",
            },
          ],
          metadata: {
            providerLabel: activeModel?.provider ?? "KoreMCP",
            modelName: activeModel?.name ?? "Preview Agent",
            mode,
            toolProfile,
            reasoningEffort,
            mappedReasoningParam: mapped.label,
            switchedFrom,
            usedLiveByok: false,
            latencyMs: 940,
          },
        });
      } else {
        const cleanedFact = trimmed
          .replace(/^\/capture\s*/i, "")
          .replace(/^core__propose_memory_fact\s*/i, "")
          .trim() || "User prefers concise weekly summaries on Sunday mornings.";
        const proposed = proposeAction({
          toolName: "core__propose_memory_fact",
          targetAppId: "sat-knowledge-git",
          sourceChannel: "pet_chat",
          humanSummary: `Save durable memory fact: "${cleanedFact.slice(0, 72)}"`,
          payload: {
            fact: cleanedFact,
            category: toolProfile,
            workspace: activeWorkspace,
            confidence: 0.92,
            verifiedByUser: false,
          },
          diffPreview: {
            before: null,
            after: {
              fact: cleanedFact,
              category: toolProfile,
              workspace: activeWorkspace,
              confidence: 0.92,
            },
          },
        });

        addMessage({
          id: `m-a-${Date.now()}`,
          role: "assistant",
          content:
            "I queued a durable memory fact via `core__propose_memory_fact`. Nothing is saved until you confirm below.",
          pendingActionId: proposed.id,
          citations: [
            {
              appId: "sat-knowledge-git",
              label: "Knowledge Vault",
              refId: "memory-facts",
            },
          ],
          metadata: {
            providerLabel: activeModel?.provider ?? "KoreMCP",
            modelName: activeModel?.name ?? "Preview Agent",
            mode,
            toolProfile,
            reasoningEffort,
            mappedReasoningParam: mapped.label,
            switchedFrom,
            usedLiveByok: false,
            latencyMs: 940,
          },
        });
      }

      setIsBusy(false);
      return;
    }

    // Step 2: Try Real Browser-Direct BYOK Chat if provider has key (or Ollama local)
    if (activeModel && activeProvider && liveByokReady) {
      try {
        setFsmState("tool_calling", null, `${activeProvider.type}__chat`);
        const contextParts: string[] = [
          `Workspace: ${activeWorkspace}, Tool Profile: ${toolProfile}`,
        ];
        if (attachedMentions.length > 0) {
          contextParts.push(
            wrapUntrustedContent(
              "os_mentions",
              attachedMentions.map(renderMentionLabel).join(", "),
            ),
          );
        }
        if (attachedFiles.length > 0) {
          contextParts.push(
            wrapUntrustedContent(
              "attachments",
              attachedFiles.map((f) => `${f.name} (${f.kind})`).join(", "),
            ),
          );
        }

        const result = await invokeLiveByokChat({
          provider: activeProvider,
          model: activeModel,
          userPrompt: trimmed,
          systemContext: contextParts.join("\n"),
          agentMode: mode,
          reasoningEffort,
          history: messages.map((m) => ({ role: m.role, content: m.content })),
        });

        setFsmState("idle", null, null);
        addMessage({
          id: `m-a-${Date.now()}`,
          role: "assistant",
          content: result.text,
          metadata: {
            providerLabel: activeModel.provider,
            modelName: activeModel.name,
            modelId: activeModel.id,
            mode,
            toolProfile,
            reasoningEffort,
            mappedReasoningParam: result.mappedReasoningLabel,
            switchedFrom,
            usedLiveByok: true,
            latencyMs: result.latencyMs,
          },
        });
        setIsBusy(false);
        return;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Provider request failed";
        alertTemporarily(`BYOK error: ${msg}`);
        addMessage({
          id: `m-a-${Date.now()}`,
          role: "assistant",
          content: `Live BYOK call to ${activeProvider.label} (${activeModel.id}) failed: ${msg}. Verify your API key or CORS settings in System Settings, or switch to a Mock demo query.`,
          metadata: {
            providerLabel: activeModel.provider,
            modelName: activeModel.name,
            mode,
            toolProfile,
            reasoningEffort,
            mappedReasoningParam: mapped.label,
            switchedFrom,
            usedLiveByok: true,
          },
        });
        setIsBusy(false);
        return;
      }
    }

    // Step 3: Rich Preview Mock Agent with GenUI blocks (when no BYOK key configured)
    const toolName = lower.startsWith("/pr-audit")
      ? "github__list_prs"
      : lower.startsWith("/weekly-review") || lower.startsWith("/monthly-close")
        ? "wealth__get_snapshot"
        : "kb__hybrid_search";

    await new Promise((r) => window.setTimeout(r, 340));
    setFsmState("tool_calling", null, toolName);
    await new Promise((r) => window.setTimeout(r, 460));
    setFsmState("idle", null, null);

    const genuiBlocks: GenUiBlock[] = [];
    let responseText = "";
    const citations = [];

    if (lower.startsWith("/pr-audit") || lower.includes("pr") || toolProfile === "dev") {
      responseText =
        "Here is your live Preview audit of open pull requests across connected repositories:";
      genuiBlocks.push({
        type: "table",
        title: "Open Pull Requests",
        subtitle: "Dev Hub · GitHub Satellite",
        appId: "sat-dev-hub",
        columns: [
          { key: "pr", label: "PR" },
          { key: "repo", label: "Repo" },
          { key: "status", label: "Status", align: "right" },
        ],
        rows: MOCK_DEVHUB_DATA.prs.map((pr) => ({
          pr: `#${pr.id} ${pr.title}`,
          repo: pr.repo,
          status: pr.status.replace("_", " "),
        })),
      });
      citations.push({
        appId: "sat-dev-hub",
        label: "Dev Hub PRs",
        refId: "github-prs",
      });
    } else if (
      lower.startsWith("/weekly-review") ||
      lower.startsWith("/monthly-close") ||
      lower.includes("net worth") ||
      lower.includes("budget") ||
      lower.includes("portfolio")
    ) {
      responseText =
        "Here is your cross-app Wealth & Envelope snapshot. Numbers use exact decimal totals and non-fiduciary tracking.";
      genuiBlocks.push({
        type: "metrics",
        title: "Wealth Pulse",
        disclaimer:
          "Informational tracking only (non-fiduciary). Unquoted assets return null, never 0.",
        items: [
          {
            label: "Quoted Net Worth",
            value: `$${Number(MOCK_GHOSTFOLIO_DATA.netWorthUsd).toLocaleString()}`,
            delta: `+${MOCK_GHOSTFOLIO_DATA.ytdReturnPct}% YTD`,
            tone: "positive",
            appId: "sat-ghostfolio",
          },
          {
            label: "Actual Cash Balance",
            value: `${Number(MOCK_ACTUAL_DATA.cashBalance).toLocaleString()} VND`,
            subtitle: `${MOCK_ACTUAL_DATA.envelopes.length} envelopes`,
            tone: "neutral",
            appId: "sat-actual-budget",
          },
        ],
      });
      genuiBlocks.push({
        type: "chart",
        title: "Portfolio Allocation (%)",
        subtitle: "Ghostfolio Multi-Asset Breakdown",
        chartKind: "bar",
        unit: "%",
        seriesLabel: "Weight",
        appId: "sat-ghostfolio",
        data: MOCK_GHOSTFOLIO_DATA.allocation.map((a) => ({
          label: a.name,
          value: a.actualPct,
        })),
      });
      citations.push(
        { appId: "sat-ghostfolio", label: "Ghostfolio", refId: "allocation" },
        { appId: "sat-actual-budget", label: "Actual Budget", refId: "envelopes" },
      );
    } else {
      const sandboxed = wrapUntrustedContent(
        "preview_prompt",
        trimmed.slice(0, 80),
      );
      responseText =
        mode === "plan"
          ? `Plan (${toolProfile}): 1. Inspect attached context (${attachedMentions.length} mentions, ${attachedFiles.length} files). 2. Cross-check Ghostfolio & Knowledge Vault. 3. Switch to Act mode to queue an approval-gated write.`
          : `[${mode.toUpperCase()} · Preview Mock] Context sandboxed cleanly (${sandboxed.slice(0, 52)}…). Add a Gemini, OpenRouter, or OpenAI key in Settings to stream live BYOK replies, or try "/weekly-review" or "log 95k coffee expense" in Act mode.`;
      genuiBlocks.push({
        type: "metrics",
        title: "OS Snapshot",
        items: [
          {
            label: "Open Windows",
            value: String(windows.length),
            subtitle: `${activeWorkspace} workspace`,
            appId: "system-finder",
          },
          {
            label: "Pending Approvals",
            value: String(
              actions.filter((a) => a.status === "awaiting_approval").length,
            ),
            tone:
              actions.some((a) => a.status === "awaiting_approval")
                ? "warning"
                : "positive",
            appId: "system-approvals",
          },
        ],
      });
      citations.push({
        appId: "sat-knowledge-git",
        label: MOCK_KNOWLEDGE_NOTES[0].title,
        refId: MOCK_KNOWLEDGE_NOTES[0].id,
      });
    }

    addMessage({
      id: `m-a-${Date.now()}`,
      role: "assistant",
      content: responseText,
      citations,
      genuiBlocks,
      metadata: {
        providerLabel: activeModel?.provider ?? "Preview Mock",
        modelName: activeModel?.name ?? "No BYOK Key",
        mode,
        toolProfile,
        reasoningEffort,
        mappedReasoningParam: mapped.label,
        switchedFrom,
        usedLiveByok: false,
        latencyMs: 800,
      },
    });
    setIsBusy(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (showSlash && filteredSlash.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSlashIndex((i) => (i + 1) % filteredSlash.length);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setSlashIndex((i) => (i - 1 + filteredSlash.length) % filteredSlash.length);
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        setInput(`${filteredSlash[slashIndex]?.slug ?? filteredSlash[0].slug} `);
        return;
      }
    }

    if (showMention && availableMentions.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setMentionIndex((i) => (i + 1) % availableMentions.length);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setMentionIndex(
          (i) => (i - 1 + availableMentions.length) % availableMentions.length,
        );
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        selectMentionItem(availableMentions[mentionIndex] ?? availableMentions[0]);
        return;
      }
    }

    if (e.key === "Enter") {
      e.preventDefault();
      void runPrompt(input);
    }
  };

  const activeProfileObj =
    TOOL_PROFILES.find((p) => p.id === toolProfile) ?? TOOL_PROFILES[0];

  const modelPillLabel = activeModel
    ? `${activeModel.provider} / ${activeModel.name}`
    : isRefreshing
      ? "Discovering /models..."
      : "Select Live Model";

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Quick Demo Action Strip (1-click verification for Act tools & GenUI) */}
      <div
        className="flex items-center gap-1.5 overflow-x-auto px-3 py-1.5 shrink-0"
        style={{
          borderBottom: "1px solid var(--kore-border)",
          background: "var(--kore-surface-1)",
        }}
      >
        <span
          className="text-[10px] shrink-0"
          style={{ color: "var(--kore-text-muted)" }}
        >
          Try:
        </span>
        {(
          [
            {
              label: "Propose Tx",
              prompt: "Log 95k coffee expense at The Workshop Coffee",
            },
            {
              label: "Save Fact",
              prompt: "Remember fact: Always keep 6 months emergency cash in VND",
            },
            {
              label: "/weekly-review",
              prompt: "/weekly-review",
            },
            {
              label: "/pr-audit",
              prompt: "/pr-audit",
            },
          ] as const
        ).map((demo) => (
          <button
            key={demo.label}
            type="button"
            disabled={isBusy}
            onClick={() => void runPrompt(demo.prompt)}
            className="kore-hover-surface rounded-md px-2 py-0.5 text-[10px] font-medium whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            style={{
              background: "var(--kore-surface-2)",
              color: "var(--kore-text-secondary)",
            }}
          >
            {demo.label}
          </button>
        ))}
      </div>

      {/* Messages Feed */}
      <div
        ref={scrollRef}
        className="kore-scroll flex-1 overflow-y-auto p-3 space-y-3 min-h-0"
      >
        {messages.map((msg) => {
          const action = msg.pendingActionId
            ? actions.find((a) => a.id === msg.pendingActionId)
            : undefined;
          return (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
              className={`flex flex-col gap-1.5 ${
                msg.role === "user" ? "items-end" : "items-start"
              }`}
            >
              {/* Attached Mentions / Files on User Message */}
              {msg.role === "user" &&
                ((msg.mentions && msg.mentions.length > 0) ||
                  (msg.attachments && msg.attachments.length > 0)) && (
                  <div className="flex flex-wrap justify-end gap-1 max-w-[92%]">
                    {msg.mentions?.map((m) => (
                      <span
                        key={m.id}
                        className="kore-mono rounded-md px-1.5 py-0.5 text-[9px] font-medium"
                        style={{
                          background: "var(--kore-accent-soft)",
                          color: "var(--kore-accent)",
                        }}
                      >
                        {renderMentionLabel(m)}
                      </span>
                    ))}
                    {msg.attachments?.map((att) => (
                      <span
                        key={att.id}
                        className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[9px]"
                        style={{
                          background: "var(--kore-surface-2)",
                          color: "var(--kore-text-secondary)",
                        }}
                      >
                        <Paperclip size={9} />
                        {att.name}
                      </span>
                    ))}
                  </div>
                )}

              <div
                className="max-w-[92%] rounded-xl px-3 py-2 text-[12px] leading-relaxed"
                style={{
                  background:
                    msg.role === "user"
                      ? "var(--kore-accent)"
                      : "var(--kore-surface-2)",
                  color:
                    msg.role === "user" ? "#FFFFFF" : "var(--kore-text-primary)",
                }}
              >
                {msg.role === "assistant" ? (
                  <MarkdownView content={msg.content} compact />
                ) : (
                  <span className="whitespace-pre-wrap">{msg.content}</span>
                )}
              </div>

              {/* Citations */}
              {msg.citations && msg.citations.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {msg.citations.map((cit) => (
                    <CitationBadge
                      key={`${cit.appId}-${cit.refId}`}
                      citation={cit}
                    />
                  ))}
                </div>
              )}

              {/* GenUI Blocks */}
              {msg.genuiBlocks && msg.genuiBlocks.length > 0 && (
                <div className="w-full space-y-2">
                  {msg.genuiBlocks.map((block, i) => {
                    if (block.type === "metrics") {
                      return <MetricCard key={i} block={block} />;
                    }
                    if (block.type === "table") {
                      return <DataTable key={i} block={block} />;
                    }
                    return <InteractiveChart key={i} block={block} />;
                  })}
                </div>
              )}

              {/* Inline Approval Card */}
              {action && <ApprovalCard action={action} compact={compact} />}

              {/* Metadata Footer */}
              {msg.metadata && (
                <div
                  className="kore-tabular flex flex-wrap items-center gap-1.5 px-1 text-[9px]"
                  style={{ color: "var(--kore-text-muted)" }}
                >
                  <span>
                    {msg.metadata.providerLabel} / {msg.metadata.modelName}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="uppercase">{msg.metadata.mode}</span>
                  {msg.metadata.mappedReasoningParam && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="kore-mono">
                        {msg.metadata.mappedReasoningParam}
                      </span>
                    </>
                  )}
                  {msg.metadata.usedLiveByok && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span style={{ color: "var(--kore-success)" }}>
                        Live BYOK
                      </span>
                    </>
                  )}
                  {msg.metadata.latencyMs !== undefined && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{msg.metadata.latencyMs}ms</span>
                    </>
                  )}
                  {msg.metadata.switchedFrom && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Switched from {msg.metadata.switchedFrom}</span>
                    </>
                  )}
                </div>
              )}
            </motion.div>
          );
        })}

        {isBusy && (
          <div
            className="inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-[11px]"
            style={{
              background: "var(--kore-surface-2)",
              color: "var(--kore-text-secondary)",
            }}
          >
            <span>Processing in {mode.toUpperCase()} mode...</span>
          </div>
        )}
      </div>

      {/* Composer & Inline OpenCode-Style Toolbar */}
      <div
        className="relative shrink-0 p-2.5 space-y-2"
        style={{
          borderTop: "1px solid var(--kore-border)",
          background: "var(--kore-surface-1)",
        }}
      >
        {/* Slash Commands Popover */}
        {showSlash && filteredSlash.length > 0 && (
          <div className="kore-glass-popover absolute bottom-full left-2.5 right-2.5 z-50 mb-1.5 rounded-xl p-1.5">
            <div
              className="px-2 pb-1 text-[10px] font-semibold"
              style={{ color: "var(--kore-text-muted)" }}
            >
              Skills & Commands
            </div>
            {filteredSlash.map((cmd, idx) => (
              <button
                key={cmd.slug}
                type="button"
                onMouseEnter={() => setSlashIndex(idx)}
                onClick={() => setInput(`${cmd.slug} `)}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[11px] cursor-pointer"
                style={{
                  background:
                    idx === slashIndex ? "var(--kore-accent-soft)" : "transparent",
                }}
              >
                <span
                  className="kore-mono font-medium"
                  style={{ color: "var(--kore-accent)" }}
                >
                  {cmd.slug}
                </span>
                <span
                  className="truncate ml-2"
                  style={{ color: "var(--kore-text-muted)" }}
                >
                  {cmd.desc}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* @ OS Context Mentions Popover */}
        {showMention && availableMentions.length > 0 && (
          <div className="kore-glass-popover absolute bottom-full left-2.5 right-2.5 z-50 mb-1.5 rounded-xl p-1.5">
            <div
              className="px-2 pb-1 text-[10px] font-semibold"
              style={{ color: "var(--kore-text-muted)" }}
            >
              Attach OS Context (@)
            </div>
            {availableMentions.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onMouseEnter={() => setMentionIndex(idx)}
                onClick={() => selectMentionItem(item)}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[11px] cursor-pointer"
                style={{
                  background:
                    idx === mentionIndex
                      ? "var(--kore-accent-soft)"
                      : "transparent",
                }}
              >
                <span className="truncate font-medium">
                  {renderMentionLabel(item)}
                </span>
                <span
                  className="text-[10px] capitalize shrink-0 ml-2"
                  style={{ color: "var(--kore-text-muted)" }}
                >
                  {item.type}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Attachment Stub Popover */}
        <AnimatePresence>
          {attachMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.96 }}
              transition={{ duration: 0.14 }}
              className="kore-glass-popover absolute bottom-11 left-2.5 z-50 w-60 rounded-xl p-1.5"
            >
              <div
                className="px-2 py-1 text-[10px] font-semibold"
                style={{ color: "var(--kore-text-muted)" }}
              >
                Attach Context (Preview Stub)
              </div>
              {ATTACHMENT_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => {
                    addAttachment({
                      ...preset,
                      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                    });
                    setAttachMenuOpen(false);
                  }}
                  className="kore-hover-surface flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-[11px] cursor-pointer"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    {preset.kind === "receipt_ocr" ? (
                      <ImageIcon size={12} style={{ color: "var(--kore-warning)" }} />
                    ) : preset.kind === "csv" ? (
                      <FileSpreadsheet size={12} style={{ color: "var(--kore-success)" }} />
                    ) : (
                      <FileText size={12} style={{ color: "var(--kore-accent)" }} />
                    )}
                    <span className="truncate">{preset.name}</span>
                  </div>
                  <span
                    className="kore-tabular text-[9px] shrink-0"
                    style={{ color: "var(--kore-text-muted)" }}
                  >
                    {preset.sizeLabel}
                  </span>
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tool Profile Popover */}
        <AnimatePresence>
          {profileOpen && (
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.96 }}
              transition={{ duration: 0.14 }}
              className="kore-glass-popover absolute bottom-11 right-2.5 z-50 w-56 rounded-xl p-1.5"
            >
              <div
                className="px-2 py-1 text-[10px] font-semibold"
                style={{ color: "var(--kore-text-muted)" }}
              >
                Active Tool Profile
              </div>
              {TOOL_PROFILES.map((p) => {
                const active = p.id === toolProfile;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setToolProfile(p.id, true);
                      setProfileOpen(false);
                    }}
                    className="kore-hover-surface flex w-full flex-col rounded-lg px-2.5 py-1.5 text-left cursor-pointer"
                    style={{
                      background: active ? "var(--kore-accent-soft)" : undefined,
                    }}
                  >
                    <span
                      className="text-[11px] font-medium"
                      style={{
                        color: active
                          ? "var(--kore-accent)"
                          : "var(--kore-text-primary)",
                      }}
                    >
                      {p.label}
                    </span>
                    <span
                      className="text-[10px]"
                      style={{ color: "var(--kore-text-muted)" }}
                    >
                      {p.description}
                    </span>
                  </button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Searchable Model Popover */}
        <AnimatePresence>
          {pickerOpen && (
            <ModelPickerPopover
              key="model-picker"
              onClose={() => setPickerOpen(false)}
            />
          )}
        </AnimatePresence>

        {/* Attached Context Chips */}
        {(mentions.length > 0 || attachments.length > 0) && (
          <div className="flex flex-wrap gap-1.5">
            {mentions.map((m) => (
              <span
                key={m.id}
                className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-medium"
                style={{
                  background: "var(--kore-accent-soft)",
                  color: "var(--kore-accent)",
                }}
              >
                <span className="kore-mono">{renderMentionLabel(m)}</span>
                <button
                  type="button"
                  onClick={() => removeMention(m.id)}
                  aria-label={`Remove ${renderMentionLabel(m)}`}
                  className="cursor-pointer hover:opacity-75"
                >
                  <X size={10} />
                </button>
              </span>
            ))}
            {attachments.map((att) => (
              <span
                key={att.id}
                className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px]"
                style={{
                  background: "var(--kore-surface-2)",
                  color: "var(--kore-text-primary)",
                }}
              >
                <Paperclip size={10} />
                <span>{att.name}</span>
                <button
                  type="button"
                  onClick={() => removeAttachment(att.id)}
                  aria-label={`Remove ${att.name}`}
                  className="cursor-pointer hover:opacity-75"
                >
                  <X size={10} />
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Composer Input Box */}
        <div
          className="flex items-center gap-2 rounded-xl px-2.5 py-2"
          style={{
            background: "var(--kore-surface-2)",
            border: "1px solid var(--kore-border)",
          }}
        >
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setSlashIndex(0);
              setMentionIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything, / for skills, @ for OS context..."
            className="w-full bg-transparent text-[12px] outline-none"
            style={{ color: "var(--kore-text-primary)" }}
          />
          <button
            type="button"
            disabled={isBusy || !input.trim()}
            onClick={() => void runPrompt(input)}
            aria-label="Send message"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-white cursor-pointer disabled:opacity-45"
            style={{ background: "var(--kore-accent)" }}
          >
            <Send size={12} />
          </button>
        </div>

        {/* Inline Toolbar: + Attachment | Ask/Plan/Act | Active Model | Tool Profile */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                setPickerOpen(false);
                setProfileOpen(false);
                setAttachMenuOpen((v) => !v);
              }}
              aria-label="Add attachment"
              title="Attach receipt, PDF, or CSV"
              className="kore-hover-surface flex h-6 w-6 shrink-0 items-center justify-center rounded-lg cursor-pointer"
              style={{
                background: attachMenuOpen
                  ? "var(--kore-accent-soft)"
                  : "var(--kore-surface-2)",
                color: attachMenuOpen
                  ? "var(--kore-accent)"
                  : "var(--kore-text-secondary)",
              }}
            >
              <Plus size={12} />
            </button>

            <div
              className="flex rounded-lg p-0.5 shrink-0"
              style={{ background: "var(--kore-surface-2)" }}
            >
              {(["ask", "plan", "act"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className="relative rounded-md px-2 py-0.5 capitalize font-medium whitespace-nowrap cursor-pointer"
                  style={{
                    color: mode === m ? "#FFFFFF" : "var(--kore-text-secondary)",
                  }}
                >
                  {mode === m && (
                    <motion.span
                      layoutId={compact ? "chat-mode-sheet" : "chat-mode-window"}
                      transition={{ type: "spring", bounce: 0.15, duration: 0.2 }}
                      className="absolute inset-0 rounded-md"
                      style={{ background: "var(--kore-accent)" }}
                    />
                  )}
                  <span className="relative z-10">{m}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5 min-w-0">
            {/* Active Model Trigger Pill (<Provider> / <Model>) */}
            <button
              type="button"
              onClick={() => {
                setAttachMenuOpen(false);
                setProfileOpen(false);
                setPickerOpen((v) => !v);
              }}
              title={modelPillLabel}
              className="kore-hover-surface flex items-center gap-1 rounded-lg px-2 py-1 font-medium max-w-[195px] cursor-pointer"
              style={{
                background: "var(--kore-surface-2)",
                color: "var(--kore-text-primary)",
              }}
            >
              <span className="truncate">{modelPillLabel}</span>
              {activeModel?.isFree && (
                <span
                  className="shrink-0 font-semibold"
                  style={{ color: "var(--kore-success)" }}
                >
                  Free
                </span>
              )}
              <ChevronDown size={11} className="shrink-0 opacity-70" />
            </button>

            {/* Active Tool Profile Pill */}
            <button
              type="button"
              onClick={() => {
                setAttachMenuOpen(false);
                setPickerOpen(false);
                setProfileOpen((v) => !v);
              }}
              title={`Active Tool Profile: ${activeProfileObj.label}`}
              className="kore-hover-surface inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                background: "var(--kore-surface-2)",
                color: "var(--kore-text-secondary)",
              }}
            >
              <Layers size={10} style={{ color: "var(--kore-accent)" }} />
              <span>{activeProfileObj.label}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
