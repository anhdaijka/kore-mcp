import { ArrowUpRight } from "lucide-react";
import { kernelBus } from "../../kernel/kernelBus";
import type { DataTableBlock } from "./types";

interface DataTableProps {
  block: DataTableBlock;
}

export function DataTable({ block }: DataTableProps) {
  return (
    <div
      className="w-full overflow-hidden rounded-xl"
      style={{
        background: "var(--kore-surface-1)",
        border: "1px solid var(--kore-border)",
      }}
    >
      <div
        className="flex items-center justify-between gap-2 px-3 py-2"
        style={{ borderBottom: "1px solid var(--kore-border)" }}
      >
        <div className="min-w-0">
          <div className="truncate text-[11px] font-semibold">{block.title}</div>
          {block.subtitle && (
            <div
              className="truncate text-[10px]"
              style={{ color: "var(--kore-text-muted)" }}
            >
              {block.subtitle}
            </div>
          )}
        </div>
        {block.appId && (
          <button
            type="button"
            onClick={() => kernelBus.emit("kore:open-app", { appId: block.appId! })}
            className="inline-flex shrink-0 items-center gap-0.5 text-[10px] font-medium cursor-pointer"
            style={{ color: "var(--kore-accent)" }}
          >
            <span>Open</span>
            <ArrowUpRight size={11} />
          </button>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-[11px]">
          <thead>
            <tr style={{ background: "var(--kore-surface-2)" }}>
              {block.columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-2.5 py-1.5 font-medium whitespace-nowrap ${
                    col.align === "right" ? "text-right" : "text-left"
                  }`}
                  style={{ color: "var(--kore-text-secondary)" }}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {block.rows.map((row, rowIdx) => (
              <tr
                key={rowIdx}
                style={{
                  borderTop: "1px solid var(--kore-border)",
                }}
              >
                {block.columns.map((col) => {
                  const val = row[col.key];
                  return (
                    <td
                      key={col.key}
                      className={`px-2.5 py-1.5 whitespace-nowrap ${
                        col.align === "right" ? "text-right" : "text-left"
                      } ${col.numeric ? "kore-tabular font-medium" : ""}`}
                      style={{
                        color:
                          val === null
                            ? "var(--kore-warning)"
                            : "var(--kore-text-primary)",
                      }}
                    >
                      {val === null ? "Quote N/A" : String(val)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
