import { useMemo, useState } from "react";
import { Plus, Users } from "lucide-react";
import { formatMoney, splitEvenlyExact, sumExact } from "../../lib/utils/finance";
import { useApprovalsStore } from "../../kernel/useApprovalsStore";

interface LiteTx {
  id: string;
  label: string;
  amount: string;
  date: string;
}

const INITIAL_TXS: LiteTx[] = [
  { id: "lt-1", label: "Team Dinner (Shared)", amount: "1250000", date: "2026-12-26" },
  { id: "lt-2", label: "Grab Airport", amount: "215000", date: "2026-12-24" },
  { id: "lt-3", label: "Specialty Coffee Beans", amount: "340000", date: "2026-12-22" },
];

export function QuickFinanceApp() {
  const proposeAction = useApprovalsStore((s) => s.proposeAction);
  const [txs, setTxs] = useState<LiteTx[]>(INITIAL_TXS);
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [splitTotal, setSplitTotal] = useState("1000000");
  const [splitCount, setSplitCount] = useState(3);

  const total = useMemo(() => sumExact(txs.map((t) => t.amount)), [txs]);
  const shares = useMemo(
    () => splitEvenlyExact(splitTotal || "0", Math.max(1, splitCount), 0),
    [splitTotal, splitCount],
  );

  const handleAdd = () => {
    if (!label.trim() || !/^\d+(\.\d+)?$/.test(amount.trim())) return;
    const item: LiteTx = {
      id: `lt-${Date.now()}`,
      label: label.trim(),
      amount: amount.trim(),
      date: new Date().toISOString().slice(0, 10),
    };
    setTxs((prev) => [item, ...prev]);
    proposeAction({
      toolName: "fin_lite__propose_expense",
      targetAppId: "native-quick-finance",
      sourceChannel: "satellite",
      humanSummary: `Record ${formatMoney(item.amount, "VND")} for ${item.label}`,
      payload: { ...item },
      diffPreview: { before: null, after: { ...item } },
    });
    setLabel("");
    setAmount("");
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[15px] font-semibold">Quick Finance (Lite Mode)</h2>
          <p className="text-[11px]" style={{ color: "var(--kore-text-secondary)" }}>
            Exact decimal.js ledger & Tricount-style bill splitter
          </p>
        </div>
        <div className="text-right">
          <div className="text-[10px]" style={{ color: "var(--kore-text-muted)" }}>Total Logged</div>
          <div className="kore-tabular text-[16px] font-semibold">{formatMoney(total, "VND")}</div>
        </div>
      </div>

      {/* Add form */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Description (e.g. Lunch)"
          className="rounded-lg px-2.5 py-1.5 text-[12px] outline-none"
          style={{ background: "var(--kore-surface-2)", border: "1px solid var(--kore-border)" }}
        />
        <input
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="Amount (VND)"
          className="kore-tabular rounded-lg px-2.5 py-1.5 text-[12px] outline-none"
          style={{ background: "var(--kore-surface-2)", border: "1px solid var(--kore-border)" }}
        />
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center justify-center gap-1 rounded-lg px-3 py-1.5 text-[12px] font-medium text-white cursor-pointer"
          style={{ background: "var(--kore-accent)" }}
        >
          <Plus size={13} /> Log & Propose
        </button>
      </div>

      {/* Transactions */}
      <div className="rounded-xl overflow-hidden" style={{ border: "1px solid var(--kore-border)" }}>
        {txs.map((t, idx) => (
          <div
            key={t.id}
            className="flex items-center justify-between px-3 py-2 text-[12px]"
            style={{
              borderTop: idx > 0 ? "1px solid var(--kore-border)" : undefined,
              background: "var(--kore-surface-1)",
            }}
          >
            <div>
              <div className="font-medium">{t.label}</div>
              <div className="text-[10px]" style={{ color: "var(--kore-text-muted)" }}>{t.date}</div>
            </div>
            <span className="kore-tabular font-semibold">{formatMoney(t.amount, "VND")}</span>
          </div>
        ))}
      </div>

      {/* Exact Bill Splitter */}
      <div
        className="rounded-xl p-3.5 space-y-2.5"
        style={{ background: "var(--kore-surface-2)", border: "1px solid var(--kore-border)" }}
      >
        <div className="flex items-center gap-1.5 text-[12px] font-semibold">
          <Users size={14} style={{ color: "var(--kore-accent)" }} />
          <span>Exact Group Split (Zero Rounding Drift)</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            value={splitTotal}
            onChange={(e) => setSplitTotal(e.target.value.replace(/[^\d.]/g, ""))}
            className="kore-tabular rounded-lg px-2.5 py-1 text-[12px] outline-none w-36"
            style={{ background: "var(--kore-surface-1)", border: "1px solid var(--kore-border)" }}
          />
          <input
            type="number"
            min={1}
            max={20}
            value={splitCount}
            onChange={(e) => setSplitCount(Math.max(1, Number(e.target.value) || 1))}
            className="kore-tabular rounded-lg px-2.5 py-1 text-[12px] outline-none w-20"
            style={{ background: "var(--kore-surface-1)", border: "1px solid var(--kore-border)" }}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {shares.map((s, idx) => (
            <span
              key={idx}
              className="kore-tabular rounded-md px-2 py-1 text-[11px]"
              style={{ background: "var(--kore-surface-1)" }}
            >
              P{idx + 1}: <strong>{formatMoney(s, "VND")}</strong>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
