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
