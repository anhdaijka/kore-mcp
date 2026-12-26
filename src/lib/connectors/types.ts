import type { ConnectorMode } from "../../kernel/types";

export type ConnectorStatus = "mock" | "live" | "offline";

export interface ConnectorResult<T> {
  data: T;
  source: ConnectorMode;
  status?: ConnectorStatus;
  asOf: string;
  warning?: string;
}

export interface SatelliteAdapter<T> {
  id: string;
  fetch: (mode: ConnectorMode, endpointUrl?: string) => Promise<ConnectorResult<T>>;
}
