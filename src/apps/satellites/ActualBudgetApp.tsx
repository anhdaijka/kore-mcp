import Decimal from "decimal.js";
import { Plus } from "lucide-react";
import { actualAdapter } from "../../lib/connectors/actual";
import { useSatelliteQuery } from "../../lib/query/useSatelliteQuery";
import { useConnectorMode } from "../../kernel/useConnectorMode";
import { useApprovalsStore } from "../../kernel/useApprovalsStore";
import { formatMoney } from "../../lib/utils/finance";
import { SatelliteHeader } from "./SatelliteHeader";

export function ActualBudgetApp() {
  const endpoint = useConnectorMode((s) => s.getEndpoint("actual"));
  const proposeAction = useApprovalsStore((s) => s.proposeAction);
  const {
    data: snapshot,
    source,
    warning,
    isFetching,
    refetch,
  } = useSatelliteQuery(actualAdapter, "actual");

  const handleProposeTx = () => {
    proposeAction({
      toolName: "actual__propose_tx",
      targetAppId: "sat-actual-budget",
      sourceChannel: "satellite",
      humanSummary: "Log -145,000 VND lunch at Pho 24 under Dining Out",
      payload: { account: "VCB Main", payee: "Pho 24", amount: "-145000", category: "Dining Out" },
      diffPreview: {
        before: { envelope: "Dining Out", remaining: "1450000" },
        after: { envelope: "Dining Out", remaining: "1305000" },
      },
    });
  };

  return (
    <div className="flex h-full flex-col">
      <SatelliteHeader
        title="Actual Budget"
        subtitle={`Envelope budgeting · ${snapshot?.month ?? "—"} · exact decimal math`}
        mode={source}
        originalAppUrl={endpoint || "http://localhost:5006"}
        onRefresh={() => void refetch()}
        isFetching={isFetching}
        warning={warning}
      />

      {snapshot && (
        <div className="p-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl p-3" style={{ background: "var(--kore-surface-2)" }}>
              <div className="text-[11px]" style={{ color: "var(--kore-text-secondary)" }}>
                Total Cash Balance
              </div>
              <div className="kore-tabular mt-1 text-[18px] font-semibold">
                {formatMoney(snapshot.cashBalance, snapshot.currency)}
              </div>
            </div>
            <div className="rounded-xl p-3" style={{ background: "var(--kore-surface-2)" }}>
              <div className="text-[11px]" style={{ color: "var(--kore-text-secondary)" }}>
                Active Envelopes
              </div>
              <div className="kore-tabular mt-1 text-[18px] font-semibold">
                {snapshot.envelopes.length}
              </div>
            </div>
            <div className="rounded-xl p-3 flex items-center justify-between" style={{ background: "var(--kore-surface-2)" }}>
              <div>
                <div className="text-[11px]" style={{ color: "var(--kore-text-secondary)" }}>
                  Approval Gate
                </div>
                <div className="mt-0.5 text-[12px] font-medium">Propose Tx</div>
              </div>
              <button
                type="button"
                onClick={handleProposeTx}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-white cursor-pointer"
                style={{ background: "var(--kore-accent)" }}
              >
                <Plus size={12} /> Propose
              </button>
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-wider" style={{ color: "var(--kore-text-muted)" }}>
              Envelopes
            </h3>
            <div className="space-y-2">
              {snapshot.envelopes.map((env) => {
                const budgeted = new Decimal(env.budgeted);
                const spentAbs = new Decimal(env.spent).abs();
                const remaining = budgeted.minus(spentAbs);
                const pct = Math.min(100, spentAbs.dividedBy(budgeted).times(100).toNumber());
                return (
                  <div
                    key={env.id}
                    className="rounded-xl p-3"
                    style={{ background: "var(--kore-surface-1)", border: "1px solid var(--kore-border)" }}
                  >
                    <div className="flex items-center justify-between text-[12px]">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{env.category}</span>
                        {env.carryover && (
                          <span
                            className="rounded px-1.5 py-0.5 text-[9px]"
                            style={{ background: "var(--kore-surface-2)", color: "var(--kore-text-muted)" }}
                          >
                            Rollover
                          </span>
                        )}
                      </div>
                      <span className="kore-tabular font-semibold" style={{ color: "var(--kore-success)" }}>
                        {formatMoney(remaining.toString(), snapshot.currency)} left
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full" style={{ background: "var(--kore-surface-2)" }}>
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          background: pct > 90 ? "var(--kore-warning)" : "var(--kore-accent)",
                        }}
                      />
                    </div>
                    <div className="kore-tabular mt-1 flex justify-between text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
                      <span>Spent: {formatMoney(spentAbs.toString(), snapshot.currency)}</span>
                      <span>Budget: {formatMoney(env.budgeted, snapshot.currency)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-wider" style={{ color: "var(--kore-text-muted)" }}>
              Recent Transactions
            </h3>
            <div
              className="overflow-hidden rounded-xl"
              style={{ border: "1px solid var(--kore-border)" }}
            >
              {snapshot.transactions.map((tx, idx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between px-3 py-2 text-[12px]"
                  style={{
                    borderTop: idx > 0 ? "1px solid var(--kore-border)" : undefined,
                    background: "var(--kore-surface-1)",
                  }}
                >
                  <div>
                    <div className="font-medium">{tx.payee}</div>
                    <div className="text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
                      {tx.date} · {tx.account} · {tx.category}
                    </div>
                  </div>
                  <span
                    className="kore-tabular font-semibold"
                    style={{
                      color: new Decimal(tx.amount).isPositive()
                        ? "var(--kore-success)"
                        : "var(--kore-text-primary)",
                    }}
                  >
                    {formatMoney(tx.amount, snapshot.currency)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
