import type { WorkspaceId } from "../../kernel/types";

export interface EntityLink {
  id: string;
  workspaceId: WorkspaceId;
  sourceType: "note" | "okr" | "pr" | "roadmap" | "creative" | "finance" | "decision";
  sourceId: string;
  sourceTitle: string;
  sourceAppId: string;
  targetType: "note" | "okr" | "pr" | "roadmap" | "creative" | "finance" | "decision";
  targetId: string;
  targetTitle: string;
  targetAppId: string;
  relation: string;
  createdAt: string;
}

export interface MemoryFact {
  id: string;
  workspaceId: WorkspaceId;
  category: "preference" | "wealth" | "workflow" | "learning" | "personal";
  fact: string;
  confidence: number;
  source: string;
  updatedAt: string;
}

export interface MemoryDocuments {
  agentsMd: string;
  userMd: string;
  skillsMd: string;
}

export interface WorkspaceMember {
  id: string;
  name: string;
  email: string;
  role: "owner" | "editor" | "viewer";
}

export interface WorkspaceProfile {
  id: WorkspaceId;
  name: string;
  currency: string;
  timezone: string;
  approvalPolicy: "strict_write" | "balanced";
  members: WorkspaceMember[];
}

export interface ScopedMcpToken {
  id: string;
  name: string;
  prefix: string;
  workspaceId: WorkspaceId;
  profile: string;
  createdAt: string;
  lastUsedAt: string;
}

// 1. Learning & SRS
export interface LearningRoadmap {
  id: string;
  workspaceId: WorkspaceId;
  title: string;
  goal: string;
  examDate: string; // YYYY-MM-DD
  progressPct: number;
  milestones: Array<{ id: string; label: string; done: boolean }>;
}

export interface SerializedFsrsCard {
  due: string;
  stability: number;
  difficulty: number;
  elapsed_days: number;
  scheduled_days: number;
  learning_steps?: number;
  reps: number;
  lapses: number;
  state: number;
  last_review?: string;
}

export interface StudyFlashcard {
  id: string;
  workspaceId: WorkspaceId;
  deck: string;
  front: string;
  back: string;
  tags: string[];
  fsrs: SerializedFsrsCard;
}

export interface MistakeEntry {
  id: string;
  workspaceId: WorkspaceId;
  topic: string;
  mistake: string;
  correction: string;
  occurrences: number;
  resolved: boolean;
  createdAt: string;
}

// 2. Reflection, Habits & Decisions
export type HabitKind = "binary" | "numeric" | "quit";
export type RoutineStack = "morning" | "evening" | "anytime";

export interface HabitDefinition {
  id: string;
  workspaceId: WorkspaceId;
  name: string;
  kind: HabitKind;
  stack: RoutineStack;
  order: number;
  unit?: string;
  targetValue?: number;
  currentValue: number;
  doneToday: boolean;
  streak: number;
  graceDaysLeft: number;
  graceDaysMax: number;
  frictionNote?: string;
}

export interface ReviewEntry {
  id: string;
  workspaceId: WorkspaceId;
  kind: "daily" | "weekly";
  date: string;
  wins: string;
  friction: string;
  nextFocus: string;
  energyScore: number; // 1-5
}

export interface DecisionEntry {
  id: string;
  workspaceId: WorkspaceId;
  title: string;
  thesis: string;
  confidencePct: number;
  horizonMonths: 3 | 6 | 12;
  createdAt: string; // YYYY-MM-DD
  calibrationDate: string; // YYYY-MM-DD
  status: "open" | "calibrated";
  outcomeNote?: string;
}

// 3. Career, OKRs & Brag Doc
export type OkrHorizon = "annual" | "quarterly" | "monthly";

export interface KeyResult {
  id: string;
  title: string;
  current: number;
  target: number;
  unit: string;
}

export interface CareerObjective {
  id: string;
  workspaceId: WorkspaceId;
  parentId: string | null;
  horizon: OkrHorizon;
  periodLabel: string;
  title: string;
  keyResults: KeyResult[];
}

