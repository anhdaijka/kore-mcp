import { useMemo, useState } from "react";
import {
  CheckSquare,
  Compass,
  Flame,
  Minus,
  Moon,
  Plus,
  Shield,
  Square,
  Sun,
} from "lucide-react";
import { toast } from "sonner";
import { useKoreRepository } from "../../lib/repositories/useKoreRepository";
import { useWindowManagerStore } from "../../kernel/useWindowManagerStore";
import type {
  DecisionEntry,
  HabitDefinition,
  HabitKind,
  ReviewEntry,
  RoutineStack,
} from "../../lib/repositories/types";

type ReflectTab = "habits" | "heatmap" | "reviews" | "decisions";

const TODAY_ISO = "2026-12-26";

function daysUntil(isoDate: string): number {
  const target = new Date(`${isoDate}T00:00:00Z`).getTime();
  const now = new Date(`${TODAY_ISO}T00:00:00Z`).getTime();
  return Math.ceil((target - now) / 86_400_000);
}

function addMonthsIso(baseIso: string, months: 3 | 6 | 12): string {
  const d = new Date(`${baseIso}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
}

export function ReflectionHabitsApp() {
  const activeWorkspace = useWindowManagerStore((s) => s.activeWorkspace);
  const habits = useKoreRepository((s) => s.habits);
  const heatmapLogs = useKoreRepository((s) => s.heatmapLogs);
  const reviews = useKoreRepository((s) => s.reviews);
  const decisions = useKoreRepository((s) => s.decisions);
  const setDomain = useKoreRepository((s) => s.setDomain);

  const [tab, setTab] = useState<ReflectTab>("habits");
  const [hoveredDay, setHoveredDay] = useState<{ date: string; level: number } | null>(null);

  // Add habit state
  const [habitName, setHabitName] = useState("");
  const [habitKind, setHabitKind] = useState<HabitKind>("binary");
  const [habitStack, setHabitStack] = useState<RoutineStack>("morning");
  const [habitTarget, setHabitTarget] = useState("30");
  const [habitUnit, setHabitUnit] = useState("min");

  // Guided review draft
  const [reviewKind, setReviewKind] = useState<"daily" | "weekly">("daily");
  const [wins, setWins] = useState("");
  const [friction, setFriction] = useState("");
  const [nextFocus, setNextFocus] = useState("");
  const [energyScore, setEnergyScore] = useState(4);

  // Decision draft
  const [decTitle, setDecTitle] = useState("");
  const [decThesis, setDecThesis] = useState("");
  const [decConf, setDecConf] = useState(80);
  const [decHorizon, setDecHorizon] = useState<3 | 6 | 12>(3);

  const wsHabits = useMemo(
    () =>
      habits
        .filter((h) => h.workspaceId === activeWorkspace)
        .sort((a, b) => a.order - b.order),
    [habits, activeWorkspace],
  );
  const wsReviews = useMemo(
    () => reviews.filter((r) => r.workspaceId === activeWorkspace),
    [reviews, activeWorkspace],
  );
  const wsDecisions = useMemo(
    () => decisions.filter((d) => d.workspaceId === activeWorkspace),
    [decisions, activeWorkspace],
  );

  const syncTodayHeatmap = (updatedList: HabitDefinition[]) => {
    const done = updatedList.filter((h) => h.doneToday).length;
    const ratio = done / Math.max(1, updatedList.length);
    const level = ratio === 0 ? 0 : ratio < 0.35 ? 1 : ratio < 0.65 ? 2 : ratio < 0.9 ? 3 : 4;
    setDomain("heatmapLogs", (prev) => ({ ...prev, [TODAY_ISO]: level }));
  };

  const toggleHabit = (id: string) => {
    const nextHabits = habits.map((h) => {
      if (h.id !== id) return h;
      const doneToday = !h.doneToday;
      return {
        ...h,
        doneToday,
        currentValue: doneToday ? (h.targetValue ?? 1) : 0,
        streak: doneToday ? h.streak + 1 : Math.max(0, h.streak - 1),
      };
    });
    setDomain("habits", nextHabits);
    syncTodayHeatmap(nextHabits.filter((h) => h.workspaceId === activeWorkspace));
  };

  const stepNumericHabit = (id: string, delta: number) => {
    const nextHabits = habits.map((h) => {
      if (h.id !== id) return h;
      const target = h.targetValue ?? 1;
      const nextVal = Math.max(0, h.currentValue + delta);
      const wasDone = h.doneToday;
      const doneToday = nextVal >= target;
      const streak =
        !wasDone && doneToday
          ? h.streak + 1
          : wasDone && !doneToday
            ? Math.max(0, h.streak - 1)
            : h.streak;
      return { ...h, currentValue: nextVal, doneToday, streak };
    });
    setDomain("habits", nextHabits);
    syncTodayHeatmap(nextHabits.filter((h) => h.workspaceId === activeWorkspace));
  };

  const consumeGraceDay = (id: string) => {
    setDomain("habits", (prev) =>
      prev.map((h) =>
        h.id === id && h.graceDaysLeft > 0
          ? { ...h, graceDaysLeft: h.graceDaysLeft - 1, doneToday: true }
          : h,
      ),
    );
    toast.info("Grace Day applied — streak protected.");
  };

  const handleAddHabit = () => {
    if (!habitName.trim()) return;
    const created: HabitDefinition = {
      id: `h-${Date.now()}`,
      workspaceId: activeWorkspace,
      name: habitName.trim(),
      kind: habitKind,
      stack: habitStack,
      order: wsHabits.length + 1,
      unit: habitKind === "numeric" ? habitUnit.trim() || "units" : undefined,
      targetValue: habitKind === "numeric" ? Math.max(1, Number(habitTarget) || 10) : undefined,
      currentValue: 0,
      doneToday: false,
      streak: 0,
      graceDaysLeft: 2,
      graceDaysMax: 2,
    };
    setDomain("habits", (prev) => [...prev, created]);
    setHabitName("");
    toast.success("Added habit to routine stack.");
  };

  const handleSaveReview = () => {
    if (!wins.trim() && !nextFocus.trim()) return;
    const entry: ReviewEntry = {
      id: `rev-${Date.now()}`,
      workspaceId: activeWorkspace,
      kind: reviewKind,
      date: TODAY_ISO,
      wins: wins.trim() || "Maintained momentum.",
      friction: friction.trim() || "None logged.",
      nextFocus: nextFocus.trim() || "Top priority execution.",
      energyScore,
    };
    setDomain("reviews", (prev) => [entry, ...prev]);
    setWins("");
    setFriction("");
    setNextFocus("");
    toast.success(`Saved ${reviewKind} review to IndexedDB.`);
  };

  const handleAddDecision = () => {
    if (!decTitle.trim() || !decThesis.trim()) return;
    const created: DecisionEntry = {
      id: `dec-${Date.now()}`,
      workspaceId: activeWorkspace,
      title: decTitle.trim(),
      thesis: decThesis.trim(),
      confidencePct: decConf,
      horizonMonths: decHorizon,
      createdAt: TODAY_ISO,
      calibrationDate: addMonthsIso(TODAY_ISO, decHorizon),
      status: "open",
    };
    setDomain("decisions", (prev) => [created, ...prev]);
    setDecTitle("");
    setDecThesis("");
    toast.success("Logged decision with calibration reminder.");
  };

  // Build ordered 365-day array for heatmap (53 weeks x 7 days)
  const heatmapDays = useMemo(() => {
    const end = new Date(`${TODAY_ISO}T00:00:00Z`);
    const list: Array<{ date: string; level: number }> = [];
    for (let i = 364; i >= 0; i -= 1) {
      const d = new Date(end.getTime() - i * 86_400_000);
      const iso = d.toISOString().slice(0, 10);
      list.push({ date: iso, level: heatmapLogs[iso] ?? 0 });
    }
    return list;
  }, [heatmapLogs]);

  const activeDays365 = useMemo(
    () => heatmapDays.filter((d) => d.level > 0).length,
    [heatmapDays],
  );
  const completedCount = wsHabits.filter((h) => h.doneToday).length;

  const stackGroups: Array<{ id: RoutineStack; label: string; icon: typeof Sun }> = [
    { id: "morning", label: "Morning Routine Stack", icon: Sun },
    { id: "evening", label: "Evening Routine Stack", icon: Moon },
    { id: "anytime", label: "Anytime & Quit Habits", icon: Flame },
  ];

  const levelColors = [
    "var(--kore-surface-2)",
    "rgba(48, 209, 88, 0.25)",
    "rgba(48, 209, 88, 0.48)",
    "rgba(48, 209, 88, 0.72)",
    "#30D158",
  ];

  return (
    <div className="p-4 space-y-4">
      {/* Header + Segmented Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-semibold">Reflection, Habits & Decisions</h2>
          <p className="kore-tabular text-[11px]" style={{ color: "var(--kore-text-secondary)" }}>
            {completedCount}/{wsHabits.length} completed today · {activeDays365}/365 active days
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
              { id: "habits", label: "Routines & Habits" },
              { id: "heatmap", label: "365-Day Heatmap" },
              { id: "reviews", label: "Daily / Weekly Review" },
              { id: "decisions", label: "Decision Journal" },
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

      {/* TAB 1: ROUTINES & HABITS */}
      {tab === "habits" && (
        <div className="space-y-4">
          {/* Inline Add Habit */}
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={habitName}
              onChange={(e) => setHabitName(e.target.value)}
              placeholder="New habit (e.g. 20m mobility, Quit soda)..."
              className="flex-1 min-w-[180px] rounded-lg px-2.5 py-1.5 text-[12px] outline-none"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
              }}
            />
            <select
              value={habitStack}
              onChange={(e) => setHabitStack(e.target.value as RoutineStack)}
              className="rounded-lg px-2 py-1.5 text-[11px] outline-none"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
                color: "var(--kore-text-primary)",
              }}
            >
              <option value="morning">Morning</option>
              <option value="evening">Evening</option>
              <option value="anytime">Anytime</option>
            </select>
            <select
              value={habitKind}
              onChange={(e) => setHabitKind(e.target.value as HabitKind)}
              className="rounded-lg px-2 py-1.5 text-[11px] outline-none"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
                color: "var(--kore-text-primary)",
              }}
            >
              <option value="binary">Binary</option>
              <option value="numeric">Numeric</option>
              <option value="quit">Quit</option>
            </select>
            {habitKind === "numeric" && (
              <>
                <input
                  value={habitTarget}
                  onChange={(e) => setHabitTarget(e.target.value.replace(/\D/g, ""))}
                  className="kore-tabular w-14 rounded-lg px-2 py-1.5 text-[11px] outline-none"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                  }}
                />
                <input
                  value={habitUnit}
                  onChange={(e) => setHabitUnit(e.target.value)}
                  className="w-16 rounded-lg px-2 py-1.5 text-[11px] outline-none"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                  }}
                />
              </>
            )}
            <button
              type="button"
              onClick={handleAddHabit}
              className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-medium text-white whitespace-nowrap cursor-pointer"
              style={{ background: "var(--kore-accent)" }}
            >
              <Plus size={12} /> Add
            </button>
          </div>

          {stackGroups.map((group) => {
            const Icon = group.icon;
            const list = wsHabits.filter((h) => h.stack === group.id);
            if (list.length === 0) return null;
            return (
              <div key={group.id} className="space-y-1.5">
                <div
                  className="flex items-center gap-1.5 text-[11px] font-semibold"
                  style={{ color: "var(--kore-text-secondary)" }}
                >
                  <Icon size={13} style={{ color: "var(--kore-warning)" }} />
                  <span>{group.label}</span>
                </div>
                <div className="space-y-1.5">
                  {list.map((h) => (
                    <div
                      key={h.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-3.5 py-2.5"
                      style={{
                        background: "var(--kore-surface-1)",
                        border: "1px solid var(--kore-border)",
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => toggleHabit(h.id)}
                        className="flex items-center gap-2.5 text-left cursor-pointer min-w-0 flex-1"
                      >
                        {h.doneToday ? (
                          <CheckSquare size={16} style={{ color: "var(--kore-success)" }} />
                        ) : (
                          <Square size={16} style={{ color: "var(--kore-text-muted)" }} />
                        )}
                        <div className="min-w-0">
                          <div
                            className="text-[13px] font-medium truncate"
                            style={{
                              textDecoration: h.doneToday ? "line-through" : "none",
                              color: h.doneToday
                                ? "var(--kore-text-muted)"
                                : "var(--kore-text-primary)",
                            }}
                          >
                            {h.name}
                          </div>
                          <div
                            className="text-[10px] capitalize"
                            style={{ color: "var(--kore-text-muted)" }}
                          >
                            {h.kind}
                            {h.frictionNote ? ` · Note: ${h.frictionNote}` : ""}
                          </div>
                        </div>
                      </button>

                      <div className="kore-tabular flex items-center gap-3 text-[11px] shrink-0">
                        {h.kind === "numeric" && h.targetValue && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => stepNumericHabit(h.id, -5)}
                              className="rounded p-1 cursor-pointer"
                              style={{ background: "var(--kore-surface-2)" }}
                              aria-label="Decrease progress"
                            >
                              <Minus size={11} />
                            </button>
                            <span className="min-w-[64px] text-center font-medium">
                              {h.currentValue}/{h.targetValue} {h.unit}
                            </span>
                            <button
                              type="button"
                              onClick={() => stepNumericHabit(h.id, 5)}
                              className="rounded p-1 cursor-pointer"
                              style={{ background: "var(--kore-surface-2)" }}
                              aria-label="Increase progress"
                            >
                              <Plus size={11} />
                            </button>
                          </div>
                        )}
                        <span
                          className="inline-flex items-center gap-1 font-medium"
                          style={{ color: "var(--kore-warning)" }}
                        >
                          <Flame size={12} /> {h.streak}d
                        </span>
                        <button
                          type="button"
                          disabled={h.graceDaysLeft === 0 || h.doneToday}
                          onClick={() => consumeGraceDay(h.id)}
                          title="Use a Grace Day to protect streak"
                          className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] cursor-pointer disabled:opacity-45"
                          style={{
                            background: "var(--kore-surface-2)",
                            color: "var(--kore-text-secondary)",
                          }}
                        >
                          <Shield size={10} /> Grace {h.graceDaysLeft}/{h.graceDaysMax}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: 365-DAY CONSISTENCY HEATMAP */}
      {tab === "heatmap" && (
        <div
          className="rounded-xl p-4 space-y-3"
          style={{
            background: "var(--kore-surface-1)",
            border: "1px solid var(--kore-border)",
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[13px] font-semibold">
                365-Day Consistency Heatmap
              </div>
              <div
                className="kore-tabular text-[11px]"
                style={{ color: "var(--kore-text-secondary)" }}
              >
                {hoveredDay
                  ? `${hoveredDay.date} · Intensity Level ${hoveredDay.level}/4 (click to adjust)`
                  : `${activeDays365} active days (${Math.round((activeDays365 / 365) * 100)}% consistency)`}
              </div>
            </div>
            <div className="flex items-center gap-1 text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
              <span>Less</span>
              {levelColors.map((col, idx) => (
                <span
                  key={idx}
                  className="inline-block h-2.5 w-2.5 rounded-[2px]"
                  style={{ background: col }}
                />
              ))}
              <span>More</span>
            </div>
          </div>

          <div className="overflow-x-auto pb-1">
            <div
              className="grid gap-[3px]"
              style={{
                gridTemplateRows: "repeat(7, 11px)",
                gridAutoFlow: "column",
                gridAutoColumns: "11px",
              }}
            >
              {heatmapDays.map((day) => (
                <button
                  key={day.date}
                  type="button"
                  onMouseEnter={() => setHoveredDay(day)}
                  onMouseLeave={() => setHoveredDay(null)}
                  onClick={() =>
                    setDomain("heatmapLogs", (prev) => ({
                      ...prev,
                      [day.date]: ((prev[day.date] ?? 0) + 1) % 5,
                    }))
                  }
                  title={`${day.date}: Level ${day.level}/4`}
                  className="h-[11px] w-[11px] rounded-[2px] cursor-pointer transition-transform hover:scale-125"
                  style={{ background: levelColors[day.level] ?? levelColors[0] }}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DAILY / WEEKLY GUIDED REVIEW */}
      {tab === "reviews" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div
            className="rounded-xl p-3.5 space-y-2.5"
            style={{
              background: "var(--kore-surface-1)",
              border: "1px solid var(--kore-border)",
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold">Guided Review Template</span>
              <div
                className="inline-flex items-center gap-1 rounded-lg p-0.5"
                style={{ background: "var(--kore-surface-2)" }}
              >
                {(["daily", "weekly"] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setReviewKind(k)}
                    className="rounded-md px-2 py-0.5 text-[11px] capitalize cursor-pointer"
                    style={{
                      background: reviewKind === k ? "var(--kore-accent)" : "transparent",
                      color: reviewKind === k ? "#FFFFFF" : "var(--kore-text-secondary)",
                    }}
                  >
                    {k}
                  </button>
                ))}
              </div>
            </div>

            <label className="block space-y-1 text-[11px]">
              <span style={{ color: "var(--kore-text-secondary)" }}>Key Wins</span>
              <textarea
                value={wins}
                onChange={(e) => setWins(e.target.value)}
                rows={2}
                placeholder="What shipped or felt energising?"
                className="w-full rounded-lg p-2 text-[12px] outline-none resize-none"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                }}
              />
            </label>
            <label className="block space-y-1 text-[11px]">
              <span style={{ color: "var(--kore-text-secondary)" }}>Friction / Bottlenecks</span>
              <textarea
                value={friction}
                onChange={(e) => setFriction(e.target.value)}
                rows={2}
                placeholder="Where did energy leak?"
                className="w-full rounded-lg p-2 text-[12px] outline-none resize-none"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                }}
              />
            </label>
            <label className="block space-y-1 text-[11px]">
              <span style={{ color: "var(--kore-text-secondary)" }}>Next Focus</span>
              <input
                value={nextFocus}
                onChange={(e) => setNextFocus(e.target.value)}
                placeholder="Single most important outcome next"
                className="w-full rounded-lg px-2.5 py-1.5 text-[12px] outline-none"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                }}
              />
            </label>
            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-1.5 text-[11px]">
                <span style={{ color: "var(--kore-text-secondary)" }}>Energy:</span>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setEnergyScore(n)}
                    className="kore-tabular h-6 w-6 rounded-md text-[11px] font-semibold cursor-pointer"
                    style={{
                      background:
                        energyScore === n
                          ? "var(--kore-accent)"
                          : "var(--kore-surface-2)",
                      color: energyScore === n ? "#FFFFFF" : "var(--kore-text-secondary)",
                    }}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleSaveReview}
                className="rounded-lg px-3 py-1.5 text-[12px] font-medium text-white cursor-pointer"
                style={{ background: "var(--kore-accent)" }}
              >
                Save Review
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-[12px] font-semibold" style={{ color: "var(--kore-text-secondary)" }}>
              Saved Reflections ({wsReviews.length})
            </div>
            {wsReviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-xl p-3 space-y-1"
                style={{
                  background: "var(--kore-surface-1)",
                  border: "1px solid var(--kore-border)",
                }}
              >
                <div className="kore-tabular flex items-center justify-between text-[11px]">
                  <span className="font-semibold capitalize" style={{ color: "var(--kore-accent)" }}>
                    {rev.kind} Review · {rev.date}
                  </span>
                  <span style={{ color: "var(--kore-text-muted)" }}>
                    Energy {rev.energyScore}/5
                  </span>
                </div>
                <p className="text-[12px]">
                  <strong>Wins:</strong> {rev.wins}
                </p>
                <p className="text-[11px]" style={{ color: "var(--kore-text-secondary)" }}>
                  <strong>Friction:</strong> {rev.friction}
                </p>
                <p className="text-[11px]" style={{ color: "var(--kore-text-secondary)" }}>
                  <strong>Next:</strong> {rev.nextFocus}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: DECISION JOURNAL */}
      {tab === "decisions" && (
        <div className="space-y-3.5">
          <div
            className="rounded-xl p-3.5 space-y-2"
            style={{
              background: "var(--kore-surface-1)",
              border: "1px solid var(--kore-border)",
            }}
          >
            <div className="text-[12px] font-semibold">Log Calibrated Decision</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                value={decTitle}
                onChange={(e) => setDecTitle(e.target.value)}
                placeholder="Decision headline"
                className="sm:col-span-2 rounded-lg px-2.5 py-1.5 text-[12px] outline-none"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                }}
              />
              <div className="flex items-center gap-1.5">
                <select
                  value={decHorizon}
                  onChange={(e) => setDecHorizon(Number(e.target.value) as 3 | 6 | 12)}
                  className="flex-1 rounded-lg px-2 py-1.5 text-[11px] outline-none"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                    color: "var(--kore-text-primary)",
                  }}
                >
                  <option value={3}>Review: 3 mo</option>
                  <option value={6}>Review: 6 mo</option>
                  <option value={12}>Review: 12 mo</option>
                </select>
                <input
                  type="number"
                  min={5}
                  max={99}
                  value={decConf}
                  onChange={(e) => setDecConf(Math.min(99, Math.max(5, Number(e.target.value) || 50)))}
                  className="kore-tabular w-14 rounded-lg px-2 py-1.5 text-[11px] outline-none"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                  }}
                />
                <span className="text-[11px]">%</span>
              </div>
            </div>
            <div className="flex gap-2">
              <input
                value={decThesis}
                onChange={(e) => setDecThesis(e.target.value)}
                placeholder="Expected outcome & falsification criteria..."
                className="flex-1 rounded-lg px-2.5 py-1.5 text-[12px] outline-none"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                }}
              />
              <button
                type="button"
                onClick={handleAddDecision}
                className="rounded-lg px-3 py-1.5 text-[12px] font-medium text-white whitespace-nowrap cursor-pointer"
                style={{ background: "var(--kore-accent)" }}
              >
                Log Decision
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {wsDecisions.map((d) => {
              const left = daysUntil(d.calibrationDate);
              return (
                <div
                  key={d.id}
                  className="rounded-xl p-3.5 space-y-1.5"
                  style={{
                    background: "var(--kore-surface-1)",
                    border: "1px solid var(--kore-border)",
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-[13px] font-semibold">
                      <Compass size={14} style={{ color: "var(--kore-accent)" }} />
                      <span>{d.title}</span>
                    </div>
                    <span
                      className="kore-tabular text-[11px] font-semibold"
                      style={{
                        color:
                          d.status === "calibrated"
                            ? "var(--kore-success)"
                            : left <= 14
                              ? "var(--kore-warning)"
                              : "var(--kore-accent)",
                      }}
                    >
                      {d.status === "calibrated"
                        ? "Calibrated"
                        : `Calibration in ${Math.max(0, left)}d`}
                    </span>
                  </div>
                  <p className="text-[12px]" style={{ color: "var(--kore-text-secondary)" }}>
                    {d.thesis}
                  </p>
                  <div className="kore-tabular flex items-center justify-between text-[11px]" style={{ color: "var(--kore-text-muted)" }}>
                    <span>
                      Confidence: {d.confidencePct}% · Horizon: {d.horizonMonths}m · Check: {d.calibrationDate}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDomain("decisions", (prev) =>
                          prev.map((item) =>
                            item.id === d.id
                              ? {
                                  ...item,
                                  status:
                                    item.status === "calibrated" ? "open" : "calibrated",
                                }
                              : item,
                          ),
                        )
                      }
                      className="cursor-pointer hover:underline"
                      style={{ color: "var(--kore-accent)" }}
                    >
                      {d.status === "calibrated" ? "Reopen" : "Mark Calibrated"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
