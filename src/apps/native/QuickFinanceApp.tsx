import { useMemo, useState } from "react";
import Decimal from "decimal.js";
import {
  ArrowRight,
  CalendarClock,
  Plus,
  Send,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import {
  calculateExactGroupSettlements,
  formatMoney,
  monthlyNormalizedAmount,
  sumExact,
} from "../../lib/utils/finance";
import { useApprovalsStore } from "../../kernel/useApprovalsStore";
import { useKoreRepository } from "../../lib/repositories/useKoreRepository";
import { useWindowManagerStore } from "../../kernel/useWindowManagerStore";
import type {
  FinanceLiteTx,
  GroupExpenseItem,
  SubscriptionItem,
} from "../../lib/repositories/types";

type FinanceTab = "ledger" | "subscriptions" | "splits";

const TODAY_ISO = "2026-12-26";

function daysUntilRenewal(isoDate: string): number {
  const target = new Date(`${isoDate}T00:00:00Z`).getTime();
  const today = new Date(`${TODAY_ISO}T00:00:00Z`).getTime();
  return Math.ceil((target - today) / 86_400_000);
}

export function QuickFinanceApp() {
  const activeWorkspace = useWindowManagerStore((s) => s.activeWorkspace);
  const proposeAction = useApprovalsStore((s) => s.proposeAction);

  const financeTxs = useKoreRepository((s) => s.financeTxs);
  const subscriptions = useKoreRepository((s) => s.subscriptions);
  const groupExpenses = useKoreRepository((s) => s.groupExpenses);
  const workspaces = useKoreRepository((s) => s.workspaces);
  const setDomain = useKoreRepository((s) => s.setDomain);

  const [tab, setTab] = useState<FinanceTab>("ledger");

  // Ledger form
  const [kind, setKind] = useState<"expense" | "income">("expense");
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Dining Out");

  // Subscription form
  const [subName, setSubName] = useState("");
  const [subAmount, setSubAmount] = useState("");
  const [subCycle, setSubCycle] = useState<"monthly" | "yearly">("monthly");
  const [subDate, setSubDate] = useState("2027-01-15");

  // Group split form
  const [grpTitle, setGrpTitle] = useState("");
  const [grpPaidBy, setGrpPaidBy] = useState("Minh");
  const [grpAmount, setGrpAmount] = useState("");
  const [grpMembersRaw, setGrpMembersRaw] = useState("Minh, Linh, Nam");

  const currency = workspaces[activeWorkspace]?.currency || "VND";

  const wsTxs = useMemo(
    () => financeTxs.filter((t) => t.workspaceId === activeWorkspace),
    [financeTxs, activeWorkspace],
  );
  const wsSubs = useMemo(
    () => subscriptions.filter((s) => s.workspaceId === activeWorkspace),
    [subscriptions, activeWorkspace],
  );

  // Show shared group expenses even when browsing from personal so user can test splits effortlessly
  const activeGroupExpenses = useMemo(() => {
    const scoped = groupExpenses.filter((g) => g.workspaceId === activeWorkspace);
    return scoped.length > 0 ? scoped : groupExpenses;
  }, [groupExpenses, activeWorkspace]);

  const totalIncome = useMemo(
    () => sumExact(wsTxs.filter((t) => t.kind === "income").map((t) => t.amount)),
    [wsTxs],
  );
  const totalExpense = useMemo(
    () => sumExact(wsTxs.filter((t) => t.kind === "expense").map((t) => t.amount)),
    [wsTxs],
  );
  const netCashflow = useMemo(
    () => new Decimal(totalIncome).minus(new Decimal(totalExpense)).toString(),
    [totalIncome, totalExpense],
  );

  const monthlySubBurn = useMemo(
    () =>
      sumExact(
        wsSubs
          .filter((s) => s.active)
          .map((s) => monthlyNormalizedAmount(s.amount, s.billingCycle, 0)),
      ),
    [wsSubs],
  );

  const settlement = useMemo(
    () =>
      calculateExactGroupSettlements(
        activeGroupExpenses.map((g) => ({
          paidBy: g.paidBy,
          amount: g.amount,
          participants: g.participants,
        })),
        0,
      ),
    [activeGroupExpenses],
  );

  const createTx = (alsoPropose: boolean) => {
    const cleanLabel = label.trim();
    const cleanAmount = amount.trim();
    if (!cleanLabel || !/^\d+(\.\d+)?$/.test(cleanAmount)) {
      toast.error("Enter a description and valid decimal amount.");
      return;
    }
    const created: FinanceLiteTx = {
      id: `lt-${Date.now()}`,
      workspaceId: activeWorkspace,
      kind,
      label: cleanLabel,
      amount: cleanAmount,
      currency,
      category: kind === "income" ? "Income" : category,
      account: "VCB Main",
      date: TODAY_ISO,
    };
    setDomain("financeTxs", (prev) => [created, ...prev]);

    if (alsoPropose) {
      proposeAction({
        toolName: "fin_lite__propose_tx",
        targetAppId: "native-quick-finance",
        sourceChannel: "satellite",
        humanSummary: `Record ${kind} ${formatMoney(created.amount, currency)} for ${created.label}`,
        payload: { ...created },
        diffPreview: { before: null, after: { ...created } },
      });
      toast.success("Saved to local ledger & sent proposal to Approval Center.");
    } else {
      toast.success("Saved exact transaction to IndexedDB ledger.");
    }
    setLabel("");
    setAmount("");
  };

  const proposeExistingTx = (tx: FinanceLiteTx) => {
    proposeAction({
      toolName: "fin_lite__propose_tx",
      targetAppId: "native-quick-finance",
      sourceChannel: "satellite",
      humanSummary: `Sync ${tx.kind} ${formatMoney(tx.amount, tx.currency)} (${tx.label}) to satellite ledger`,
      payload: { ...tx },
      diffPreview: { before: null, after: { ...tx } },
    });
    toast.success("Queued transaction in Approval Center.");
  };

  const handleAddSub = () => {
    if (!subName.trim() || !/^\d+(\.\d+)?$/.test(subAmount.trim())) return;
    const created: SubscriptionItem = {
      id: `sub-${Date.now()}`,
      workspaceId: activeWorkspace,
      name: subName.trim(),
      amount: subAmount.trim(),
      currency,
      billingCycle: subCycle,
      nextRenewalDate: subDate,
      active: true,
    };
    setDomain("subscriptions", (prev) => [created, ...prev]);
    setSubName("");
    setSubAmount("");
    toast.success("Added subscription to renewal radar.");
  };

  const handleAddGroupExpense = () => {
    if (!grpTitle.trim() || !/^\d+(\.\d+)?$/.test(grpAmount.trim())) return;
    const participants = grpMembersRaw
      .split(",")
      .map((m) => m.trim())
      .filter(Boolean);
    if (participants.length === 0) return;

    const created: GroupExpenseItem = {
      id: `grp-${Date.now()}`,
      workspaceId: activeWorkspace,
      title: grpTitle.trim(),
      paidBy: grpPaidBy.trim() || participants[0],
      amount: grpAmount.trim(),
      currency,
      participants,
      date: TODAY_ISO,
    };
    setDomain("groupExpenses", (prev) => [created, ...prev]);
    setGrpTitle("");
    setGrpAmount("");
    toast.success("Added shared bill & updated exact settlement matrix.");
  };

  const handleProposeSettlement = () => {
    if (settlement.transfers.length === 0) return;
    const summary = settlement.transfers
      .map((t) => `${t.from} → ${t.to}: ${formatMoney(t.amount, currency)}`)
      .join(" | ");
    proposeAction({
      toolName: "fin_lite__propose_settlement",
      targetAppId: "native-quick-finance",
      sourceChannel: "satellite",
      humanSummary: `Settle shared group bills (${summary})`,
      payload: {
        workspace: activeWorkspace,
        currency,
        totalSpent: settlement.totalSpent,
        transfers: settlement.transfers,
      },
      diffPreview: {
        before: settlement.balances,
        after: { settled: true, transfers: settlement.transfers },
      },
    });
    toast.success("Sent simplified group settlement plan to Approval Center.");
  };

  return (
    <div className="p-4 space-y-4">
      {/* Header + Segmented Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-semibold">Quick Finance Lite (decimal.js)</h2>
          <p className="text-[11px]" style={{ color: "var(--kore-text-secondary)" }}>
            Exact decimal cashflow, renewal radar & zero-drift Shared Workspace splits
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
              { id: "ledger", label: "Cashflow Ledger" },
              { id: "subscriptions", label: `Subscriptions (${wsSubs.length})` },
              { id: "splits", label: "Group Split" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className="rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap cursor-pointer"
              style={{
                background: tab === item.id ? "var(--kore-accent)" : "transparent",
                color: tab === item.id ? "#FFFFFF" : "var(--kore-text-secondary)",
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: CASHFLOW LEDGER */}
      {tab === "ledger" && (
        <div className="space-y-3.5">
          {/* Exact KPI Summary */}
          <div className="grid grid-cols-3 gap-2.5">
            {[
              { label: "Income", value: formatMoney(totalIncome, currency), color: "var(--kore-success)" },
              { label: "Expenses", value: formatMoney(totalExpense, currency), color: "var(--kore-danger)" },
              { label: "Net Cashflow", value: formatMoney(netCashflow, currency), color: "var(--kore-accent)" },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-xl p-3"
                style={{
                  background: "var(--kore-surface-1)",
                  border: "1px solid var(--kore-border)",
                }}
              >
                <div className="text-[11px]" style={{ color: "var(--kore-text-muted)" }}>
                  {kpi.label}
                </div>
                <div
                  className="kore-tabular mt-0.5 text-[15px] font-semibold"
                  style={{ color: kpi.color }}
                >
                  {kpi.value}
                </div>
              </div>
            ))}
          </div>

          {/* Entry Form */}
          <div
            className="rounded-xl p-3 space-y-2"
            style={{
              background: "var(--kore-surface-1)",
              border: "1px solid var(--kore-border)",
            }}
          >
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as "expense" | "income")}
                className="rounded-lg px-2.5 py-1.5 text-[12px] outline-none"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                  color: "var(--kore-text-primary)",
                }}
              >
                <option value="expense">Expense (-)</option>
                <option value="income">Income (+)</option>
              </select>
              <input
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Description (e.g. Specialty Coffee)"
                className="rounded-lg px-2.5 py-1.5 text-[12px] outline-none"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                }}
              />
              <input
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
                placeholder={`Exact amount (${currency})`}
                className="kore-tabular rounded-lg px-2.5 py-1.5 text-[12px] outline-none"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                }}
              />
              <input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Category"
                className="rounded-lg px-2.5 py-1.5 text-[12px] outline-none"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                }}
              />
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => createTx(false)}
                className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-medium text-white whitespace-nowrap cursor-pointer"
                style={{ background: "var(--kore-accent)" }}
              >
                <Plus size={12} /> Save to Local Ledger
              </button>
              <button
                type="button"
                onClick={() => createTx(true)}
                className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-medium whitespace-nowrap cursor-pointer"
                style={{
                  background: "var(--kore-accent-soft)",
                  color: "var(--kore-accent)",
                }}
              >
                <Send size={11} /> Save & Propose Approval
              </button>
            </div>
          </div>

          {/* Transaction List */}
          <div
            className="rounded-xl overflow-hidden"
            style={{ border: "1px solid var(--kore-border)" }}
          >
            {wsTxs.map((t, idx) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-[12px]"
                style={{
                  borderTop: idx > 0 ? "1px solid var(--kore-border)" : undefined,
                  background: "var(--kore-surface-1)",
                }}
              >
                <div className="min-w-0">
                  <div className="font-medium truncate">{t.label}</div>
                  <div
                    className="kore-tabular text-[10px]"
                    style={{ color: "var(--kore-text-muted)" }}
                  >
                    {t.date} · {t.category} · {t.account}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className="kore-tabular font-semibold"
                    style={{
                      color:
                        t.kind === "income"
                          ? "var(--kore-success)"
                          : "var(--kore-text-primary)",
                    }}
                  >
                    {t.kind === "income" ? "+" : "-"}
                    {formatMoney(t.amount, t.currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => proposeExistingTx(t)}
                    title="Propose sync to Approval Center"
                    className="rounded-md px-2 py-1 text-[10px] font-medium cursor-pointer"
                    style={{
                      background: "var(--kore-surface-2)",
                      color: "var(--kore-accent)",
                    }}
                  >
                    Propose
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: SUBSCRIPTION RENEWAL RADAR */}
      {tab === "subscriptions" && (
        <div className="space-y-3.5">
          <div
            className="rounded-xl p-3 flex flex-wrap items-center justify-between gap-2"
            style={{
              background: "var(--kore-surface-1)",
              border: "1px solid var(--kore-border)",
            }}
          >
            <div>
              <div className="text-[11px]" style={{ color: "var(--kore-text-muted)" }}>
                Normalized Monthly Burn (Exact Decimal)
              </div>
              <div className="kore-tabular text-[16px] font-semibold">
                {formatMoney(monthlySubBurn, currency)} / month
              </div>
            </div>
            <span className="kore-tabular text-[11px]" style={{ color: "var(--kore-text-secondary)" }}>
              {wsSubs.filter((s) => s.active).length} active recurring items
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
            <input
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
              placeholder="Service name"
              className="sm:col-span-2 rounded-lg px-2.5 py-1.5 text-[12px] outline-none"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
              }}
            />
            <input
              value={subAmount}
              onChange={(e) => setSubAmount(e.target.value.replace(/[^\d.]/g, ""))}
              placeholder={`Amount (${currency})`}
              className="kore-tabular rounded-lg px-2.5 py-1.5 text-[12px] outline-none"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
              }}
            />
            <select
              value={subCycle}
              onChange={(e) => setSubCycle(e.target.value as "monthly" | "yearly")}
              className="rounded-lg px-2 py-1.5 text-[12px] outline-none"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
                color: "var(--kore-text-primary)",
              }}
            >
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
            <button
              type="button"
              onClick={handleAddSub}
              className="inline-flex items-center justify-center gap-1 rounded-lg px-3 py-1.5 text-[12px] font-medium text-white cursor-pointer"
              style={{ background: "var(--kore-accent)" }}
            >
              <Plus size={12} /> Add
            </button>
          </div>
          <div className="flex items-center gap-2 text-[11px]">
            <span style={{ color: "var(--kore-text-muted)" }}>Next renewal date:</span>
            <input
              type="date"
              value={subDate}
              onChange={(e) => setSubDate(e.target.value)}
              className="kore-tabular rounded-lg px-2 py-1 text-[11px] outline-none"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
              }}
            />
          </div>

          <div className="space-y-2">
            {wsSubs.map((sub) => {
              const days = daysUntilRenewal(sub.nextRenewalDate);
              return (
                <div
                  key={sub.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-3.5 py-3"
                  style={{
                    background: "var(--kore-surface-1)",
                    border: "1px solid var(--kore-border)",
                    opacity: sub.active ? 1 : 0.6,
                  }}
                >
                  <div>
                    <div className="text-[13px] font-semibold">{sub.name}</div>
                    <div
                      className="kore-tabular text-[11px]"
                      style={{ color: "var(--kore-text-muted)" }}
                    >
                      {sub.billingCycle} · Renews {sub.nextRenewalDate}
                    </div>
                  </div>
                  <div className="kore-tabular flex items-center gap-3">
                    <span
                      className="inline-flex items-center gap-1 text-[11px] font-medium"
                      style={{
                        color:
                          days <= 10 ? "var(--kore-warning)" : "var(--kore-text-secondary)",
                      }}
                    >
                      <CalendarClock size={12} />
                      {days > 0 ? `in ${days}d` : "Due"}
                    </span>
                    <span className="text-[12px] font-semibold">
                      {formatMoney(sub.amount, sub.currency)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDomain("subscriptions", (prev) =>
                          prev.map((item) =>
                            item.id === sub.id
                              ? { ...item, active: !item.active }
                              : item,
                          ),
                        )
                      }
                      className="rounded-md px-2 py-1 text-[10px] cursor-pointer"
                      style={{ background: "var(--kore-surface-2)" }}
                    >
                      {sub.active ? "Active" : "Paused"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: SHARED WORKSPACE GROUP SPLIT ("WHO OWES WHOM") */}
      {tab === "splits" && (
        <div className="space-y-4">
          {/* Add Shared Bill */}
          <div
            className="rounded-xl p-3 space-y-2"
            style={{
              background: "var(--kore-surface-1)",
              border: "1px solid var(--kore-border)",
            }}
          >
            <div className="flex items-center gap-1.5 text-[12px] font-semibold">
              <Users size={13} style={{ color: "var(--kore-accent)" }} />
              <span>Add Shared Group Expense</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input
                value={grpTitle}
                onChange={(e) => setGrpTitle(e.target.value)}
                placeholder="Bill description"
                className="rounded-lg px-2.5 py-1.5 text-[12px] outline-none"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                }}
              />
              <input
                value={grpPaidBy}
                onChange={(e) => setGrpPaidBy(e.target.value)}
                placeholder="Paid by (e.g. Minh)"
                className="rounded-lg px-2.5 py-1.5 text-[12px] outline-none"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                }}
              />
              <input
                value={grpAmount}
                onChange={(e) => setGrpAmount(e.target.value.replace(/[^\d.]/g, ""))}
                placeholder={`Exact amount (${currency})`}
                className="kore-tabular rounded-lg px-2.5 py-1.5 text-[12px] outline-none"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                }}
              />
              <button
                type="button"
                onClick={handleAddGroupExpense}
                className="inline-flex items-center justify-center gap-1 rounded-lg px-3 py-1.5 text-[12px] font-medium text-white cursor-pointer"
                style={{ background: "var(--kore-accent)" }}
              >
                <Plus size={12} /> Add Bill
              </button>
            </div>
            <input
              value={grpMembersRaw}
              onChange={(e) => setGrpMembersRaw(e.target.value)}
              placeholder="Participants comma-separated (e.g. Minh, Linh, Nam)"
              className="w-full rounded-lg px-2.5 py-1.5 text-[11px] outline-none"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
              }}
            />
          </div>

          {/* Simplified "Who Owes Whom" Settlement Matrix */}
          <div
            className="rounded-xl p-3.5 space-y-3"
            style={{
              background: "var(--kore-surface-2)",
              border: "1px solid var(--kore-border)",
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[13px] font-semibold">
                  Simplified “Who Owes Whom” Matrix
                </div>
                <div
                  className="kore-tabular text-[11px]"
                  style={{ color: "var(--kore-text-secondary)" }}
                >
                  Total Shared Pool: {formatMoney(settlement.totalSpent, currency)} · Zero rounding drift
                </div>
              </div>
              <button
                type="button"
                disabled={settlement.transfers.length === 0}
                onClick={handleProposeSettlement}
                className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-medium text-white whitespace-nowrap cursor-pointer disabled:opacity-40"
                style={{ background: "var(--kore-accent)" }}
              >
                <Send size={11} /> Propose Settlement
              </button>
            </div>

            {/* Member Net Balances */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {Object.entries(settlement.balances).map(([member, bal]) => {
                const d = new Decimal(bal);
                return (
                  <div
                    key={member}
                    className="rounded-lg px-3 py-2 flex items-center justify-between text-[12px]"
                    style={{ background: "var(--kore-surface-1)" }}
                  >
                    <span className="font-medium">{member}</span>
                    <span
                      className="kore-tabular font-semibold"
                      style={{
                        color: d.gt(0)
                          ? "var(--kore-success)"
                          : d.lt(0)
                            ? "var(--kore-danger)"
                            : "var(--kore-text-muted)",
                      }}
                    >
                      {d.gt(0) ? "+" : ""}
                      {formatMoney(bal, currency)}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Minimal Transfers */}
            <div className="space-y-1.5">
              {settlement.transfers.length === 0 ? (
                <div
                  className="text-[12px] py-2"
                  style={{ color: "var(--kore-success)" }}
                >
                  Everyone is settled up!
                </div>
              ) : (
                settlement.transfers.map((tr, idx) => (
                  <div
                    key={`${tr.from}-${tr.to}-${idx}`}
                    className="flex items-center justify-between rounded-lg px-3 py-2 text-[12px]"
                    style={{
                      background: "var(--kore-surface-1)",
                      border: "1px solid var(--kore-border)",
                    }}
                  >
                    <div className="flex items-center gap-2 font-medium">
                      <span>{tr.from}</span>
                      <ArrowRight size={13} style={{ color: "var(--kore-accent)" }} />
                      <span>{tr.to}</span>
                    </div>
                    <span
                      className="kore-tabular font-semibold"
                      style={{ color: "var(--kore-warning)" }}
                    >
                      {formatMoney(tr.amount, currency)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recorded Group Bills */}
          <div className="space-y-1.5">
            <div
              className="text-[11px] font-semibold"
              style={{ color: "var(--kore-text-secondary)" }}
            >
              Shared Bills ({activeGroupExpenses.length})
            </div>
            {activeGroupExpenses.map((bill) => (
              <div
                key={bill.id}
                className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-[12px]"
                style={{
                  background: "var(--kore-surface-1)",
                  border: "1px solid var(--kore-border)",
                }}
              >
                <div className="min-w-0">
                  <div className="font-medium truncate">{bill.title}</div>
                  <div
                    className="kore-tabular text-[10px]"
                    style={{ color: "var(--kore-text-muted)" }}
                  >
                    Paid by {bill.paidBy} · Split among {bill.participants.join(", ")} · {bill.date}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="kore-tabular font-semibold">
                    {formatMoney(bill.amount, bill.currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setDomain("groupExpenses", (prev) =>
                        prev.filter((g) => g.id !== bill.id),
                      )
                    }
                    className="p-1 cursor-pointer"
                    style={{ color: "var(--kore-danger)" }}
                    aria-label="Remove group bill"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