export interface BragEntry {
  id: string;
  workspaceId: WorkspaceId;
  title: string;
  date: string;
  tags: string[];
  situation: string;
  task: string;
  action: string;
  result: string;
}

export interface SkillItem {
  id: string;
  workspaceId: WorkspaceId;
  name: string;
  category: "Architecture" | "Engineering" | "AI & Data" | "Leadership";
  currentLevel: number; // 1-100
  targetLevel: number; // 1-100
}

export type OpportunityStage = "saved" | "applied" | "interview" | "offer";

export interface OpportunityItem {
  id: string;
  workspaceId: WorkspaceId;
  company: string;
  role: string;
  stage: OpportunityStage;
  compensation: string;
  nextStep: string;
  updatedAt: string;
}

// 4. Creative Studio
export type CreativeMedium = "writing" | "music" | "content";

export interface CreativeIdea {
  id: string;
  workspaceId: WorkspaceId;
  title: string;
  medium: CreativeMedium;
  notes: string;
  tags: string[];
  createdAt: string;
}

export interface CreativeVersion {
  id: string;
  label: string;
  savedAt: string;
  content: string;
  note?: string;
}

export interface CreativeArtifact {
  id: string;
  workspaceId: WorkspaceId;
  medium: CreativeMedium;
  subtype:
    | "lore_bible"
    | "character"
    | "chapter"
    | "song"
    | "blog_post"
    | "video_script";
  title: string;
  status: string;
  // Optional medium-specific metadata
  musicMeta?: {
    key: string;
    bpm: number;
    chords: string;
    stage: "idea" | "acoustic_demo" | "arrangement" | "mix_master";
  };
  contentMeta?: {
    channel: string;
    publishDate: string;
    stage: "outline" | "drafting" | "editing" | "scheduled" | "published";
  };
  activeVersionId: string;
  versions: CreativeVersion[];
}

// 5. Quick Finance Lite
export interface FinanceLiteTx {
  id: string;
  workspaceId: WorkspaceId;
  kind: "income" | "expense";
  label: string;
  amount: string; // Exact decimal string
  currency: string;
  category: string;
  account: string;
  date: string;
}

export interface SubscriptionItem {
  id: string;
  workspaceId: WorkspaceId;
  name: string;
  amount: string; // Exact decimal string
  currency: string;
  billingCycle: "monthly" | "yearly";
  nextRenewalDate: string; // YYYY-MM-DD
  active: boolean;
}

export interface GroupExpenseItem {
  id: string;
  workspaceId: WorkspaceId;
  title: string;
  paidBy: string;
  amount: string; // Exact decimal string
  currency: string;
  participants: string[];
  date: string;
}

export interface KoreRepositorySnapshot {
  entityLinks: EntityLink[];
  memoryFacts: MemoryFact[];
  memoryDocs: Record<WorkspaceId, MemoryDocuments>;
  workspaces: Record<WorkspaceId, WorkspaceProfile>;
  mcpTokens: ScopedMcpToken[];
  roadmaps: LearningRoadmap[];
  flashcards: StudyFlashcard[];
  mistakes: MistakeEntry[];
  habits: HabitDefinition[];
  heatmapLogs: Record<string, number>; // YYYY-MM-DD -> 0..4 completion level
  reviews: ReviewEntry[];
  decisions: DecisionEntry[];
  objectives: CareerObjective[];
  bragEntries: BragEntry[];
  skills: SkillItem[];
  opportunities: OpportunityItem[];
  creativeIdeas: CreativeIdea[];
  creativeArtifacts: CreativeArtifact[];
  financeTxs: FinanceLiteTx[];
  subscriptions: SubscriptionItem[];
  groupExpenses: GroupExpenseItem[];
}

export interface KoreRepository {
  readonly driverName: "indexeddb" | "memory" | "supabase";
  loadAll(): Promise<KoreRepositorySnapshot>;
  saveDomain<K extends keyof KoreRepositorySnapshot>(
    key: K,
    value: KoreRepositorySnapshot[K],
  ): Promise<void>;
  resetAll(): Promise<KoreRepositorySnapshot>;
}
