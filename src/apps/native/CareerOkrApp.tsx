import { useMemo, useState } from "react";
import {
  ArrowRight,
  Award,
  Briefcase,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Plus,
  Target,
} from "lucide-react";
import {
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { toast } from "sonner";
import { useKoreRepository } from "../../lib/repositories/useKoreRepository";
import { useWindowManagerStore } from "../../kernel/useWindowManagerStore";
import type {
  BragEntry,
  CareerObjective,
  OkrHorizon,
  OpportunityItem,
  OpportunityStage,
} from "../../lib/repositories/types";
import { computeObjectiveProgress } from "../../lib/utils/career";

type CareerTab = "okrs" | "brag" | "skills" | "opportunities";

const STAGES: OpportunityStage[] = ["saved", "applied", "interview", "offer"];

export function CareerOkrApp() {
  const activeWorkspace = useWindowManagerStore((s) => s.activeWorkspace);
  const objectives = useKoreRepository((s) => s.objectives);
  const bragEntries = useKoreRepository((s) => s.bragEntries);
  const skills = useKoreRepository((s) => s.skills);
  const opportunities = useKoreRepository((s) => s.opportunities);
  const setDomain = useKoreRepository((s) => s.setDomain);

  const [tab, setTab] = useState<CareerTab>("okrs");
  const [collapsedIds, setCollapsedIds] = useState<string[]>([]);
  const [selectedBragId, setSelectedBragId] = useState<string>("brag-1");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Add OKR form
  const [newOkrTitle, setNewOkrTitle] = useState("");
  const [newOkrHorizon, setNewOkrHorizon] = useState<OkrHorizon>("monthly");
  const [newOkrParent, setNewOkrParent] = useState<string>("okr-q1");

  // Add Opportunity form
  const [oppCompany, setOppCompany] = useState("");
  const [oppRole, setOppRole] = useState("");
  const [oppComp, setOppComp] = useState("");

  const wsObjectives = useMemo(
    () => objectives.filter((o) => o.workspaceId === activeWorkspace),
    [objectives, activeWorkspace],
  );
  const wsBrags = useMemo(
    () => bragEntries.filter((b) => b.workspaceId === activeWorkspace),
    [bragEntries, activeWorkspace],
  );
  const wsSkills = useMemo(
    () => skills.filter((s) => s.workspaceId === activeWorkspace),
    [skills, activeWorkspace],
  );
  const wsOpps = useMemo(
    () => opportunities.filter((o) => o.workspaceId === activeWorkspace),
    [opportunities, activeWorkspace],
  );

  const activeBrag =
    wsBrags.find((b) => b.id === selectedBragId) ?? wsBrags[0] ?? null;

  const toggleCollapse = (id: string) => {
    setCollapsedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const updateKeyResult = (objId: string, krId: string, nextCurrent: number) => {
    setDomain("objectives", (prev) =>
      prev.map((o) => {
        if (o.id !== objId) return o;
        return {
          ...o,
          keyResults: o.keyResults.map((kr) =>
            kr.id === krId
              ? { ...kr, current: Math.max(0, Math.min(kr.target, nextCurrent)) }
              : kr,
          ),
        };
      }),
    );
  };

  const handleAddObjective = () => {
    if (!newOkrTitle.trim()) return;
    const created: CareerObjective = {
      id: `okr-${Date.now()}`,
      workspaceId: activeWorkspace,
      parentId: newOkrHorizon === "annual" ? null : newOkrParent || null,
      horizon: newOkrHorizon,
      periodLabel:
        newOkrHorizon === "annual"
          ? "2027"
          : newOkrHorizon === "quarterly"
            ? "Q2 2027"
            : "Jan 2027",
      title: newOkrTitle.trim(),
      keyResults: [
        {
          id: `kr-${Date.now()}`,
          title: "Primary deliverable milestone",
          current: 0,
          target: 100,
          unit: "%",
        },
      ],
    };
    setDomain("objectives", (prev) => [...prev, created]);
    setNewOkrTitle("");
    toast.success("Added objective to OKR tree.");
  };

  const handleNewBrag = () => {
    const created: BragEntry = {
      id: `brag-${Date.now()}`,
      workspaceId: activeWorkspace,
      title: "Untitled Impact Achievement",
      date: new Date().toISOString().slice(0, 10),
      tags: ["Impact"],
      situation: "",
      task: "",
      action: "",
      result: "",
    };
    setDomain("bragEntries", (prev) => [created, ...prev]);
    setSelectedBragId(created.id);
    toast.success("Created new STAR Brag Document entry.");
  };

  const updateBragField = <K extends keyof BragEntry>(
    id: string,
    field: K,
    value: BragEntry[K],
  ) => {
    setDomain("bragEntries", (prev) =>
      prev.map((b) => (b.id === id ? { ...b, [field]: value } : b)),
    );
  };

  const copyCvBullet = (entry: BragEntry) => {
    const bullet = `• ${entry.title}: ${entry.action} Resulting in: ${entry.result}`;
    void navigator.clipboard?.writeText(bullet);
    setCopiedId(entry.id);
    toast.success("Copied STAR resume bullet to clipboard.");
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  const stepSkill = (id: string, delta: number) => {
    setDomain("skills", (prev) =>
      prev.map((s) =>
        s.id === id
          ? { ...s, currentLevel: Math.max(0, Math.min(100, s.currentLevel + delta)) }
          : s,
      ),
    );
  };

  const advanceOpportunity = (id: string) => {
    setDomain("opportunities", (prev) =>
      prev.map((o) => {
        if (o.id !== id) return o;
        const idx = STAGES.indexOf(o.stage);
        const nextStage = STAGES[(idx + 1) % STAGES.length];
        return {
          ...o,
          stage: nextStage,
          updatedAt: new Date().toISOString().slice(0, 10),
        };
      }),
    );
  };

  const handleAddOpportunity = () => {
    if (!oppCompany.trim() || !oppRole.trim()) return;
    const created: OpportunityItem = {
      id: `opp-${Date.now()}`,
      workspaceId: activeWorkspace,
      company: oppCompany.trim(),
      role: oppRole.trim(),
      stage: "saved",
      compensation: oppComp.trim() || "TBD",
      nextStep: "Research team & tailor Brag Doc",
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    setDomain("opportunities", (prev) => [created, ...prev]);
    setOppCompany("");
    setOppRole("");
    setOppComp("");
    toast.success("Added opportunity to pipeline.");
  };

  const renderOkrNode = (obj: CareerObjective, depth: number) => {
    const children = wsObjectives.filter((c) => c.parentId === obj.id);
    const collapsed = collapsedIds.includes(obj.id);
    const pct = computeObjectiveProgress(obj, wsObjectives);

    return (
      <div
        key={obj.id}
        className="space-y-2"
        style={{ marginLeft: depth > 0 ? `${depth * 18}px` : undefined }}
      >
        <div
          className="rounded-xl p-3.5 space-y-2.5"
          style={{
            background: "var(--kore-surface-1)",
            border: "1px solid var(--kore-border)",
          }}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2 min-w-0">
              {children.length > 0 ? (
                <button
                  type="button"
                  onClick={() => toggleCollapse(obj.id)}
                  className="mt-0.5 cursor-pointer"
                  style={{ color: "var(--kore-text-muted)" }}
                >
                  {collapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                </button>
              ) : (
                <Target
                  size={14}
                  className="mt-0.5 shrink-0"
                  style={{ color: "var(--kore-accent)" }}
                />
              )}
              <div className="min-w-0">
                <div className="text-[13px] font-semibold">{obj.title}</div>
                <div
                  className="text-[11px] capitalize"
                  style={{ color: "var(--kore-text-muted)" }}
                >
                  {obj.horizon} · {obj.periodLabel}
                </div>
              </div>
            </div>
            <span
              className="kore-tabular text-[13px] font-semibold shrink-0"
              style={{
                color: pct >= 75 ? "var(--kore-success)" : "var(--kore-accent)",
              }}
            >
              {pct}%
            </span>
          </div>

          <div className="space-y-1.5 pl-5">
            {obj.keyResults.map((kr) => {
              const krPct = Math.min(
                100,
                Math.round((kr.current / Math.max(1, kr.target)) * 100),
              );
              return (
                <div key={kr.id} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span style={{ color: "var(--kore-text-secondary)" }}>
                      {kr.title}
                    </span>
                    <div className="kore-tabular flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          updateKeyResult(
                            obj.id,
                            kr.id,
                            kr.current - (kr.target >= 50 ? 5 : 1),
                          )
                        }
                        className="rounded px-1.5 py-0.5 text-[10px] cursor-pointer"
                        style={{ background: "var(--kore-surface-2)" }}
                      >
                        -
                      </button>
                      <span className="font-medium">
                        {kr.current}/{kr.target} {kr.unit}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateKeyResult(
                            obj.id,
                            kr.id,
                            kr.current + (kr.target >= 50 ? 5 : 1),
                          )
                        }
                        className="rounded px-1.5 py-0.5 text-[10px] cursor-pointer"
                        style={{ background: "var(--kore-surface-2)" }}
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div
                    className="h-1.5 w-full rounded-full overflow-hidden"
                    style={{ background: "var(--kore-surface-2)" }}
                  >
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${krPct}%`,
                        background:
                          krPct >= 80 ? "var(--kore-success)" : "var(--kore-accent)",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {!collapsed && children.map((child) => renderOkrNode(child, depth + 1))}
      </div>
    );
  };

  const rootObjectives = wsObjectives.filter((o) => !o.parentId);

  return (
    <div className="p-4 space-y-4">
      {/* Header + Segmented Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-semibold">Career, OKRs & Brag Doc</h2>
          <p className="kore-tabular text-[11px]" style={{ color: "var(--kore-text-secondary)" }}>
            {wsObjectives.length} objectives · {wsBrags.length} STAR entries · {wsOpps.length} opportunities
          </p>
        </div>

        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-lg p-1"
          style={{
            background: "var(--kore-surface-2)",
            border: "1px solid var(--kore-border)",
          }}
        >
          {(
            [
              { id: "okrs", label: "OKR Tree" },
              { id: "brag", label: "Brag Doc" },
              { id: "skills", label: "Skill Matrix" },
              { id: "opportunities", label: "Opportunities" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className="rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap cursor-pointer"
              style={{
                background: tab === item.id ? "var(--kore-accent)" : "transparent",
                color: tab === item.id ? "#FFFFFF" : "var(--kore-text-secondary)",
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: OKR TREE */}
      {tab === "okrs" && (
        <div className="space-y-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={newOkrTitle}
              onChange={(e) => setNewOkrTitle(e.target.value)}
              placeholder="New objective title..."
              className="flex-1 min-w-[180px] rounded-lg px-2.5 py-1.5 text-[12px] outline-none"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
              }}
            />
            <select
              value={newOkrHorizon}
              onChange={(e) => setNewOkrHorizon(e.target.value as OkrHorizon)}
              className="rounded-lg px-2.5 py-1.5 text-[11px] outline-none"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
                color: "var(--kore-text-primary)",
              }}
            >
              <option value="annual">Annual</option>
              <option value="quarterly">Quarterly</option>
              <option value="monthly">Monthly</option>
            </select>
            {newOkrHorizon !== "annual" && (
              <select
                value={newOkrParent}
                onChange={(e) => setNewOkrParent(e.target.value)}
                className="rounded-lg px-2.5 py-1.5 text-[11px] outline-none max-w-[180px]"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                  color: "var(--kore-text-primary)",
                }}
              >
                <option value="">No parent</option>
                {wsObjectives.map((o) => (
                  <option key={o.id} value={o.id}>
                    Parent: {o.title.slice(0, 28)}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={handleAddObjective}
              className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-medium text-white whitespace-nowrap cursor-pointer"
              style={{ background: "var(--kore-accent)" }}
            >
              <Plus size={12} /> Add OKR
            </button>
          </div>

          <div className="space-y-2.5">
            {rootObjectives.map((root) => renderOkrNode(root, 0))}
          </div>
        </div>
      )}

      {/* TAB 2: STAR BRAG DOC (MASTER-DETAIL) */}
      {tab === "brag" && (
        <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-3.5">
          <div className="space-y-2">
            <button
              type="button"
              onClick={handleNewBrag}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-[12px] font-medium text-white cursor-pointer"
              style={{ background: "var(--kore-accent)" }}
            >
              <Plus size={13} /> New STAR Entry
            </button>
            <div className="space-y-1.5">
              {wsBrags.map((entry) => {
                const selected = activeBrag?.id === entry.id;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => setSelectedBragId(entry.id)}
                    className="w-full rounded-xl p-3 text-left cursor-pointer"
                    style={{
                      background: "var(--kore-surface-1)",
                      border: selected
                        ? "1px solid var(--kore-accent)"
                        : "1px solid var(--kore-border)",
                    }}
                  >
                    <div className="text-[12px] font-semibold line-clamp-2">
                      {entry.title}
                    </div>
                    <div
                      className="kore-tabular mt-1 text-[10px]"
                      style={{ color: "var(--kore-text-muted)" }}
                    >
                      {entry.date} · {entry.tags.join(" · ")}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {activeBrag ? (
            <div
              className="rounded-xl p-4 space-y-3"
              style={{
                background: "var(--kore-surface-1)",
                border: "1px solid var(--kore-border)",
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[12px] font-semibold">
                  <Award size={14} style={{ color: "var(--kore-warning)" }} />
                  <span>STAR Achievement Editor</span>
                </div>
                <button
                  type="button"
                  onClick={() => copyCvBullet(activeBrag)}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer"
                  style={{
                    background: "var(--kore-accent-soft)",
                    color: "var(--kore-accent)",
                  }}
                >
                  {copiedId === activeBrag.id ? <Check size={11} /> : <Copy size={11} />}
                  <span>{copiedId === activeBrag.id ? "Copied" : "Copy CV Bullet"}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  value={activeBrag.title}
                  onChange={(e) => updateBragField(activeBrag.id, "title", e.target.value)}
                  className="sm:col-span-2 rounded-lg px-2.5 py-1.5 text-[13px] font-medium outline-none"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                  }}
                />
                <input
                  type="date"
                  value={activeBrag.date}
                  onChange={(e) => updateBragField(activeBrag.id, "date", e.target.value)}
                  className="kore-tabular rounded-lg px-2.5 py-1.5 text-[12px] outline-none"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                  }}
                />
              </div>

              {(
                [
                  { key: "situation", label: "Situation (Context)" },
                  { key: "task", label: "Task (Challenge)" },
                  { key: "action", label: "Action (What You Built / Led)" },
                  { key: "result", label: "Result (Measurable Impact)" },
                ] as const
              ).map((field) => (
                <label key={field.key} className="block space-y-1 text-[11px]">
                  <span className="font-medium" style={{ color: "var(--kore-text-secondary)" }}>
                    {field.label}
                  </span>
                  <textarea
                    value={activeBrag[field.key]}
                    onChange={(e) =>
                      updateBragField(activeBrag.id, field.key, e.target.value)
                    }
                    rows={2}
                    className="w-full rounded-lg p-2 text-[12px] outline-none resize-none"
                    style={{
                      background: "var(--kore-surface-2)",
                      border: "1px solid var(--kore-border)",
                    }}
                  />
                </label>
              ))}
            </div>
          ) : null}
        </div>
      )}

      {/* TAB 3: SKILL MATRIX (RADAR + BARS) */}
      {tab === "skills" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div
            className="rounded-xl p-3.5 h-[280px] flex flex-col"
            style={{
              background: "var(--kore-surface-1)",
              border: "1px solid var(--kore-border)",
            }}
          >
            <div className="text-[12px] font-semibold mb-1">
              Competency Radar (Current vs Target)
            </div>
            <div className="flex-1 min-h-0">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={wsSkills}>
                  <PolarGrid stroke="rgba(148,163,184,0.22)" />
                  <PolarAngleAxis
                    dataKey="name"
                    tick={{ fill: "var(--kore-text-secondary)", fontSize: 10 }}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "var(--kore-surface-2)",
                      border: "1px solid var(--kore-border)",
                      borderRadius: "8px",
                      fontSize: "11px",
                    }}
                  />
                  <Radar
                    name="Target"
                    dataKey="targetLevel"
                    stroke="#64748B"
                    fill="#64748B"
                    fillOpacity={0.14}
                  />
                  <Radar
                    name="Current"
                    dataKey="currentLevel"
                    stroke="#0A84FF"
                    fill="#0A84FF"
                    fillOpacity={0.35}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-2">
            {wsSkills.map((sk) => (
              <div
                key={sk.id}
                className="rounded-xl p-3 space-y-1.5"
                style={{
                  background: "var(--kore-surface-1)",
                  border: "1px solid var(--kore-border)",
                }}
              >
                <div className="flex items-center justify-between text-[12px]">
                  <div>
                    <span className="font-semibold">{sk.name}</span>
                    <span className="ml-2 text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
                      {sk.category}
                    </span>
                  </div>
                  <div className="kore-tabular flex items-center gap-1.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => stepSkill(sk.id, -5)}
                      className="rounded px-1.5 py-0.5 cursor-pointer"
                      style={{ background: "var(--kore-surface-2)" }}
                    >
                      -
                    </button>
                    <span>
                      <strong>{sk.currentLevel}</strong> / {sk.targetLevel}
                    </span>
                    <button
                      type="button"
                      onClick={() => stepSkill(sk.id, 5)}
                      className="rounded px-1.5 py-0.5 cursor-pointer"
                      style={{ background: "var(--kore-surface-2)" }}
                    >
                      +
                    </button>
                  </div>
                </div>
                <div
                  className="relative h-1.5 w-full rounded-full overflow-hidden"
                  style={{ background: "var(--kore-surface-2)" }}
                >
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${sk.currentLevel}%`,
                      background: "var(--kore-accent)",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: OPPORTUNITY PIPELINE */}
      {tab === "opportunities" && (
        <div className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input
              value={oppCompany}
              onChange={(e) => setOppCompany(e.target.value)}
              placeholder="Company / Program"
              className="rounded-lg px-2.5 py-1.5 text-[12px] outline-none"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
              }}
            />
            <input
              value={oppRole}
              onChange={(e) => setOppRole(e.target.value)}
              placeholder="Role / Grant title"
              className="rounded-lg px-2.5 py-1.5 text-[12px] outline-none"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
              }}
            />
            <input
              value={oppComp}
              onChange={(e) => setOppComp(e.target.value)}
              placeholder="Compensation / Grant"
              className="rounded-lg px-2.5 py-1.5 text-[12px] outline-none"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
              }}
            />
            <button
              type="button"
              onClick={handleAddOpportunity}
              className="inline-flex items-center justify-center gap-1 rounded-lg px-3 py-1.5 text-[12px] font-medium text-white cursor-pointer"
              style={{ background: "var(--kore-accent)" }}
            >
              <Plus size={12} /> Add Role
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {STAGES.map((stage) => {
              const items = wsOpps.filter((o) => o.stage === stage);
              return (
                <div
                  key={stage}
                  className="rounded-xl p-3 space-y-2"
                  style={{
                    background: "var(--kore-surface-1)",
                    border: "1px solid var(--kore-border)",
                  }}
                >
                  <div className="kore-tabular flex items-center justify-between text-[11px] font-semibold capitalize">
                    <span className="flex items-center gap-1">
                      <Briefcase size={12} style={{ color: "var(--kore-accent)" }} />
                      {stage}
                    </span>
                    <span style={{ color: "var(--kore-text-muted)" }}>
                      {items.length}
                    </span>
                  </div>

                  {items.length === 0 ? (
                    <div
                      className="py-4 text-center text-[11px]"
                      style={{ color: "var(--kore-text-muted)" }}
                    >
                      Empty stage
                    </div>
                  ) : (
                    items.map((opp) => (
                      <div
                        key={opp.id}
                        className="rounded-lg p-2.5 space-y-1.5"
                        style={{
                          background: "var(--kore-surface-2)",
                        }}
                      >
                        <div className="text-[12px] font-semibold">
                          {opp.company}
                        </div>
                        <div
                          className="text-[11px]"
                          style={{ color: "var(--kore-text-secondary)" }}
                        >
                          {opp.role}
                        </div>
                        <div
                          className="kore-tabular text-[10px]"
                          style={{ color: "var(--kore-text-muted)" }}
                        >
                          {opp.compensation} · {opp.updatedAt}
                        </div>
                        <div
                          className="text-[10px]"
                          style={{ color: "var(--kore-text-secondary)" }}
                        >
                          Next: {opp.nextStep}
                        </div>
                        <button
                          type="button"
                          onClick={() => advanceOpportunity(opp.id)}
                          className="inline-flex items-center gap-1 text-[10px] font-medium cursor-pointer hover:underline"
                          style={{ color: "var(--kore-accent)" }}
                        >
                          <span>Advance stage</span>
                          <ArrowRight size={10} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
