import { useMemo, useState } from "react";
import Decimal from "decimal.js";
import { Plus, Search } from "lucide-react";
import { actualAdapter } from "../../lib/connectors/actual";
import { useSatelliteQuery } from "../../lib/query/useSatelliteQuery";
import { useConnectorMode } from "../../kernel/useConnectorMode";
import { useApprovalsStore } from "../../kernel/useApprovalsStore";
import { formatMoney } from "../../lib/utils/finance";
import { SatelliteWindowShell } from "./SatelliteWindowShell";

export function ActualBudgetApp() {
  const endpoint = useConnectorMode((s) => s.getEndpoint("actual"));
  const proposeAction = useApprovalsStore((s) => s.proposeAction);
  const { data: snapshot, status, asOf, warning, isFetching, refetch } = useSatelliteQuery(
    actualAdapter,
    "actual",
  );

  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [queuedFeedback, setQueuedFeedback] = useState<string | null>(null);

  const categories = useMemo(() => {
    const set = new Set<string>(["All"]);
    snapshot?.transactions.forEach((tx) => set.add(tx.category));
    return Array.from(set);
  }, [snapshot]);

  const filteredTransactions = useMemo(() => {
    const txs = snapshot?.transactions ?? [];
    const q = query.trim().toLowerCase();
    return txs.filter((tx) => {
      const catOk = categoryFilter === "All" || tx.category === categoryFilter;
      if (!catOk) return false;
      if (!q) return true;
      return (
        tx.payee.toLowerCase().includes(q) ||
        tx.account.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q) ||
        tx.date.includes(q)
      );
    });
  }, [snapshot, query, categoryFilter]);

  const netCashflow = useMemo(() => {
    if (!snapshot) return "0";
    return new Decimal(snapshot.monthlyIncome).minus(new Decimal(snapshot.monthlySpent)).toString();
  }, [snapshot]);

  const handleProposeTx = () => {
    proposeAction({
      toolName: "actual__propose_tx",
      targetAppId: "sat-actual-budget",
      sourceChannel: "satellite",
      humanSummary: "Log -145,000 VND lunch at Pho 24 under Dining Out",
      payload: {
        account: "VCB Main",
        payee: "Pho 24",
        amount: "-145000",
        category: "Dining Out",
      },
      diffPreview: {
        before: { envelope: "Dining Out", remaining: "1450000" },
        after: { envelope: "Dining Out", remaining: "1305000" },
      },
    });
    setQueuedFeedback("Queued in Approval Center");
    window.setTimeout(() => setQueuedFeedback(null), 2600);
  };

  return (
    <SatelliteWindowShell
      icon="wallet"
      accentColor="#30D158"
      title="Actual Budget"
      subtitle={`Envelope budgeting · ${snapshot?.month ?? "—"} · exact decimal math`}
      status={status}
      asOf={asOf}
      originalAppUrl={endpoint || "http://localhost:5006"}
      onRefresh={() => void refetch()}
      isFetching={isFetching}
      warning={warning}
    >
      <div className="p-4 space-y-5">
        {/* Cashflow KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div
            className="rounded-xl p-3.5"
            style={{ background: "var(--kore-surface-2)", border: "1px solid var(--kore-border)" }}
          >
            <div className="text-[11px] font-medium" style={{ color: "var(--kore-text-secondary)" }}>
              Total Cash Balance
            </div>
            <div className="kore-tabular text-[19px] font-semibold mt-1">
              {snapshot ? formatMoney(snapshot.cashBalance, snapshot.currency) : "—"}
            </div>
          </div>

          <div
            className="rounded-xl p-3.5"
            style={{ background: "var(--kore-surface-2)", border: "1px solid var(--kore-border)" }}
          >
            <div className="text-[11px] font-medium" style={{ color: "var(--kore-text-secondary)" }}>
              Monthly Income
            </div>
            <div className="kore-tabular text-[19px] font-semibold mt-1" style={{ color: "var(--kore-success)" }}>
              +{snapshot ? formatMoney(snapshot.monthlyIncome, snapshot.currency) : "—"}
            </div>
          </div>

          <div
            className="rounded-xl p-3.5"
            style={{ background: "var(--kore-surface-2)", border: "1px solid var(--kore-border)" }}
          >
            <div className="text-[11px] font-medium" style={{ color: "var(--kore-text-secondary)" }}>
              Monthly Spent
            </div>
            <div className="kore-tabular text-[19px] font-semibold mt-1" style={{ color: "var(--kore-warning)" }}>
              -{snapshot ? formatMoney(snapshot.monthlySpent, snapshot.currency) : "—"}
            </div>
          </div>

          <div
            className="rounded-xl p-3.5 flex flex-col justify-between"
            style={{ background: "var(--kore-surface-2)", border: "1px solid var(--kore-border)" }}
          >
            <div className="text-[11px] font-medium" style={{ color: "var(--kore-text-secondary)" }}>
              Net Cashflow
            </div>
            <div className="flex items-center justify-between gap-2 mt-1">
              <span
                className="kore-tabular text-[17px] font-semibold"
                style={{
                  color: new Decimal(netCashflow).gte(0)
                    ? "var(--kore-success)"
                    : "var(--kore-danger)",
                }}
              >
                {snapshot ? formatMoney(netCashflow, snapshot.currency) : "—"}
              </span>
              <button
                type="button"
                onClick={handleProposeTx}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-white hover:opacity-90 active:scale-95 transition-transform cursor-pointer shrink-0"
                style={{ background: "var(--kore-accent)" }}
              >
                <Plus size={12} />
                <span>Propose Tx</span>
              </button>
            </div>
            {queuedFeedback && (
              <span className="text-[10px] mt-1" style={{ color: "var(--kore-success)" }}>
                {queuedFeedback}
              </span>
            )}
          </div>
        </div>

        {/* Envelope Progress Bars */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-[12px] font-semibold" style={{ color: "var(--kore-text-secondary)" }}>
              Envelopes ({snapshot?.month ?? "—"})
            </h3>
            <span className="text-[11px]" style={{ color: "var(--kore-text-muted)" }}>
              Zero-based carryover rules active
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {snapshot?.envelopes.map((env) => {
              const budgeted = new Decimal(env.budgeted);
              const spentAbs = new Decimal(env.spent).abs();
              const remaining = budgeted.minus(spentAbs);
              const pct = budgeted.gt(0)
                ? Math.min(100, spentAbs.dividedBy(budgeted).times(100).toNumber())
                : 0;
              return (
                <div
                  key={env.id}
                  className="rounded-xl p-3 space-y-2"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                  }}
                >
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-medium">{env.category}</span>
                    <span
                      className="kore-tabular text-[11px] font-medium"
                      style={{
                        color: remaining.lt(0) ? "var(--kore-danger)" : "var(--kore-text-secondary)",
                      }}
                    >
                      {formatMoney(remaining.toString(), snapshot.currency)} left
                    </span>
                  </div>
                  <div
                    className="h-1.5 rounded-full overflow-hidden"
                    style={{ background: "var(--kore-surface-3)" }}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${pct}%`,
                        background:
                          pct > 92
                            ? "var(--kore-danger)"
                            : pct > 80
                              ? "var(--kore-warning)"
                              : "var(--kore-success)",
                      }}
                    />
                  </div>
                  <div
                    className="kore-tabular flex items-center justify-between text-[10px]"
                    style={{ color: "var(--kore-text-muted)" }}
                  >
                    <span>
                      Spent {formatMoney(spentAbs.toString(), snapshot.currency)} /{" "}
                      {formatMoney(budgeted.toString(), snapshot.currency)}
                    </span>
                    <span>{env.carryover ? "Carryover On" : "Monthly Reset"}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Searchable & Filterable Transactions Table */}
        <section className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[12px] font-semibold" style={{ color: "var(--kore-text-secondary)" }}>
              Transactions ({filteredTransactions.length})
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <div
                className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                }}
              >
                <Search size={12} style={{ color: "var(--kore-text-muted)" }} />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search payee, account..."
                  className="bg-transparent text-[11px] outline-none w-36"
                  style={{ color: "var(--kore-text-primary)" }}
                />
              </div>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter transactions by category"
                className="rounded-lg px-2.5 py-1.5 text-[11px] outline-none cursor-pointer"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                  color: "var(--kore-text-primary)",
                }}
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div
            className="rounded-xl overflow-hidden"
            style={{
              background: "var(--kore-surface-2)",
              border: "1px solid var(--kore-border)",
            }}
          >
            <table className="w-full text-left text-[12px]">
              <thead style={{ borderBottom: "1px solid var(--kore-border)" }}>
                <tr style={{ color: "var(--kore-text-secondary)" }}>
                  <th className="px-3 py-2 font-medium">Date</th>
                  <th className="px-3 py-2 font-medium">Payee</th>
                  <th className="px-3 py-2 font-medium">Account</th>
                  <th className="px-3 py-2 font-medium">Category</th>
                  <th className="px-3 py-2 font-medium text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-3 py-6 text-center text-[11px]"
                      style={{ color: "var(--kore-text-muted)" }}
                    >
                      No transactions match your filter.
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((tx) => {
                    const isPositive = new Decimal(tx.amount).gt(0);
                    return (
                      <tr key={tx.id} style={{ borderTop: "1px solid var(--kore-border)" }}>
                        <td
                          className="kore-tabular px-3 py-2 text-[11px]"
                          style={{ color: "var(--kore-text-secondary)" }}
                        >
                          {tx.date}
                        </td>
                        <td className="px-3 py-2 font-medium">{tx.payee}</td>
                        <td
                          className="px-3 py-2 text-[11px]"
                          style={{ color: "var(--kore-text-secondary)" }}
                        >
                          {tx.account}
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className="rounded-md px-1.5 py-0.5 text-[10px]"
                            style={{ background: "var(--kore-surface-3)" }}
                          >
                            {tx.category}
                          </span>
                        </td>
                        <td
                          className="kore-tabular px-3 py-2 text-right font-medium"
                          style={{
                            color: isPositive
                              ? "var(--kore-success)"
                              : "var(--kore-text-primary)",
                          }}
                        >
                          {isPositive ? "+" : ""}
                          {formatMoney(tx.amount, snapshot?.currency ?? "VND")}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </SatelliteWindowShell>
  );
}
