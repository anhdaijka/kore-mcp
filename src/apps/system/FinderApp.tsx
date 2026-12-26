import { useState } from "react";
import { Search, ArrowUpRight } from "lucide-react";
import { MOCK_KNOWLEDGE_NOTES } from "../../lib/connectors/knowledge";
import { MOCK_KARAKEEP_ITEMS } from "../../lib/connectors/karakeep";
import { MOCK_DEVHUB_DATA } from "../../lib/connectors/devhub";
import { MOCK_ACTUAL_DATA } from "../../lib/connectors/actual";
import { useWindowManagerStore } from "../../kernel/useWindowManagerStore";
import { formatMoney } from "../../lib/utils/finance";

interface FinderEntry {
  id: string;
  appId: string;
  source: string;
  title: string;
  detail: string;
}

const ALL_ENTRIES: FinderEntry[] = [
  ...MOCK_KNOWLEDGE_NOTES.map((n) => ({
    id: n.id,
    appId: "sat-knowledge-git",
    source: "Knowledge",
    title: n.title,
    detail: n.excerpt,
  })),
  ...MOCK_KARAKEEP_ITEMS.map((k) => ({
    id: k.id,
    appId: "sat-karakeep",
    source: "Karakeep",
    title: k.title,
    detail: k.summary,
  })),
  ...MOCK_DEVHUB_DATA.prs.map((p) => ({
    id: `pr-${p.id}`,
    appId: "sat-dev-hub",
    source: "GitHub",
    title: `${p.repo}#${p.id}: ${p.title}`,
    detail: `Status: ${p.status}`,
  })),
  ...MOCK_ACTUAL_DATA.transactions.map((t) => ({
    id: t.id,
    appId: "sat-actual-budget",
    source: "Actual",
    title: t.payee,
    detail: `${t.date} · ${formatMoney(t.amount, "VND")} · ${t.category}`,
  })),
];

export function FinderApp() {
  const [query, setQuery] = useState("");
  const openApp = useWindowManagerStore((s) => s.openApp);

  const filtered = ALL_ENTRIES.filter((e) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      e.title.toLowerCase().includes(q) ||
      e.detail.toLowerCase().includes(q) ||
      e.source.toLowerCase().includes(q)
    );
  });

  return (
    <div className="p-4 space-y-3">
      <div
        className="flex items-center gap-2 rounded-xl px-3 py-2"
        style={{ background: "var(--kore-surface-2)", border: "1px solid var(--kore-border)" }}
      >
        <Search size={15} style={{ color: "var(--kore-text-muted)" }} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search across Knowledge, Karakeep, GitHub, and Actual..."
          className="w-full bg-transparent text-[13px] outline-none"
        />
      </div>

      <div className="space-y-1.5">
        {filtered.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => openApp(item.appId)}
            className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left hover:bg-white/10 cursor-pointer"
            style={{ background: "var(--kore-surface-1)", border: "1px solid var(--kore-border)" }}
          >
            <div className="min-w-0 pr-3">
              <div className="flex items-center gap-2">
                <span
                  className="rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase"
                  style={{ background: "var(--kore-accent-soft)", color: "var(--kore-accent)" }}
                >
                  {item.source}
                </span>
                <span className="truncate text-[13px] font-medium">{item.title}</span>
              </div>
              <p className="mt-0.5 truncate text-[11px]" style={{ color: "var(--kore-text-muted)" }}>
                {item.detail}
              </p>
            </div>
            <ArrowUpRight size={14} style={{ color: "var(--kore-text-muted)" }} className="shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
}
