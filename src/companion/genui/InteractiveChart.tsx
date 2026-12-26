import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowUpRight } from "lucide-react";
import { kernelBus } from "../../kernel/kernelBus";
import type { InteractiveChartBlock } from "./types";

interface InteractiveChartProps {
  block: InteractiveChartBlock;
}

export function InteractiveChart({ block }: InteractiveChartProps) {
  return (
    <div
      className="w-full rounded-xl p-3 space-y-2"
      style={{
        background: "var(--kore-surface-1)",
        border: "1px solid var(--kore-border)",
      }}
    >
      <div className="flex items-center justify-between gap-2">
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
            <span>Inspect</span>
            <ArrowUpRight size={11} />
          </button>
        )}
      </div>

      <div className="h-[148px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          {block.chartKind === "area" ? (
            <AreaChart data={block.data} margin={{ top: 6, right: 8, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="koreSapphireFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0A84FF" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#0A84FF" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.14)" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 10, fill: "var(--kore-text-muted)" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 10, fill: "var(--kore-text-muted)" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  background: "var(--kore-popover-bg)",
                  border: "1px solid var(--kore-border-strong)",
                  borderRadius: 10,
                  fontSize: 11,
                  color: "var(--kore-text-primary)",
                }}
                formatter={(val: number) =>
                  block.unit ? [`${val} ${block.unit}`, block.seriesLabel] : [val, block.seriesLabel]
                }
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke="#0A84FF"
                strokeWidth={2}
                fill="url(#koreSapphireFill)"
              />
            </AreaChart>
          ) : (
            <BarChart data={block.data} margin={{ top: 6, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.14)" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 10, fill: "var(--kore-text-muted)" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 10, fill: "var(--kore-text-muted)" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  background: "var(--kore-popover-bg)",
                  border: "1px solid var(--kore-border-strong)",
                  borderRadius: 10,
                  fontSize: 11,
                  color: "var(--kore-text-primary)",
                }}
                formatter={(val: number) =>
                  block.unit ? [`${val} ${block.unit}`, block.seriesLabel] : [val, block.seriesLabel]
                }
              />
              <Bar dataKey="value" fill="#0A84FF" radius={[5, 5, 0, 0]} />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
