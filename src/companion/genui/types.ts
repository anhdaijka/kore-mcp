export interface CitationRef {
  appId: string;
  label: string;
  refId: string;
  excerpt?: string;
}

export interface MetricItem {
  label: string;
  value: string;
  delta?: string;
  tone?: "neutral" | "positive" | "warning" | "danger";
  subtitle?: string;
  appId?: string;
}

export interface MetricCardBlock {
  type: "metrics";
  title?: string;
  items: MetricItem[];
  disclaimer?: string;
}

export interface DataTableColumn {
  key: string;
  label: string;
  align?: "left" | "right";
  numeric?: boolean;
}

export interface DataTableBlock {
  type: "table";
  title: string;
  subtitle?: string;
  columns: DataTableColumn[];
  rows: Array<Record<string, string | number | null>>;
  appId?: string;
}

export interface ChartDatum {
  label: string;
  value: number;
  secondary?: number;
}

export interface InteractiveChartBlock {
  type: "chart";
  title: string;
  subtitle?: string;
  chartKind: "bar" | "area";
  unit?: string;
  seriesLabel: string;
  data: ChartDatum[];
  appId?: string;
}

export type GenUiBlock =
  | MetricCardBlock
  | DataTableBlock
  | InteractiveChartBlock;
