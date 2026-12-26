import { useMemo } from "react";
import Decimal from "decimal.js";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertTriangle, TrendingUp } from "lucide-react";
import { ghostfolioAdapter } from "../../lib/connectors/ghostfolio";
import { useSatelliteQuery } from "../../lib/query/useSatelliteQuery";
import { useConnectorMode } from "../../kernel/useConnectorMode";
import { formatMoney } from "../../lib/utils/finance";
import { SatelliteWindowShell } from "./SatelliteWindowShell";

export function GhostfolioApp() {
  const endpoint = useConnectorMode((s) => s.getEndpoint("ghostfolio"));
  const { data: snapshot, status, asOf, warning, isFetching, refetch } = useSatelliteQuery(
    ghostfolioAdapter,
    "ghostfolio",
  );

  const unquotedCount = useMemo(
    () => (snapshot?.holdings ?? []).filter((h) => h.marketPrice === null).length,
    [snapshot],
  );

  const chartData = useMemo(
    () =>
      (snapshot?.allocation ?? []).map((item) => ({
        name: item.name,
        actualPct: item.actualPct,
        targetPct: item.targetPct,
        drift: new Decimal(item.actualPct).minus(item.targetPct).toFixed(1),
        color: item.color,
      })),
    [snapshot],
  );

  return (
    <SatelliteWindowShell
      icon="trending-up"
      accentColor="#0A84FF"
      title="Ghostfolio"
      subtitle="Multi-asset portfolio · VN/US stocks, ETFs, gold, crypto"
      status={status}
      asOf={asOf}
      originalAppUrl={endpoint || "http://localhost:3333"}
      onRefresh={() => void refetch()}
      isFetching={isFetching}
      warning={warning}
      footer={
        <span>
          <strong>Non-Fiduciary Notice:</strong> Portfolio analytics, allocation drift, and scenario
          outputs are informational only and do not constitute financial, tax, or investment advice.
          Missing market quotes explicitly render as <code>null</code> (never <code>0</code>).
        </span>
      }
    >
      <div className="p-4 space-y-5">
        {/* Top KPI + Allocation Drift Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-5 flex flex-col gap-3">
            <div
              className="rounded-xl p-4"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
              }}
            >
              <div className="text-[11px] font-medium" style={{ color: "var(--kore-text-secondary)" }}>
                Quoted Net Worth (USD)
              </div>
              <div className="kore-tabular text-[26px] font-semibold mt-1">
                {snapshot ? formatMoney(snapshot.netWorthUsd, "USD") : "—"}
              </div>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <span
                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium kore-tabular"
                  style={{
                    background: "rgba(48, 209, 88, 0.16)",
                    color: "var(--kore-success)",
                  }}
                >
                  <TrendingUp size={11} />
                  <span>+{snapshot?.ytdReturnPct ?? "0"}% YTD</span>
                </span>
                {unquotedCount > 0 && (
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium"
                    style={{
                      background: "rgba(255, 159, 10, 0.16)",
                      color: "var(--kore-warning)",
                    }}
                  >
                    <AlertTriangle size={10} />
                    <span>{unquotedCount} unquoted holding excluded</span>
                  </span>
                )}
              </div>
            </div>

            {/* Drift Delta List */}
            <div
              className="rounded-xl p-3.5 space-y-2 flex-1"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
              }}
            >
              <div className="text-[11px] font-semibold" style={{ color: "var(--kore-text-secondary)" }}>
                Target Drift Summary
              </div>
              <div className="space-y-1.5">
                {chartData.map((row) => {
                  const driftNum = Number(row.drift);
                  const isOver = driftNum > 0;
                  return (
                    <div
                      key={row.name}
                      className="flex items-center justify-between text-[11px]"
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className="h-2 w-2 rounded-full shrink-0"
                          style={{ background: row.color }}
                        />
                        <span>{row.name}</span>
                      </span>
                      <span className="kore-tabular flex items-center gap-2">
                        <span style={{ color: "var(--kore-text-secondary)" }}>
                          {row.actualPct.toFixed(1)}% / {row.targetPct.toFixed(0)}%
                        </span>
                        <span
                          className="w-12 text-right font-medium"
                          style={{
                            color:
                              Math.abs(driftNum) >= 3
                                ? "var(--kore-warning)"
                                : "var(--kore-text-muted)",
                          }}
                        >
                          {isOver ? `+${row.drift}%` : `${row.drift}%`}
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Allocation Drift Grouped Bar Chart */}
          <div
            className="lg:col-span-7 rounded-xl p-4 flex flex-col"
            style={{
              background: "var(--kore-surface-2)",
              border: "1px solid var(--kore-border)",
            }}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="text-[12px] font-semibold" style={{ color: "var(--kore-text-secondary)" }}>
                Allocation vs Target Drift (%)
              </div>
              <span className="text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
                Rebalance threshold ±3.0%
              </span>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: "var(--kore-text-secondary)", fontSize: 10 }}
                    axisLine={{ stroke: "rgba(255,255,255,0.12)" }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: "var(--kore-text-muted)", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    unit="%"
                  />
                  <Tooltip
                    contentStyle={{
                      background: "var(--kore-surface-1)",
                      border: "1px solid var(--kore-border)",
                      borderRadius: 10,
                      fontSize: 11,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="actualPct" name="Actual %" fill="#0A84FF" radius={[4, 4, 0, 0]} />
                  <Bar
                    dataKey="targetPct"
                    name="Target %"
                    fill="rgba(255,255,255,0.24)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Multi-Asset Holdings Table */}
        <section>
          <h3 className="text-[12px] font-semibold mb-2" style={{ color: "var(--kore-text-secondary)" }}>
            Multi-Asset Holdings ({snapshot?.holdings.length ?? 0})
          </h3>
          <div
            className="rounded-xl overflow-x-auto"
            style={{
              background: "var(--kore-surface-2)",
              border: "1px solid var(--kore-border)",
            }}
          >
            <table className="w-full text-left text-[12px]">
              <thead style={{ borderBottom: "1px solid var(--kore-border)" }}>
                <tr style={{ color: "var(--kore-text-secondary)" }}>
                  <th className="px-3 py-2 font-medium">Symbol</th>
                  <th className="px-3 py-2 font-medium">Class</th>
                  <th className="px-3 py-2 font-medium text-right">Qty</th>
                  <th className="px-3 py-2 font-medium text-right">Quote</th>
                  <th className="px-3 py-2 font-medium text-right">Value (USD)</th>
                  <th className="px-3 py-2 font-medium text-right">Weight</th>
                </tr>
              </thead>
              <tbody>
                {snapshot?.holdings.map((h) => {
                  const isMissing = h.marketPrice === null;
                  return (
                    <tr key={h.symbol} style={{ borderTop: "1px solid var(--kore-border)" }}>
                      <td className="px-3 py-2">
                        <div className="font-semibold">{h.symbol}</div>
                        <div className="text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
                          {h.name}
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        <span
                          className="rounded-md px-1.5 py-0.5 text-[10px] font-medium"
                          style={{ background: "var(--kore-surface-3)" }}
                        >
                          {h.assetClass}
                        </span>
                      </td>
                      <td className="kore-tabular px-3 py-2 text-right">{h.quantity}</td>
                      <td className="kore-tabular px-3 py-2 text-right">
                        {isMissing ? (
                          <span
                            className="inline-block rounded-md px-1.5 py-0.5 text-[10px] font-medium"
                            style={{
                              background: "rgba(255, 159, 10, 0.15)",
                              color: "var(--kore-warning)",
                            }}
                          >
                            null · Quote N/A
                          </span>
                        ) : (
                          <div>
                            <div>{formatMoney(h.marketPrice, h.currency)}</div>
                            <div
                              className="text-[9px]"
                              style={{ color: "var(--kore-text-muted)" }}
                            >
                              {h.asOf ? h.asOf.slice(0, 16).replace("T", " ") : "asOf: null"}
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="kore-tabular px-3 py-2 text-right font-medium">
                        {h.marketValueUsd === null ? (
                          <span style={{ color: "var(--kore-text-muted)" }}>—</span>
                        ) : (
                          formatMoney(h.marketValueUsd, "USD")
                        )}
                      </td>
                      <td
                        className="kore-tabular px-3 py-2 text-right text-[11px]"
                        style={{ color: "var(--kore-text-secondary)" }}
                      >
                        {h.allocationPct === null ? "—" : `${h.allocationPct.toFixed(1)}%`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </SatelliteWindowShell>
  );
}
