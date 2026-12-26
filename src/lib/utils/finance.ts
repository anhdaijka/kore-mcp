import Decimal from "decimal.js";

export function sumExact(values: Array<string | number>): string {
  return values
    .reduce<Decimal>((acc, v) => acc.plus(new Decimal(v)), new Decimal(0))
    .toString();
}

export function formatMoney(
  value: string | number | null,
  currency = "VND",
): string {
  if (value === null || value === undefined || value === "") {
    return "Quote N/A";
  }
  const d = new Decimal(value);
  if (currency === "VND" || currency === "JPY") {
    return `${new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 0,
    }).format(d.toNumber())} ${currency}`;
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(d.toNumber());
}

export function splitEvenlyExact(
  total: string | number,
  participants: number,
  decimals = 0,
): string[] {
  if (participants <= 0) return [];
  const factor = new Decimal(10).pow(decimals);
  const scaledTotal = new Decimal(total).times(factor).round();
  const baseScaled = scaledTotal.dividedToIntegerBy(participants);
  const remainderScaled = scaledTotal.minus(baseScaled.times(participants));

  return Array.from({ length: participants }, (_, idx) => {
    const shareScaled = idx === 0 ? baseScaled.plus(remainderScaled) : baseScaled;
    return shareScaled.dividedBy(factor).toFixed(decimals);
  });
}

export function buildTxDedupeKey(input: {
  accountId: string;
  date: string;
  amount: string;
  payee: string;
}): string {
  const normalizedPayee = input.payee.trim().toLowerCase().replace(/\s+/g, " ");
  return `${input.accountId}|${input.date}|${new Decimal(input.amount).toFixed(2)}|${normalizedPayee}`;
}

export interface GroupExpenseInput {
  paidBy: string;
  amount: string;
  participants: string[];
}

export interface SettlementTransfer {
  from: string;
  to: string;
  amount: string;
}

export interface GroupSettlementResult {
  balances: Record<string, string>;
  transfers: SettlementTransfer[];
  totalSpent: string;
}

export function calculateExactGroupSettlements(
  expenses: GroupExpenseInput[],
  decimals = 0,
): GroupSettlementResult {
  const balanceMap = new Map<string, Decimal>();
  let totalSpent = new Decimal(0);

  for (const exp of expenses) {
    const participants = exp.participants.filter(Boolean);
    if (participants.length === 0) continue;
    const amt = new Decimal(exp.amount || "0");
    if (amt.lte(0)) continue;
    totalSpent = totalSpent.plus(amt);

    // Payer is credited full amount
    balanceMap.set(
      exp.paidBy,
      (balanceMap.get(exp.paidBy) ?? new Decimal(0)).plus(amt),
    );

    // Participants are debited exact integer-scaled shares (zero rounding drift)
    const shares = splitEvenlyExact(amt.toString(), participants.length, decimals);
    participants.forEach((member, idx) => {
      const share = new Decimal(shares[idx] ?? "0");
      balanceMap.set(
        member,
        (balanceMap.get(member) ?? new Decimal(0)).minus(share),
      );
    });
  }

  const creditors: Array<{ name: string; amount: Decimal }> = [];
  const debtors: Array<{ name: string; amount: Decimal }> = [];
  const balances: Record<string, string> = {};

  for (const [name, bal] of balanceMap.entries()) {
    balances[name] = bal.toFixed(decimals);
    if (bal.gt(0)) {
      creditors.push({ name, amount: bal });
    } else if (bal.lt(0)) {
      debtors.push({ name, amount: bal.abs() });
    }
  }

  creditors.sort((a, b) => b.amount.comparedTo(a.amount) || a.name.localeCompare(b.name));
  debtors.sort((a, b) => b.amount.comparedTo(a.amount) || a.name.localeCompare(b.name));

  const transfers: SettlementTransfer[] = [];
  let ci = 0;
  let di = 0;

  while (ci < creditors.length && di < debtors.length) {
    const creditor = creditors[ci];
    const debtor = debtors[di];
    const settle = Decimal.min(creditor.amount, debtor.amount);
    if (settle.gt(0)) {
      transfers.push({
        from: debtor.name,
        to: creditor.name,
        amount: settle.toFixed(decimals),
      });
    }
    creditor.amount = creditor.amount.minus(settle);
    debtor.amount = debtor.amount.minus(settle);
    if (creditor.amount.eq(0)) ci += 1;
    if (debtor.amount.eq(0)) di += 1;
  }

  return {
    balances,
    transfers,
    totalSpent: totalSpent.toFixed(decimals),
  };
}

export function monthlyNormalizedAmount(
  amount: string,
  cycle: "monthly" | "yearly",
  decimals = 0,
): string {
  const d = new Decimal(amount || "0");
  return cycle === "yearly" ? d.dividedBy(12).toFixed(decimals) : d.toFixed(decimals);
}

