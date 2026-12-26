import type { ConnectorMode } from "../../kernel/types";

export interface ConnectorResult<T> {
  data: T;
  source: ConnectorMode;
  asOf: string;
  warning?: string;
}

export interface SatelliteAdapter<T> {
  id: string;
  fetch: (mode: ConnectorMode, endpointUrl?: string) => Promise<ConnectorResult<T>>;
}
