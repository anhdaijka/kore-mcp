import { CheckCircle2, XCircle, ShieldCheck } from "lucide-react";
import { useApprovalsStore } from "../../kernel/useApprovalsStore";

export function ApprovalCenterApp() {
  const { actions, auditLogs, approveAction, rejectAction } = useApprovalsStore();

  return (
    <div className="p-4 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[15px] font-semibold">Approval Center</h2>
          <p className="text-[11px]" style={{ color: "var(--kore-text-secondary)" }}>
            Human-in-the-loop gate: mutating tools never write directly without confirmation.
          </p>
        </div>
        <ShieldCheck size={18} style={{ color: "var(--kore-warning)" }} />
      </div>

      <div className="space-y-2.5">
        {actions.map((action) => (
          <div
            key={action.id}
            className="rounded-xl p-3.5 space-y-2"
            style={{
              background: "var(--kore-surface-1)",
              border:
                action.status === "awaiting_approval"
                  ? "1px solid var(--kore-warning)"
                  : "1px solid var(--kore-border)",
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="kore-mono text-[11px] font-semibold" style={{ color: "var(--kore-accent)" }}>
                  {action.toolName}
                </span>
                <span className="text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
                  via {action.sourceChannel}
                </span>
              </div>
              <span
                className="rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase"
                style={{
                  background:
                    action.status === "awaiting_approval"
                      ? "rgba(255,159,10,0.18)"
                      : action.status === "executed"
                        ? "rgba(48,209,88,0.18)"
                        : "var(--kore-surface-2)",
                  color:
                    action.status === "awaiting_approval"
                      ? "var(--kore-warning)"
                      : action.status === "executed"
                        ? "var(--kore-success)"
                        : "var(--kore-text-muted)",
                }}
              >
                {action.status}
              </span>
            </div>

            <div className="text-[13px] font-medium">{action.humanSummary}</div>

            <pre
              className="kore-mono overflow-x-auto rounded-lg p-2.5 text-[10px]"
              style={{ background: "var(--kore-surface-2)", color: "var(--kore-text-secondary)" }}
            >
              {JSON.stringify(action.diffPreview, null, 2)}
            </pre>

            {action.status === "awaiting_approval" && (
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => approveAction(action.id)}
                  className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-medium text-white cursor-pointer"
                  style={{ background: "var(--kore-accent)" }}
                >
                  <CheckCircle2 size={13} /> Approve & Execute
                </button>
                <button
                  type="button"
                  onClick={() => rejectAction(action.id)}
                  className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-medium cursor-pointer"
                  style={{ background: "var(--kore-surface-2)", color: "var(--kore-text-secondary)" }}
                >
                  <XCircle size={13} /> Reject
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Audit Log */}
      <div className="space-y-2">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--kore-text-muted)" }}>
          Immutable Audit Log ({auditLogs.length})
        </h3>
        <div className="space-y-1">
          {auditLogs.map((log) => (
            <div
              key={log.id}
              className="flex items-center justify-between rounded-lg px-3 py-1.5 text-[11px]"
              style={{ background: "var(--kore-surface-1)" }}
            >
              <div className="min-w-0 truncate">
                <span className="kore-mono mr-2" style={{ color: "var(--kore-accent)" }}>{log.toolName}</span>
                <span style={{ color: "var(--kore-text-secondary)" }}>{log.summary}</span>
              </div>
              <span className="uppercase text-[9px] shrink-0 ml-2" style={{ color: "var(--kore-text-muted)" }}>
                {log.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
