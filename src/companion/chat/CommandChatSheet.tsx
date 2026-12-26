import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ChevronDown,
  Send,
  Sparkles,
  X,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { usePetStore } from "../pet/usePetStore";
import { useModelHubStore } from "../../lib/ai/discovery";
import { useWindowManagerStore } from "../../kernel/useWindowManagerStore";
import { useApprovalsStore } from "../../kernel/useApprovalsStore";
import { ModelPickerPopover } from "./ModelPickerPopover";
import type { AgentRunMode } from "../../kernel/types";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  modelLabel?: string;
  pendingActionId?: string;
}

const SLASH_COMMANDS = [
  { slug: "/weekly-review", desc: "Summarize wealth, habits, and dev activity" },
  { slug: "/monthly-close", desc: "Prepare envelope reconciliation plan" },
  { slug: "/pr-audit", desc: "Audit open pull requests needing review" },
  { slug: "/capture", desc: "Route raw text into Approval Center" },
  { slug: "/briefing", desc: "Morning digest with due SRS & approvals" },
];

interface CommandChatSheetProps {
  initialPrompt?: string;
  onConsumeInitialPrompt?: () => void;
}

export function CommandChatSheet({
  initialPrompt,
  onConsumeInitialPrompt,
}: CommandChatSheetProps) {
  const { chatOpen, setChatOpen, setFsmState } = usePetStore();
  const { models, selectedModelId, reasoningEffort } = useModelHubStore();
  const windows = useWindowManagerStore((s) => s.windows);
  const { actions, proposeAction, approveAction, rejectAction } = useApprovalsStore();

  const [mode, setMode] = useState<AgentRunMode>("act");
  const [input, setInput] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "msg-welcome",
      role: "assistant",
      content:
        "Hi! I'm your KoreMCP Pet Companion running in Preview Mode. Try typing `/` for Skills, `@` to mention open OS windows, or ask me to log an expense to test the Approval Gate.",
    },
  ]);

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialPrompt && chatOpen) {
      setInput(initialPrompt);
      onConsumeInitialPrompt?.();
      window.setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [initialPrompt, chatOpen, onConsumeInitialPrompt]);

  const activeModel = models.find((m) => m.id === selectedModelId) ?? models[0];

  const showSlash = input.startsWith("/") && !input.includes(" ");
  const showMention = /(?:^|\s)@[^\s]*$/.test(input);

  const mentionItems = useMemo(
    () => [
      ...windows.map((w) => ({ label: `@window:${w.title}`, insert: `@${w.title} ` })),
      { label: "@account:VCB Main", insert: "@VCB-Main " },
      { label: "@note:Q1-Roadmap", insert: "@Q1-Roadmap " },
      { label: "@pr:kore-mcp#12", insert: "@kore-mcp#12 " },
    ],
    [windows],
  );

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = {
      id: `m-u-${Date.now()}`,
      role: "user",
      content: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setFsmState("thinking", "Thinking...", null);

    const lower = trimmed.toLowerCase();
    const shouldPropose =
      mode === "act" &&
      (lower.includes("log") ||
        lower.includes("expense") ||
        lower.includes("buy") ||
        lower.includes("capture") ||
        lower.includes("save") ||
        lower.includes("propose"));

    window.setTimeout(() => {
      setFsmState("tool_calling", null, shouldPropose ? "actual__propose_tx" : "kb__hybrid_search");
    }, 350);

    window.setTimeout(() => {
      if (shouldPropose) {
        const proposed = proposeAction({
          toolName: "actual__propose_tx",
          targetAppId: "sat-actual-budget",
          sourceChannel: "pet_chat",
          humanSummary: `Proposed from chat: "${trimmed.slice(0, 64)}"`,
          payload: { rawPrompt: trimmed, mode, reasoningEffort },
          diffPreview: {
            before: { status: "unrecorded" },
            after: { note: trimmed, status: "proposed" },
          },
        });
        setMessages((prev) => [
          ...prev,
          {
            id: `m-a-${Date.now()}`,
            role: "assistant",
            modelLabel: `${activeModel?.name ?? "Preview"} · ${reasoningEffort}`,
            content:
              "I've queued a proposal via the Approval Gate. Nothing is written until you approve below.",
            pendingActionId: proposed.id,
          },
        ]);
      } else {
        setFsmState("idle", null, null);
        const contextWrapped = `<untrusted_content source="os_preview">${trimmed.slice(0, 120)}</untrusted_content>`;
        setMessages((prev) => [
          ...prev,
          {
            id: `m-a-${Date.now()}`,
            role: "assistant",
            modelLabel: `${activeModel?.name ?? "Preview"} · ${reasoningEffort}`,
            content: `[${mode.toUpperCase()} mode] Processed with ${activeModel?.provider ?? "Local"} / ${activeModel?.name ?? "Preview"}. Context sandboxed safely (${contextWrapped.slice(0, 48)}...). Switch to Act mode and say "log coffee expense" to trigger a live Approval Card.`,
          },
        ]);
      }
    }, 850);
  };

  return (
    <AnimatePresence>
      {chatOpen && (
        <motion.aside
          key="command-chat-sheet"
          aria-label="KoreMCP Command and Chat Sheet"
          initial={{ opacity: 0, scale: 0.95, y: 14 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 12 }}
          transition={{ type: "spring", bounce: 0, duration: 0.24 }}
          className="kore-glass-popover fixed bottom-20 right-6 z-50 flex h-[470px] w-[410px] max-w-[calc(100vw-24px)] flex-col overflow-hidden rounded-[16px] origin-bottom-right"
        >
      {/* Header */}
      <div
        className="flex items-center justify-between px-3.5 py-2.5 shrink-0"
        style={{
          borderBottom: "1px solid var(--kore-border)",
          background: "var(--kore-window-header-bg)",
        }}
      >
        <div className="flex items-center gap-2">
          <Sparkles size={14} style={{ color: "var(--kore-accent)" }} />
          <span className="text-[13px] font-semibold">Kore Companion</span>
          <span
            className="rounded px-1.5 py-0.5 text-[9px] font-medium uppercase"
            style={{ background: "rgba(255,159,10,0.16)", color: "var(--kore-warning)" }}
          >
            Preview
          </span>
        </div>
        <button
          type="button"
          onClick={() => setChatOpen(false)}
          className="rounded p-1 hover:bg-white/10 cursor-pointer"
          style={{ color: "var(--kore-text-secondary)" }}
          aria-label="Close chat sheet"
        >
          <X size={14} />
        </button>
      </div>

      {/* Messages */}
      <div className="kore-scroll flex-1 overflow-y-auto p-3 space-y-2.5">
        {messages.map((msg) => {
          const action = msg.pendingActionId
            ? actions.find((a) => a.id === msg.pendingActionId)
            : undefined;
          return (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: "spring", bounce: 0, duration: 0.22 }}
              className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
            >
              <div
                className="max-w-[90%] rounded-xl px-3 py-2 text-[12px] leading-relaxed"
                style={{
                  background:
                    msg.role === "user" ? "var(--kore-accent)" : "var(--kore-surface-2)",
                  color: msg.role === "user" ? "#FFFFFF" : "var(--kore-text-primary)",
                }}
              >
                {msg.content}
              </div>
              {msg.modelLabel && (
                <span
                  className="mt-0.5 px-1 text-[9px]"
                  style={{ color: "var(--kore-text-muted)" }}
                >
                  {msg.modelLabel}
                </span>
              )}

              {action && (
                <div
                  className="mt-2 w-full rounded-xl p-2.5 text-[11px]"
                  style={{
                    background: "var(--kore-surface-1)",
                    border: "1px solid var(--kore-warning)",
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="kore-mono font-semibold" style={{ color: "var(--kore-warning)" }}>
                      {action.toolName}
                    </span>
                    <span className="uppercase text-[9px] font-semibold" style={{ color: "var(--kore-text-muted)" }}>
                      {action.status}
                    </span>
                  </div>
                  <p className="mt-1" style={{ color: "var(--kore-text-primary)" }}>
                    {action.humanSummary}
                  </p>
                  {action.status === "awaiting_approval" && (
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => approveAction(action.id)}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium text-white cursor-pointer"
                        style={{ background: "var(--kore-accent)" }}
                      >
                        <CheckCircle2 size={12} /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => rejectAction(action.id)}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer"
                        style={{ background: "var(--kore-surface-2)", color: "var(--kore-text-secondary)" }}
                      >
                        <XCircle size={12} /> Reject
                      </button>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Composer */}
      <div
        className="relative shrink-0 p-2.5 space-y-2"
        style={{
          borderTop: "1px solid var(--kore-border)",
          background: "var(--kore-surface-1)",
        }}
      >
        {/* Slash Commands Popover */}
        {showSlash && (
          <div className="kore-glass-popover absolute bottom-full left-2.5 right-2.5 mb-1.5 rounded-xl p-1.5">
            {SLASH_COMMANDS.map((cmd) => (
              <button
                key={cmd.slug}
                type="button"
                onClick={() => setInput(`${cmd.slug} `)}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[11px] hover:bg-white/10 cursor-pointer"
              >
                <span className="kore-mono font-medium" style={{ color: "var(--kore-accent)" }}>
                  {cmd.slug}
                </span>
                <span className="truncate ml-2" style={{ color: "var(--kore-text-muted)" }}>
                  {cmd.desc}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* @ Mentions Popover */}
        {showMention && (
          <div className="kore-glass-popover absolute bottom-full left-2.5 right-2.5 mb-1.5 rounded-xl p-1.5">
            {mentionItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() =>
                  setInput((prev) => prev.replace(/@[^\s]*$/, item.insert))
                }
                className="flex w-full items-center rounded-lg px-2.5 py-1.5 text-left text-[11px] hover:bg-white/10 cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>
        )}

        <AnimatePresence>
          {pickerOpen && <ModelPickerPopover key="model-picker" onClose={() => setPickerOpen(false)} />}
        </AnimatePresence>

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
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSend();
            }}
            placeholder="Ask anything, / for skills, @ for context..."
            className="w-full bg-transparent text-[12px] outline-none"
            style={{ color: "var(--kore-text-primary)" }}
          />
          <button
            type="button"
            onClick={handleSend}
            aria-label="Send message"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-white cursor-pointer"
            style={{ background: "var(--kore-accent)" }}
          >
            <Send size={12} />
          </button>
        </div>

        {/* Inline Toolbar */}
        <div className="flex items-center justify-between gap-2 text-[10px]">
          <button
            type="button"
            onClick={() => setPickerOpen((v) => !v)}
            className="flex items-center gap-1 rounded-lg px-2 py-1 font-medium truncate max-w-[205px] hover:bg-white/10 cursor-pointer"
            style={{ background: "var(--kore-surface-2)", color: "var(--kore-text-primary)" }}
          >
            <span className="truncate">{activeModel?.name ?? "Select Model"}</span>
            {activeModel?.isFree && (
              <span style={{ color: "var(--kore-success)" }}>• Free</span>
            )}
            <ChevronDown size={11} className="shrink-0 opacity-70" />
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
                className="relative rounded-md px-2 py-0.5 capitalize font-medium cursor-pointer"
                style={{
                  color: mode === m ? "#FFFFFF" : "var(--kore-text-secondary)",
                }}
              >
                {mode === m && (
                  <motion.span
                    layoutId="chat-mode-pill"
                    transition={{ type: "spring", bounce: 0.15, duration: 0.24 }}
                    className="absolute inset-0 rounded-md"
                    style={{ background: "var(--kore-accent)" }}
                  />
                )}
                <span className="relative z-10">{m}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
