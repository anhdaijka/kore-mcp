import { useState } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Code2,
  Pencil,
  SlidersHorizontal,
  XCircle,
} from "lucide-react";
import type { PendingActionItem } from "../../kernel/types";
import { useApprovalsStore } from "../../kernel/useApprovalsStore";
import { kernelBus } from "../../kernel/kernelBus";
import { getAppManifest } from "../../kernel/AppRegistry";

interface ApprovalCardProps {
  action: PendingActionItem;
  compact?: boolean;
}

type EditMode = "form" | "json";

function parseFieldValue(raw: string, original: unknown): unknown {
  if (typeof original === "number") {
    const num = Number(raw);
    return Number.isNaN(num) ? raw : num;
  }
  if (typeof original === "boolean") {
    return raw.toLowerCase() === "true";
  }
  if (Array.isArray(original)) {
    return raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return raw;
}

function formatFieldValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export function ApprovalCard({ action, compact = false }: ApprovalCardProps) {
  const approveAction = useApprovalsStore((s) => s.approveAction);
  const rejectAction = useApprovalsStore((s) => s.rejectAction);
  const updateActionPayload = useApprovalsStore((s) => s.updateActionPayload);

  const [diffOpen, setDiffOpen] = useState(!compact);
  const [editing, setEditing] = useState(false);
  const [editMode, setEditMode] = useState<EditMode>("form");
  const [summaryDraft, setSummaryDraft] = useState(action.humanSummary);
  const [formDraft, setFormDraft] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      Object.entries(action.payload).map(([k, v]) => [k, formatFieldValue(v)]),
    ),
  );
  const [jsonDraft, setJsonDraft] = useState(() =>
    JSON.stringify(action.payload, null, 2),
  );
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [rejectNote, setRejectNote] = useState("");

  const isPending = action.status === "awaiting_approval";
  const targetApp = getAppManifest(action.targetAppId);

  const openEditor = () => {
    setSummaryDraft(action.humanSummary);
    setFormDraft(
      Object.fromEntries(
        Object.entries(action.payload).map(([k, v]) => [k, formatFieldValue(v)]),
      ),
    );
    setJsonDraft(JSON.stringify(action.payload, null, 2));
    setJsonError(null);
    setRejecting(false);
    setEditing(true);
  };

  const buildEditedPayload = (): Record<string, unknown> | null => {
    if (editMode === "json") {
      try {
        const parsed: unknown = JSON.parse(jsonDraft);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          setJsonError("Payload must be a valid JSON object.");
          return null;
        }
        setJsonError(null);
        return parsed as Record<string, unknown>;
      } catch (err) {
        setJsonError(err instanceof Error ? err.message : "Invalid JSON syntax");
        return null;
      }
    }

    const next: Record<string, unknown> = {};
    for (const [key, rawVal] of Object.entries(formDraft)) {
      next[key] = parseFieldValue(rawVal, action.payload[key]);
    }
    return next;
  };

  const handleSwitchEditMode = (nextMode: EditMode) => {
    if (nextMode === editMode) return;
    if (nextMode === "json") {
      const built = buildEditedPayload();
      if (built) {
        setJsonDraft(JSON.stringify(built, null, 2));
        setJsonError(null);
      }
      setEditMode("json");
    } else {
      try {
        const parsed: unknown = JSON.parse(jsonDraft);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          setJsonError("Fix JSON object syntax before switching to Form view.");
          return;
        }
        const record = parsed as Record<string, unknown>;
        setFormDraft(
          Object.fromEntries(
            Object.entries(record).map(([k, v]) => [k, formatFieldValue(v)]),
          ),
        );
        setJsonError(null);
        setEditMode("form");
      } catch (err) {
        setJsonError(err instanceof Error ? err.message : "Invalid JSON");
      }
    }
  };

  const handleSaveEdit = (andApprove: boolean) => {
    const nextPayload = buildEditedPayload();
    if (!nextPayload) return;
    updateActionPayload(action.id, nextPayload, summaryDraft);
    setEditing(false);
    if (andApprove) {
      approveAction(action.id);
    }
  };

  const statusMeta =
    action.status === "awaiting_approval"
      ? { label: "Awaiting Approval", color: "var(--kore-warning)", bg: "var(--kore-warning-soft)" }
      : action.status === "executed"
        ? { label: "Executed", color: "var(--kore-success)", bg: "var(--kore-success-soft)" }
        : action.status === "rejected"
          ? { label: "Rejected", color: "var(--kore-text-muted)", bg: "var(--kore-surface-2)" }
          : { label: action.status, color: "var(--kore-danger)", bg: "var(--kore-danger-soft)" };

  return (
    <div
      className="w-full rounded-xl p-3 space-y-2.5"
      style={{
        background: "var(--kore-surface-1)",
        border: isPending
          ? "1px solid var(--kore-warning)"
          : "1px solid var(--kore-border)",
      }}
    >
      {/* Header row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className="kore-mono truncate text-[11px] font-semibold"
            style={{ color: isPending ? "var(--kore-warning)" : "var(--kore-accent)" }}
          >
            {action.toolName}
          </span>
          <span aria-hidden="true" className="text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
            ·
          </span>
          <span className="text-[10px] truncate" style={{ color: "var(--kore-text-muted)" }}>
            {action.sourceChannel.replace("_", " ")}
          </span>
        </div>

        <span
          className="shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold whitespace-nowrap"
          style={{ background: statusMeta.bg, color: statusMeta.color }}
        >
          {statusMeta.label}
        </span>
      </div>

      {/* Plain-language Summary */}
      <div className="flex items-start justify-between gap-2">
        <p className="text-[12px] font-medium leading-snug" style={{ color: "var(--kore-text-primary)" }}>
          {action.humanSummary}
        </p>
        {targetApp && (
          <button
            type="button"
            onClick={() => kernelBus.emit("kore:open-app", { appId: targetApp.id })}
            className="kore-hover-surface inline-flex shrink-0 items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-medium whitespace-nowrap cursor-pointer"
            style={{ color: "var(--kore-accent)" }}
            title={`Open ${targetApp.title}`}
          >
            <span>{targetApp.shortTitle}</span>
            <ArrowUpRight size={10} />
          </button>
        )}
      </div>

      {/* Collapsible Diff Preview */}
      {!editing && (
        <div>
          <button
            type="button"
            onClick={() => setDiffOpen((v) => !v)}
            className="inline-flex items-center gap-1 text-[10px] font-medium cursor-pointer"
            style={{ color: "var(--kore-text-secondary)" }}
          >
            {diffOpen ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
            <span>{diffOpen ? "Hide payload diff" : "Inspect payload diff"}</span>
          </button>

          {diffOpen && (
            <pre
              className="kore-mono kore-scroll mt-1.5 max-h-[160px] overflow-auto rounded-lg p-2.5 text-[10px] leading-relaxed"
              style={{
                background: "var(--kore-surface-2)",
                color: "var(--kore-text-secondary)",
              }}
            >
              {JSON.stringify(action.diffPreview, null, 2)}
            </pre>
          )}
        </div>
      )}

      {/* Dual-Mode Payload Editor (Form | JSON) */}
      {editing && isPending && (
        <div
          className="rounded-xl p-2.5 space-y-2.5"
          style={{
            background: "var(--kore-surface-2)",
            border: "1px solid var(--kore-border-strong)",
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold">Edit Proposal Payload</span>
            <div
              className="inline-flex rounded-lg p-0.5"
              style={{ background: "var(--kore-surface-1)" }}
            >
              <button
                type="button"
                onClick={() => handleSwitchEditMode("form")}
                className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-medium cursor-pointer"
                style={{
                  background: editMode === "form" ? "var(--kore-accent)" : "transparent",
                  color: editMode === "form" ? "#FFFFFF" : "var(--kore-text-secondary)",
                }}
              >
                <SlidersHorizontal size={10} />
                <span>Form</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchEditMode("json")}
                className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-medium cursor-pointer"
                style={{
                  background: editMode === "json" ? "var(--kore-accent)" : "transparent",
                  color: editMode === "json" ? "#FFFFFF" : "var(--kore-text-secondary)",
                }}
              >
                <Code2 size={10} />
                <span>JSON</span>
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-medium" style={{ color: "var(--kore-text-muted)" }}>
              Summary
            </label>
            <input
              value={summaryDraft}
              onChange={(e) => setSummaryDraft(e.target.value)}
              className="w-full rounded-lg px-2.5 py-1.5 text-[11px] outline-none"
              style={{
                background: "var(--kore-surface-1)",
                border: "1px solid var(--kore-border)",
                color: "var(--kore-text-primary)",
              }}
            />
          </div>

          {editMode === "form" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {Object.entries(formDraft).map(([key, val]) => (
                <div key={key} className="space-y-0.5">
                  <label
                    className="kore-mono text-[10px]"
                    style={{ color: "var(--kore-text-muted)" }}
                  >
                    {key}
                  </label>
                  <input
                    value={val}
                    onChange={(e) =>
                      setFormDraft((prev) => ({ ...prev, [key]: e.target.value }))
                    }
                    className="kore-tabular w-full rounded-lg px-2 py-1 text-[11px] outline-none"
                    style={{
                      background: "var(--kore-surface-1)",
                      border: "1px solid var(--kore-border)",
                      color: "var(--kore-text-primary)",
                    }}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-1">
              <textarea
                value={jsonDraft}
                onChange={(e) => {
                  setJsonDraft(e.target.value);
                  setJsonError(null);
                }}
                rows={6}
                spellCheck={false}
                className="kore-mono w-full rounded-lg p-2 text-[11px] outline-none resize-y"
                style={{
                  background: "var(--kore-surface-1)",
                  border: jsonError
                    ? "1px solid var(--kore-danger)"
                    : "1px solid var(--kore-border)",
                  color: "var(--kore-text-primary)",
                }}
              />
              {jsonError && (
                <div className="text-[10px]" style={{ color: "var(--kore-danger)" }}>
                  {jsonError}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => handleSaveEdit(true)}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium text-white cursor-pointer"
              style={{ background: "var(--kore-accent)" }}
            >
              <CheckCircle2 size={12} />
              <span>Save & Approve</span>
            </button>
            <button
              type="button"
              onClick={() => handleSaveEdit(false)}
              className="rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer"
              style={{
                background: "var(--kore-surface-1)",
                color: "var(--kore-text-primary)",
                border: "1px solid var(--kore-border)",
              }}
            >
              Save Only
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="rounded-lg px-2 py-1 text-[11px] cursor-pointer"
              style={{ color: "var(--kore-text-muted)" }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Optional Reject Reason Input */}
      {rejecting && isPending && (
        <div className="flex items-center gap-1.5">
          <input
            value={rejectNote}
            onChange={(e) => setRejectNote(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                rejectAction(action.id, rejectNote);
                setRejecting(false);
              }
            }}
            placeholder="Optional rejection reason..."
            className="flex-1 rounded-lg px-2.5 py-1 text-[11px] outline-none"
            style={{
              background: "var(--kore-surface-2)",
              border: "1px solid var(--kore-border)",
            }}
          />
          <button
            type="button"
            onClick={() => {
              rejectAction(action.id, rejectNote);
              setRejecting(false);
            }}
            className="rounded-lg px-2.5 py-1 text-[11px] font-medium text-white cursor-pointer"
            style={{ background: "var(--kore-danger)" }}
          >
            Confirm
          </button>
          <button
            type="button"
            onClick={() => setRejecting(false)}
            className="rounded-lg px-2 py-1 text-[11px] cursor-pointer"
            style={{ color: "var(--kore-text-muted)" }}
          >
            Cancel
          </button>
        </div>
      )}

      {/* Primary Action Controls */}
      {isPending && !editing && !rejecting && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <button
            type="button"
            onClick={() => approveAction(action.id)}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-white whitespace-nowrap cursor-pointer"
            style={{ background: "var(--kore-accent)" }}
          >
            <CheckCircle2 size={12} />
            <span>Approve</span>
          </button>
          <button
            type="button"
            onClick={openEditor}
            className="kore-hover-surface inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap cursor-pointer"
            style={{
              background: "var(--kore-surface-2)",
              color: "var(--kore-text-primary)",
            }}
          >
            <Pencil size={11} />
            <span>Edit Payload</span>
          </button>
          <button
            type="button"
            onClick={() => setRejecting(true)}
            className="kore-hover-surface inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap cursor-pointer"
            style={{
              background: "var(--kore-surface-2)",
              color: "var(--kore-text-secondary)",
            }}
          >
            <XCircle size={12} />
            <span>Reject</span>
          </button>
        </div>
      )}

      {action.note && action.status === "rejected" && (
        <div className="text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
          Note: {action.note}
        </div>
      )}
    </div>
  );
}
