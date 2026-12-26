import { useState } from "react";
import { CheckSquare, Square, Flame, Compass } from "lucide-react";

interface Habit {
  id: string;
  name: string;
  streak: number;
  graceDaysLeft: number;
  doneToday: boolean;
}

const INITIAL_HABITS: Habit[] = [
  { id: "h-1", name: "Morning sunlight & water", streak: 14, graceDaysLeft: 2, doneToday: true },
  { id: "h-2", name: "30m deep learning (FSRS)", streak: 9, graceDaysLeft: 1, doneToday: false },
  { id: "h-3", name: "Zero-inbox triage", streak: 6, graceDaysLeft: 2, doneToday: false },
  { id: "h-4", name: "Evening reflection note", streak: 11, graceDaysLeft: 2, doneToday: false },
];

export function ReflectionHabitsApp() {
  const [habits, setHabits] = useState<Habit[]>(INITIAL_HABITS);
  const [reflection, setReflection] = useState(
    "Kept architecture scope lean by separating AGPL satellites behind contract-only connectors.",
  );

  const toggleHabit = (id: string) => {
    setHabits((prev) =>
      prev.map((h) =>
        h.id === id
          ? { ...h, doneToday: !h.doneToday, streak: h.doneToday ? Math.max(0, h.streak - 1) : h.streak + 1 }
          : h,
      ),
    );
  };

  const completed = habits.filter((h) => h.doneToday).length;

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[15px] font-semibold">Reflection, Habits & Decisions</h2>
          <p className="text-[11px]" style={{ color: "var(--kore-text-secondary)" }}>
            Grace-day streaks & calibration journal
          </p>
        </div>
        <span
          className="kore-tabular rounded-full px-2.5 py-0.5 text-[11px] font-medium"
          style={{ background: "rgba(255,159,10,0.16)", color: "var(--kore-warning)" }}
        >
          {completed}/{habits.length} Today
        </span>
      </div>

      {/* Routine Checklist */}
      <div className="space-y-2">
        {habits.map((h) => (
          <button
            key={h.id}
            type="button"
            onClick={() => toggleHabit(h.id)}
            className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left hover:bg-white/10 cursor-pointer"
            style={{ background: "var(--kore-surface-1)", border: "1px solid var(--kore-border)" }}
          >
            <div className="flex items-center gap-2.5">
              {h.doneToday ? (
                <CheckSquare size={16} style={{ color: "var(--kore-success)" }} />
              ) : (
                <Square size={16} style={{ color: "var(--kore-text-muted)" }} />
              )}
              <span
                className="text-[13px] font-medium"
                style={{
                  textDecoration: h.doneToday ? "line-through" : "none",
                  color: h.doneToday ? "var(--kore-text-muted)" : "var(--kore-text-primary)",
                }}
              >
                {h.name}
              </span>
            </div>
            <div className="kore-tabular flex items-center gap-3 text-[11px]">
              <span className="inline-flex items-center gap-1" style={{ color: "var(--kore-warning)" }}>
                <Flame size={12} /> {h.streak}d
              </span>
              <span style={{ color: "var(--kore-text-muted)" }}>Grace: {h.graceDaysLeft}</span>
            </div>
          </button>
        ))}
      </div>

      {/* Daily Reflection */}
      <div className="space-y-1.5">
        <label className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--kore-text-muted)" }}>
          Daily Reflection
        </label>
        <textarea
          value={reflection}
          onChange={(e) => setReflection(e.target.value)}
          rows={3}
          className="w-full rounded-xl p-3 text-[12px] outline-none resize-none"
          style={{
            background: "var(--kore-surface-2)",
            border: "1px solid var(--kore-border)",
            color: "var(--kore-text-primary)",
          }}
        />
      </div>

      {/* Decision Journal */}
      <div
        className="rounded-xl p-3.5 space-y-1.5"
        style={{ background: "var(--kore-surface-1)", border: "1px solid var(--kore-border)" }}
      >
        <div className="flex items-center gap-1.5 text-[12px] font-semibold">
          <Compass size={14} style={{ color: "var(--kore-accent)" }} />
          <span>Decision Journal · Next Review in 90d</span>
        </div>
        <p className="text-[12px]" style={{ color: "var(--kore-text-secondary)" }}>
          “Adopt Supabase-first MCP Gateway instead of running separate always-on Node gateway server.”
        </p>
        <div className="text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
          Confidence: 85% · Calibration check scheduled: 2027-03-26
        </div>
      </div>
    </div>
  );
}
