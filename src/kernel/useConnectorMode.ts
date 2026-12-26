import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ConnectorMode } from "./types";
import mcpRegistry from "../config/mcp-registry.json";

const defaultUrls: Record<string, string> = {};
const defaultModes: Record<string, ConnectorMode> = {};
for (const c of mcpRegistry.connectors) {
  defaultModes[c.namespace] = "mock";
  if ("originalAppUrl" in c && c.originalAppUrl) {
    defaultUrls[c.namespace] = c.originalAppUrl;
  }
}

export const isPreviewMode = !import.meta.env.VITE_SUPABASE_URL;

interface ConnectorModeState {
  isPreviewMode: boolean;
  modes: Record<string, ConnectorMode>;
  endpoints: Record<string, string>;
  getMode: (connectorId: string) => ConnectorMode;
  setMode: (connectorId: string, mode: ConnectorMode) => void;
  setEndpoint: (connectorId: string, url: string) => void;
  getEndpoint: (connectorId: string) => string;
}

export const useConnectorMode = create<ConnectorModeState>()(
  persist(
    (set, get) => ({
      isPreviewMode,
      modes: defaultModes,
      endpoints: defaultUrls,
      getMode: (connectorId) => get().modes[connectorId] ?? "mock",
      setMode: (connectorId, mode) =>
        set((state) => ({ modes: { ...state.modes, [connectorId]: mode } })),
      setEndpoint: (connectorId, url) =>
        set((state) => ({ endpoints: { ...state.endpoints, [connectorId]: url } })),
      getEndpoint: (connectorId) =>
        get().endpoints[connectorId] ?? defaultUrls[connectorId] ?? "",
    }),
    { name: "koremcp.connector-modes.v2" },
  ),
);
