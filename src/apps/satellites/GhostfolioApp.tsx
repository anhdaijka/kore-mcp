import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { ghostfolioAdapter } from "../../lib/connectors/ghostfolio";
import { useSatelliteQuery } from "../../lib/query/useSatelliteQuery";
import { useConnectorMode } from "../../kernel/useConnectorMode";
import { formatMoney } from "../../lib/utils/finance";
import { SatelliteHeader } from "./SatelliteHeader";

export function GhostfolioApp() {
  const endpoint = useConnectorMode((s) => s.getEndpoint("ghostfolio"));
  const {
    data: snapshot,
    source,
    warning,
    isFetching,
    refetch,
  } = useSatelliteQuery(ghostfolioAdapter, "ghostfolio");

  return (
    <div className="flex h-full flex-col">
      <SatelliteHeader
        title="Ghostfolio"
        subtitle="Multi-asset net worth & allocation (AGPL-3.0 contract-only integration)"
        mode={source}
        originalAppUrl={endpoint || "http://localhost:3333"}
        onRefresh={() => void refetch()}
        isFetching={isFetching}
        warning={warning}
      />

      {snapshot && (
        <div className="p-4 space-y-4">
          {/* KPIs + Allocation Chart */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2 grid grid-cols-2 gap-3">
              <div className="rounded-xl p-3.5" style={{ background: "var(--kore-surface-2)" }}>
                <div className="text-[11px]" style={{ color: "var(--kore-text-secondary)" }}>
                  Net Worth (Quoted Assets)
                </div>
                <div className="kore-tabular mt-1 text-[22px] font-semibold tracking-tight">
                  {formatMoney(snapshot.netWorthUsd, "USD")}
                </div>
              </div>
              <div className="rounded-xl p-3.5" style={{ background: "var(--kore-surface-2)" }}>
                <div className="text-[11px]" style={{ color: "var(--kore-text-secondary)" }}>
                  YTD Performance
                </div>
                <div
                  className="kore-tabular mt-1 text-[22px] font-semibold tracking-tight"
                  style={{ color: "var(--kore-success)" }}
                >
                  +{snapshot.ytdReturnPct}%
                </div>
              </div>
              <div
                className="col-span-2 rounded-xl p-3 text-[11px]"
                style={{
                  background: "var(--kore-surface-1)",
                  border: "1px solid var(--kore-border)",
                  color: "var(--kore-text-secondary)",
                }}
              >
                <strong style={{ color: "var(--kore-text-primary)" }}>Non-fiduciary notice:</strong>{" "}
                Portfolio analytics are for informational tracking only and do not constitute
                investment advice. Missing market quotes explicitly render as <code>null</code>{" "}
                (Quote N/A), never <code>0</code>.
              </div>
            </div>

            <div
              className="flex flex-col items-center justify-center rounded-xl p-2"
              style={{ background: "var(--kore-surface-2)" }}
            >
              <div className="h-[130px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={snapshot.allocation}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={36}
                      outerRadius={54}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {snapshot.allocation.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: "var(--kore-popover-bg)",
                        border: "1px solid var(--kore-border-strong)",
                        borderRadius: 8,
                        fontSize: 11,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap justify-center gap-x-2 gap-y-0.5 text-[9px]" style={{ color: "var(--kore-text-secondary)" }}>
                {snapshot.allocation.map((a) => (
                  <span key={a.name} className="inline-flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: a.color }} />
                    {a.name} {a.value}%
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Holdings Table */}
          <div className="overflow-x-auto rounded-xl" style={{ border: "1px solid var(--kore-border)" }}>
            <table className="w-full text-left text-[12px]">
              <thead style={{ background: "var(--kore-surface-2)", color: "var(--kore-text-secondary)" }}>
                <tr>
                  <th className="px-3 py-2 font-medium">Symbol</th>
                  <th className="px-3 py-2 font-medium">Class</th>
                  <th className="px-3 py-2 font-medium text-right">Qty</th>
                  <th className="px-3 py-2 font-medium text-right">Price</th>
                  <th className="px-3 py-2 font-medium text-right">Value (USD)</th>
                  <th className="px-3 py-2 font-medium text-right">Weight</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.holdings.map((h) => (
                  <tr
                    key={h.symbol}
                    style={{ borderTop: "1px solid var(--kore-border)", background: "var(--kore-surface-1)" }}
                  >
                    <td className="px-3 py-2">
                      <div className="font-semibold">{h.symbol}</div>
                      <div className="text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
                        {h.name}
                      </div>
                    </td>
                    <td className="px-3 py-2 text-[10px] font-medium">{h.assetClass}</td>
                    <td className="kore-tabular px-3 py-2 text-right">{h.quantity}</td>
                    <td className="kore-tabular px-3 py-2 text-right">
                      {h.marketPrice === null ? (
                        <span style={{ color: "var(--kore-warning)" }}>null (N/A)</span>
                      ) : (
                        formatMoney(h.marketPrice, h.currency)
                      )}
                    </td>
                    <td className="kore-tabular px-3 py-2 text-right font-medium">
                      {h.marketValueUsd === null ? (
                        <span style={{ color: "var(--kore-warning)" }}>Quote N/A</span>
                      ) : (
                        formatMoney(h.marketValueUsd, "USD")
                      )}
                    </td>
                    <td className="kore-tabular px-3 py-2 text-right">
                      {h.marketValueUsd === null ? "—" : `${h.allocationPct}%`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
