import { useMemo, useState } from "react";
import { AlertCircle, Cake, Gift, MessageSquarePlus, Package, Plus, Search } from "lucide-react";
import { monicaAdapter } from "../../lib/connectors/monica";
import { useSatelliteQuery } from "../../lib/query/useSatelliteQuery";
import { useConnectorMode } from "../../kernel/useConnectorMode";
import { useApprovalsStore } from "../../kernel/useApprovalsStore";
import { SatelliteWindowShell } from "./SatelliteWindowShell";

export function MonicaCrmApp() {
  const endpoint = useConnectorMode((s) => s.getEndpoint("monica"));
  const proposeAction = useApprovalsStore((s) => s.proposeAction);
  const { data: contacts, status, asOf, warning, isFetching, refetch } = useSatelliteQuery(
    monicaAdapter,
    "monica",
  );

  const [selectedId, setSelectedId] = useState<string>("mon-1");
  const [search, setSearch] = useState("");
  const [extraGifts, setExtraGifts] = useState<Record<string, string[]>>({});
  const [newGift, setNewGift] = useState("");
  const [queuedNotice, setQueuedNotice] = useState<string | null>(null);

  const list = useMemo(() => {
    const base = contacts ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (c) =>
        c.fullName.toLowerCase().includes(q) ||
        c.relationshipTag.toLowerCase().includes(q) ||
        c.roleOrContext.toLowerCase().includes(q),
    );
  }, [contacts, search]);

  const staleContacts = useMemo(
    () => (contacts ?? []).filter((c) => c.daysSinceContact > c.staleThresholdDays),
    [contacts],
  );

  const upcomingBirthdays = useMemo(
    () =>
      [...(contacts ?? [])]
        .sort((a, b) => a.daysUntilBirthday - b.daysUntilBirthday)
        .slice(0, 3),
    [contacts],
  );

  const active = list.find((c) => c.id === selectedId) ?? list[0];

  const handleAddGift = () => {
    if (!active || !newGift.trim()) return;
    setExtraGifts((prev) => ({
      ...prev,
      [active.id]: [...(prev[active.id] ?? []), newGift.trim()],
    }));
    setNewGift("");
  };

  const handleProposeInteraction = () => {
    if (!active) return;
    proposeAction({
      toolName: "monica__propose_interaction",
      targetAppId: "sat-monica-crm",
      sourceChannel: "satellite",
      humanSummary: `Log check-in interaction with ${active.fullName} and reset keep-in-touch timer`,
      payload: {
        contactId: active.id,
        fullName: active.fullName,
        channel: "Message",
        date: "2026-12-26",
        summary: "Quick catch-up check-in from KoreMCP Personal CRM.",
      },
      diffPreview: {
        before: { daysSinceContact: active.daysSinceContact },
        after: { daysSinceContact: 0 },
      },
    });
    setQueuedNotice(`Interaction proposal queued for ${active.fullName}`);
    window.setTimeout(() => setQueuedNotice(null), 2600);
  };

  return (
    <SatelliteWindowShell
      icon="users"
      accentColor="#F97316"
      title="Monica CRM"
      subtitle="Personal CRM 360° dossiers · keep-in-touch radar, birthdays & gift ideas"
      status={status}
      asOf={asOf}
      originalAppUrl={endpoint || "http://localhost:8084"}
      onRefresh={() => void refetch()}
      isFetching={isFetching}
      warning={warning}
    >
      <div className="flex flex-col h-full min-h-[440px]">
        {/* Top Keep-in-Touch & Birthday Strip */}
        <div
          className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0"
          style={{ borderBottom: "1px solid var(--kore-border)" }}
        >
          <div className="flex flex-wrap items-center gap-2">
            {staleContacts.length > 0 && (
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium"
                style={{
                  background: "rgba(255, 159, 10, 0.16)",
                  color: "var(--kore-warning)",
                }}
              >
                <AlertCircle size={12} />
                <span>
                  {staleContacts.length} stale keep-in-touch:{" "}
                  {staleContacts.map((c) => c.fullName.split(" ")[0]).join(", ")}
                </span>
              </span>
            )}
            {upcomingBirthdays[0] && (
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium kore-tabular"
                style={{
                  background: "rgba(236, 72, 153, 0.14)",
                  color: "#F472B6",
                }}
              >
                <Cake size={12} />
                <span>
                  Next birthday: {upcomingBirthdays[0].fullName.split(" ")[0]} in{" "}
                  {upcomingBirthdays[0].daysUntilBirthday}d ({upcomingBirthdays[0].birthday})
                </span>
              </span>
            )}
          </div>
        </div>

        {/* Master-Detail Split */}
        <div className="flex flex-1 min-h-0 flex-col md:flex-row">
          {/* Contact List */}
          <aside
            className="w-full md:w-64 shrink-0 overflow-y-auto kore-scroll p-2.5 space-y-2"
            style={{ borderRight: "1px solid var(--kore-border)" }}
          >
            <div
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
              }}
            >
              <Search size={12} style={{ color: "var(--kore-text-muted)" }} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search contacts..."
                className="flex-1 bg-transparent text-[11px] outline-none"
                style={{ color: "var(--kore-text-primary)" }}
              />
            </div>

            <div className="space-y-1">
              {list.map((c) => {
                const isSelected = c.id === active?.id;
                const isStale = c.daysSinceContact > c.staleThresholdDays;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedId(c.id)}
                    className="w-full text-left rounded-xl p-2.5 flex items-center gap-2.5 transition-colors cursor-pointer"
                    style={{
                      background: isSelected ? "var(--kore-accent-soft)" : "transparent",
                      border: isSelected
                        ? "1px solid rgba(10, 132, 255, 0.35)"
                        : "1px solid transparent",
                    }}
                  >
                    <span
                      className="h-8 w-8 rounded-full flex items-center justify-center text-[11px] font-semibold text-white shrink-0"
                      style={{ background: c.accentColor }}
                    >
                      {c.initials}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[12px] font-medium truncate">{c.fullName}</span>
                        <span
                          className="kore-tabular text-[10px] shrink-0"
                          style={{
                            color: isStale ? "var(--kore-warning)" : "var(--kore-text-muted)",
                          }}
                        >
                          {c.daysSinceContact}d
                        </span>
                      </div>
                      <div
                        className="text-[10px] truncate"
                        style={{ color: "var(--kore-text-muted)" }}
                      >
                        {c.relationshipTag}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* 360° Contact Dossier */}
          {active && (
            <div className="flex-1 min-w-0 overflow-y-auto kore-scroll p-4 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className="h-11 w-11 rounded-2xl flex items-center justify-center text-[14px] font-semibold text-white shrink-0"
                    style={{ background: active.accentColor }}
                  >
                    {active.initials}
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-[15px] font-semibold">{active.fullName}</h3>
                      <span
                        className="rounded-md px-2 py-0.5 text-[10px] font-medium"
                        style={{
                          background: "var(--kore-surface-2)",
                          color: "var(--kore-text-secondary)",
                        }}
                      >
                        {active.relationshipTag}
                      </span>
                    </div>
                    <div className="text-[11px] mt-0.5" style={{ color: "var(--kore-text-secondary)" }}>
                      {active.roleOrContext}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1">
                  <button
                    type="button"
                    onClick={handleProposeInteraction}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium text-white hover:opacity-90 active:scale-95 transition-transform cursor-pointer"
                    style={{ background: "var(--kore-accent)" }}
                  >
                    <MessageSquarePlus size={12} />
                    <span>Propose Interaction Log</span>
                  </button>
                  {queuedNotice && (
                    <span className="text-[10px]" style={{ color: "var(--kore-success)" }}>
                      {queuedNotice}
                    </span>
                  )}
                </div>
              </div>

              {/* Status Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div
                  className="rounded-xl p-3"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                  }}
                >
                  <div className="text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
                    Last Contact
                  </div>
                  <div
                    className="kore-tabular text-[14px] font-semibold mt-0.5"
                    style={{
                      color:
                        active.daysSinceContact > active.staleThresholdDays
                          ? "var(--kore-warning)"
                          : "var(--kore-success)",
                    }}
                  >
                    {active.daysSinceContact} days ago
                  </div>
                  <div className="text-[10px]" style={{ color: "var(--kore-text-secondary)" }}>
                    Target every {active.staleThresholdDays}d ({active.lastContactedAt})
                  </div>
                </div>

                <div
                  className="rounded-xl p-3"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                  }}
                >
                  <div className="text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
                    Upcoming Birthday
                  </div>
                  <div className="kore-tabular text-[14px] font-semibold mt-0.5">
                    In {active.daysUntilBirthday} days
                  </div>
                  <div className="text-[10px]" style={{ color: "var(--kore-text-secondary)" }}>
                    {active.birthday}
                  </div>
                </div>

                <div
                  className="rounded-xl p-3"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                  }}
                >
                  <div className="text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
                    Lent Items
                  </div>
                  <div className="kore-tabular text-[14px] font-semibold mt-0.5">
                    {active.lentItems.length} active
                  </div>
                  <div className="text-[10px] truncate" style={{ color: "var(--kore-text-secondary)" }}>
                    {active.lentItems[0] ?? "Nothing lent currently"}
                  </div>
                </div>
              </div>

              {/* Context Notes */}
              <div
                className="rounded-xl p-3.5 text-[12px]"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                  color: "var(--kore-text-secondary)",
                }}
              >
                <div
                  className="text-[10px] font-semibold uppercase tracking-wider mb-1"
                  style={{ color: "var(--kore-text-muted)" }}
                >
                  Context & Notes
                </div>
                {active.notesPreview}
              </div>

              {/* Gift Ideas + Lent Gear */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div
                  className="rounded-xl p-3.5 space-y-2.5"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                  }}
                >
                  <div className="flex items-center gap-1.5 text-[12px] font-semibold">
                    <Gift size={13} style={{ color: "#F472B6" }} />
                    <span>Gift Ideas</span>
                  </div>
                  <ul className="space-y-1.5 text-[12px]">
                    {[...active.giftIdeas, ...(extraGifts[active.id] ?? [])].map((gift) => (
                      <li
                        key={gift}
                        className="rounded-lg px-2.5 py-1.5"
                        style={{ background: "var(--kore-surface-3)" }}
                      >
                        {gift}
                      </li>
                    ))}
                  </ul>
                  <div className="flex items-center gap-1.5">
                    <input
                      value={newGift}
                      onChange={(e) => setNewGift(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleAddGift();
                      }}
                      placeholder="Add gift idea..."
                      className="flex-1 rounded-lg px-2.5 py-1.5 text-[11px] outline-none"
                      style={{
                        background: "var(--kore-surface-1)",
                        border: "1px solid var(--kore-border)",
                      }}
                    />
                    <button
                      type="button"
                      onClick={handleAddGift}
                      className="rounded-lg p-1.5 text-white cursor-pointer"
                      style={{ background: "var(--kore-accent)" }}
                      aria-label="Add gift idea"
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                </div>

                <div
                  className="rounded-xl p-3.5 space-y-2.5"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                  }}
                >
                  <div className="flex items-center gap-1.5 text-[12px] font-semibold">
                    <Package size={13} style={{ color: "#14B8A6" }} />
                    <span>Recent Interactions</span>
                  </div>
                  <div className="space-y-2">
                    {active.interactions.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-lg p-2.5 text-[11px]"
                        style={{ background: "var(--kore-surface-3)" }}
                      >
                        <div className="flex items-center justify-between font-medium">
                          <span>{item.channel}</span>
                          <span
                            className="kore-tabular text-[10px]"
                            style={{ color: "var(--kore-text-muted)" }}
                          >
                            {item.date}
                          </span>
                        </div>
                        <p className="mt-1" style={{ color: "var(--kore-text-secondary)" }}>
                          {item.summary}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </SatelliteWindowShell>
  );
}
