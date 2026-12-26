export type AppCategory =
  | "system"
  | "mind"
  | "craft"
  | "wealth"
  | "life"
  | "expression";

export type AppKind = "system" | "native" | "satellite";

export interface KoreAppManifest {
  id: string;
  title: string;
  shortTitle: string;
  description: string;
  category: AppCategory;
  kind: AppKind;
  icon: string;
  accentColor: string;
  defaultSize: { width: number; height: number };
  minSize: { width: number; height: number };
  singleton?: boolean;
  satelliteConnectorId?: string;
  originalAppUrlKey?: string;
  originalAppUrl?: string;
  toolProfile?: string;
  enabledByDefault: boolean;
}

export type WindowStateMode =
  | "normal"
  | "minimized"
  | "maximized"
  | "snapped_left"
  | "snapped_right";

export interface WindowBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface KoreWindowInstance {
  windowId: string;
  appId: string;
  title: string;
  bounds: WindowBounds;
  zIndex: number;
  state: WindowStateMode;
  isFocused: boolean;
  params?: Record<string, unknown>;
}

export type PendingActionStatus =
  | "awaiting_approval"
  | "approved"
  | "rejected"
  | "executed"
  | "failed"
  | "expired";

export interface PendingActionItem {
  id: string;
  toolName: string;
  targetAppId: string;
  sourceChannel: "pet_chat" | "spotlight" | "external_mcp" | "satellite";
  humanSummary: string;
  payload: Record<string, unknown>;
  diffPreview: {
    before: Record<string, unknown> | null;
    after: Record<string, unknown>;
  };
  status: PendingActionStatus;
  createdAt: string;
  reviewedAt?: string;
  note?: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  toolName: string;
  actionId?: string;
  status: "executed" | "rejected" | "read";
  summary: string;
}

export type ConnectorMode = "mock" | "live";
export type KoreTheme = "dark_sapphire" | "light_clean";
export type ReasoningEffort = "low" | "medium" | "high" | "max";
export type AgentRunMode = "ask" | "plan" | "act";
