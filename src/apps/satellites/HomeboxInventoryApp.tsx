import { useMemo, useState } from "react";
import { CheckCircle2, HandHeart, MapPin, Package, Wrench } from "lucide-react";
import { homeboxAdapter, type HomeboxAsset } from "../../lib/connectors/homebox";
import { useSatelliteQuery } from "../../lib/query/useSatelliteQuery";
import { useConnectorMode } from "../../kernel/useConnectorMode";
import { formatMoney } from "../../lib/utils/finance";
import { SatelliteWindowShell } from "./SatelliteWindowShell";

export function HomeboxInventoryApp() {
  const endpoint = useConnectorMode((s) => s.getEndpoint("homebox"));
  const { data: fetchedAssets, status, asOf, warning, isFetching, refetch } = useSatelliteQuery(
    homeboxAdapter,
    "homebox",
  );

  const [tab, setTab] = useState<"inventory" | "lending">("inventory");
  const [locationFilter, setLocationFilter] = useState<string>("All");
  const [lendingOverrides, setLendingOverrides] = useState<
    Record<string, { lentTo: string | null; lentAt: string | null }>
  >({});
  const [lendTargetId, setLendTargetId] = useState<string>("hb-5");
  const [borrowerName, setBorrowerName] = useState("");

  const assets: HomeboxAsset[] = useMemo(
    () =>
      (fetchedAssets ?? []).map((asset) => {
        const override = lendingOverrides[asset.id];
        return override ? { ...asset, ...override } : asset;
      }),
    [fetchedAssets, lendingOverrides],
  );

  const locations = useMemo(
    () => ["All", ...Array.from(new Set(assets.map((a) => a.location)))],
    [assets],
  );

  const filteredAssets = useMemo(
    () =>
      locationFilter === "All"
        ? assets
        : assets.filter((a) => a.location === locationFilter),
    [assets, locationFilter],
  );

  const lentAssets = useMemo(() => assets.filter((a) => a.lentTo !== null), [assets]);
  const availableToLend = useMemo(() => assets.filter((a) => a.lentTo === null), [assets]);

  const handleMarkReturned = (assetId: string) => {
    setLendingOverrides((prev) => ({
      ...prev,
      [assetId]: { lentTo: null, lentAt: null },
    }));
  };

  const handleLendItem = () => {
    if (!lendTargetId || !borrowerName.trim()) return;
    setLendingOverrides((prev) => ({
      ...prev,
      [lendTargetId]: { lentTo: borrowerName.trim(), lentAt: "2026-12-26" },
    }));
    setBorrowerName("");
  };

  return (
    <SatelliteWindowShell
      icon="package"
      accentColor="#14B8A6"
      title="Homebox Inventory"
      subtitle="Physical gear, serials, warranties, maintenance & lending tracker"
      status={status}
      asOf={asOf}
      originalAppUrl={endpoint || "http://localhost:7745"}
      onRefresh={() => void refetch()}
      isFetching={isFetching}
      warning={warning}
    >
      <div className="p-4 space-y-4">
        {/* Segmented Control */}
        <div
          className="inline-flex rounded-xl p-1"
          style={{
            background: "var(--kore-surface-2)",
            border: "1px solid var(--kore-border)",
          }}
        >
          <button
            type="button"
            onClick={() => setTab("inventory")}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium cursor-pointer"
            style={{
              background: tab === "inventory" ? "var(--kore-accent)" : "transparent",
              color: tab === "inventory" ? "#FFFFFF" : "var(--kore-text-secondary)",
            }}
          >
            <Package size={12} />
            <span>Inventory by Location ({assets.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("lending")}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium cursor-pointer"
            style={{
              background: tab === "lending" ? "var(--kore-accent)" : "transparent",
              color: tab === "lending" ? "#FFFFFF" : "var(--kore-text-secondary)",
            }}
          >
            <HandHeart size={12} />
            <span>Lending Tracker ({lentAssets.length} out)</span>
          </button>
        </div>

        {/* INVENTORY TAB */}
        {tab === "inventory" && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {locations.map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => setLocationFilter(loc)}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer"
                  style={{
                    background:
                      locationFilter === loc ? "var(--kore-accent)" : "var(--kore-surface-2)",
                    color:
                      locationFilter === loc ? "#FFFFFF" : "var(--kore-text-secondary)",
                  }}
                >
                  {loc !== "All" && <MapPin size={10} />}
                  <span>{loc}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredAssets.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl p-3.5 space-y-2"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-[13px] font-semibold">{item.name}</h3>
                      <div className="text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
                        {item.location} · {item.category}
                      </div>
                    </div>
                    <span className="kore-tabular text-[12px] font-medium">
                      {formatMoney(item.purchaseValueUsd, "USD")}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span
                      className="font-mono text-[10px] rounded px-1.5 py-0.5"
                      style={{
                        background: "var(--kore-surface-3)",
                        color: "var(--kore-text-secondary)",
                      }}
                    >
                      SN: {item.serialNumber}
                    </span>
                    <span
                      className="kore-tabular text-[10px]"
                      style={{ color: "var(--kore-text-secondary)" }}
                    >
                      Warranty: {item.warrantyUntil ?? "None"}
                    </span>
                  </div>

                  {item.maintenanceDue && (
                    <div
                      className="rounded-lg px-2.5 py-1.5 flex items-center gap-1.5 text-[10px]"
                      style={{
                        background: "rgba(255, 159, 10, 0.14)",
                        color: "var(--kore-warning)",
                      }}
                    >
                      <Wrench size={11} className="shrink-0" />
                      <span>{item.maintenanceDue}</span>
                    </div>
                  )}

                  {item.lentTo && (
                    <div
                      className="rounded-lg px-2.5 py-1.5 flex items-center justify-between text-[10px]"
                      style={{
                        background: "rgba(20, 184, 166, 0.14)",
                        color: "#2DD4BF",
                      }}
                    >
                      <span>
                        Lent to <strong>{item.lentTo}</strong> since {item.lentAt}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleMarkReturned(item.id)}
                        className="underline font-semibold cursor-pointer"
                      >
                        Returned
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* LENDING TRACKER TAB */}
        {tab === "lending" && (
          <div className="space-y-4">
            {/* Lend New Item Form */}
            <div
              className="rounded-xl p-3.5 flex flex-wrap items-center gap-2"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
              }}
            >
              <select
                value={lendTargetId}
                onChange={(e) => setLendTargetId(e.target.value)}
                aria-label="Select item to lend"
                className="flex-1 min-w-[180px] rounded-lg px-2.5 py-1.5 text-[11px] outline-none"
                style={{
                  background: "var(--kore-surface-1)",
                  border: "1px solid var(--kore-border)",
                }}
              >
                {availableToLend.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.location})
                  </option>
                ))}
              </select>
              <input
                value={borrowerName}
                onChange={(e) => setBorrowerName(e.target.value)}
                placeholder="Borrower name (e.g., Linh Nguyen)..."
                className="flex-1 min-w-[160px] rounded-lg px-2.5 py-1.5 text-[11px] outline-none"
                style={{
                  background: "var(--kore-surface-1)",
                  border: "1px solid var(--kore-border)",
                }}
              />
              <button
                type="button"
                onClick={handleLendItem}
                disabled={!borrowerName.trim() || availableToLend.length === 0}
                className="rounded-lg px-3 py-1.5 text-[11px] font-medium text-white cursor-pointer disabled:opacity-40"
                style={{ background: "var(--kore-accent)" }}
              >
                Record Loan
              </button>
            </div>

            {/* Active Lent Items */}
            <div className="space-y-2">
              {lentAssets.length === 0 ? (
                <div
                  className="rounded-xl p-6 text-center text-[12px]"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                    color: "var(--kore-text-muted)",
                  }}
                >
                  All physical gear is accounted for at home.
                </div>
              ) : (
                lentAssets.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2"
                    style={{
                      background: "var(--kore-surface-2)",
                      border: "1px solid var(--kore-border)",
                    }}
                  >
                    <div>
                      <div className="text-[13px] font-semibold">{item.name}</div>
                      <div className="text-[11px] mt-0.5" style={{ color: "var(--kore-text-secondary)" }}>
                        Lent to <strong>{item.lentTo}</strong> on{" "}
                        <span className="kore-tabular">{item.lentAt}</span> · SN {item.serialNumber}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleMarkReturned(item.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium cursor-pointer hover:opacity-90"
                      style={{
                        background: "rgba(48, 209, 88, 0.16)",
                        color: "var(--kore-success)",
                      }}
                    >
                      <CheckCircle2 size={12} />
                      <span>Mark Returned</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </SatelliteWindowShell>
  );
}
