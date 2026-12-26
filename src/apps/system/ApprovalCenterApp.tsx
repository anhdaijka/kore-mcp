import { useMemo, useState } from "react";
import { Activity, CheckCheck, ShieldCheck, XCircle } from "lucide-react";
import { toast } from "sonner";
import { useApprovalsStore } from "../../kernel/useApprovalsStore";
import { useWindowManagerStore } from "../../kernel/useWindowManagerStore";
import { ApprovalCard } from "../../companion/genui/ApprovalCard";

type QueueFilter = "awaiting_approval" | "executed" | "rejected" | "all";

export function ApprovalCenterApp() {
  const { actions, auditLogs, approveAction, rejectAction } = useApprovalsStore();
  const openApp = useWindowManagerStore((s) => s.openApp);

  const [filter, setFilter] = useState<QueueFilter>("awaiting_approval");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const pendingActions = useMemo(
    () => actions.filter((a) => a.status === "awaiting_approval"),
    [actions],
  );
  const executedCount = useMemo(
    () => actions.filter((a) => a.status === "executed").length,
    [actions],
  );
  const rejectedCount = useMemo(
    () => actions.filter((a) => a.status === "rejected").length,
    [actions],
  );

  const filteredActions = useMemo(() => {
    if (filter === "all") return actions;
    return actions.filter((a) => a.status === filter);
  }, [actions, filter]);

  const validSelected = useMemo(
    () => selectedIds.filter((id) => pendingActions.some((p) => p.id === id)),
    [selectedIds, pendingActions],
  );

  const allPendingSelected =
    pendingActions.length > 0 && validSelected.length === pendingActions.length;

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleSelectAllPending = () => {
    if (allPendingSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(pendingActions.map((a) => a.id));
    }
  };

  const handleBatchApprove = () => {
    if (validSelected.length === 0) return;
    validSelected.forEach((id) => approveAction(id));
    toast.success(`Approved ${validSelected.length} pending action(s).`);
    setSelectedIds([]);
  };

  const handleBatchReject = () => {
    if (validSelected.length === 0) return;
    validSelected.forEach((id) => rejectAction(id, "Batch rejected from Approval Center"));
    toast.info(`Rejected ${validSelected.length} pending action(s).`);
    setSelectedIds([]);
  };

  return (
    <div className="p-4 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-semibold">Approval Center</h2>
          <p
            className="text-[11px]"
            style={{ color: "var(--kore-text-secondary)" }}
          >
            Human-in-the-loop gate: mutating tools never write directly without explicit confirmation.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => openApp("system-activity-monitor")}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap cursor-pointer"
            style={{
              background: "var(--kore-surface-2)",
              border: "1px solid var(--kore-border)",
              color: "var(--kore-text-secondary)",
            }}
          >
            <Activity size={12} />
            <span>Activity Monitor</span>
          </button>
          <div className="flex items-center gap-1.5">
            <span
              className="kore-tabular text-[11px] font-semibold"
              style={{
                color:
                  pendingActions.length > 0
                    ? "var(--kore-warning)"
                    : "var(--kore-success)",
              }}
            >
              {pendingActions.length} pending
            </span>
            <ShieldCheck
              size={17}
              style={{
                color:
                  pendingActions.length > 0
                    ? "var(--kore-warning)"
                    : "var(--kore-success)",
              }}
            />
          </div>
        </div>
      </div>

      {/* Filter Tabs & Batch Actions Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="inline-flex items-center gap-1 rounded-lg p-1"
          style={{
            background: "var(--kore-surface-2)",
            border: "1px solid var(--kore-border)",
          }}
        >
          {(
            [
              { id: "awaiting_approval", label: "Pending", count: pendingActions.length },
              { id: "executed", label: "Executed", count: executedCount },
              { id: "rejected", label: "Rejected", count: rejectedCount },
              { id: "all", label: "All", count: actions.length },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors"
                style={{
                  background: active ? "var(--kore-accent)" : "transparent",
                  color: active ? "#FFFFFF" : "var(--kore-text-secondary)",
                }}
              >
                <span>{tab.label}</span>
                <span className="kore-tabular opacity-80">{tab.count}</span>
              </button>
            );
          })}
        </div>

        {pendingActions.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={allPendingSelected}
                onChange={toggleSelectAllPending}
                className="cursor-pointer"
              />
              <span style={{ color: "var(--kore-text-secondary)" }}>
                Select all pending ({validSelected.length}/{pendingActions.length})
              </span>
            </label>
            <button
              type="button"
              disabled={validSelected.length === 0}
              onClick={handleBatchApprove}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-white whitespace-nowrap cursor-pointer disabled:opacity-40"
              style={{ background: "var(--kore-success)" }}
            >
              <CheckCheck size={12} />
              <span>Batch Approve ({validSelected.length})</span>
            </button>
            <button
              type="button"
              disabled={validSelected.length === 0}
              onClick={handleBatchReject}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap cursor-pointer disabled:opacity-40"
              style={{
                background: "rgba(255,69,58,0.14)",
                color: "var(--kore-danger)",
              }}
            >
              <XCircle size={12} />
              <span>Batch Reject</span>
            </button>
          </div>
        )}
      </div>

      {/* Queue List */}
      {filteredActions.length === 0 ? (
        <div
          className="rounded-xl px-4 py-8 text-center text-[12px]"
          style={{
            background: "var(--kore-surface-1)",
            border: "1px solid var(--kore-border)",
            color: "var(--kore-text-secondary)",
          }}
        >
          No actions in this queue. Trigger a write tool in Companion Chat or Quick Finance Lite to inspect a proposal here.
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredActions.map((action) => {
            const isPending = action.status === "awaiting_approval";
            const checked = validSelected.includes(action.id);
            return (
              <div key={action.id} className="flex items-start gap-2.5">
                {isPending && (
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleSelect(action.id)}
                    aria-label={`Select ${action.humanSummary}`}
                    className="mt-3.5 cursor-pointer shrink-0"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <ApprovalCard action={action} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Recent Audit Log Summary */}
      <div className="space-y-2 pt-2" style={{ borderTop: "1px solid var(--kore-border)" }}>
        <div className="flex items-center justify-between">
          <h3
            className="text-[12px] font-semibold"
            style={{ color: "var(--kore-text-secondary)" }}
          >
            Recent Immutable Audit Events ({auditLogs.length})
          </h3>
          <button
            type="button"
            onClick={() => openApp("system-activity-monitor")}
            className="text-[11px] cursor-pointer hover:underline"
            style={{ color: "var(--kore-accent)" }}
          >
            Open Full Timeline
          </button>
        </div>
        <div className="space-y-1">
          {auditLogs.slice(0, 5).map((log) => (
            <div
              key={log.id}
              className="flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-[11px]"
              style={{
                background: "var(--kore-surface-1)",
                border: "1px solid var(--kore-border)",
              }}
            >
              <div className="min-w-0 truncate">
                <span
                  className="kore-mono mr-2 font-medium"
                  style={{ color: "var(--kore-accent)" }}
                >
                  {log.toolName}
                </span>
                <span style={{ color: "var(--kore-text-secondary)" }}>
                  {log.summary}
                </span>
              </div>
              <span
                className="kore-tabular text-[10px] shrink-0 capitalize"
                style={{
                  color:
                    log.status === "executed"
                      ? "var(--kore-success)"
                      : log.status === "rejected"
                        ? "var(--kore-danger)"
                        : "var(--kore-text-muted)",
                }}
              >
                {log.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
