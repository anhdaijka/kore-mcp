import { useMemo, useState } from "react";
import { Dumbbell, Film, Plus, Star } from "lucide-react";
import {
  ryotAdapter,
  type RyotExerciseSet,
  type RyotMediaType,
} from "../../lib/connectors/ryot";
import { useSatelliteQuery } from "../../lib/query/useSatelliteQuery";
import { useConnectorMode } from "../../kernel/useConnectorMode";
import { SatelliteWindowShell } from "./SatelliteWindowShell";

const MEDIA_TYPES: Array<{ id: "all" | RyotMediaType; label: string }> = [
  { id: "all", label: "All (8 Types)" },
  { id: "book", label: "Books" },
  { id: "movie", label: "Movies" },
  { id: "tv", label: "TV" },
  { id: "game", label: "Games" },
  { id: "anime", label: "Anime" },
  { id: "manga", label: "Manga" },
  { id: "podcast", label: "Podcasts" },
  { id: "music", label: "Music" },
];

function computeSessionVolumeKg(exercises: RyotExerciseSet[]): number {
  return exercises.reduce((acc, ex) => acc + ex.sets * ex.reps * ex.weightKg, 0);
}

export function RyotFitnessMediaApp() {
  const endpoint = useConnectorMode((s) => s.getEndpoint("ryot"));
  const { data: snapshot, status, asOf, warning, isFetching, refetch } = useSatelliteQuery(
    ryotAdapter,
    "ryot",
  );

  const [tab, setTab] = useState<"gym" | "media">("gym");
  const [mediaFilter, setMediaFilter] = useState<"all" | RyotMediaType>("all");
  const [progressOverrides, setProgressOverrides] = useState<Record<string, number>>({});
  const [extraExercises, setExtraExercises] = useState<Record<string, RyotExerciseSet[]>>({});

  // Quick exercise logger state
  const [exerciseName, setExerciseName] = useState("");
  const [sets, setSets] = useState("3");
  const [reps, setReps] = useState("10");
  const [weightKg, setWeightKg] = useState("40");

  const workouts = useMemo(
    () =>
      (snapshot?.workouts ?? []).map((wk) => ({
        ...wk,
        exercises: [...wk.exercises, ...(extraExercises[wk.id] ?? [])],
      })),
    [snapshot, extraExercises],
  );

  const weeklyVolumeKg = useMemo(
    () => workouts.reduce((sum, wk) => sum + computeSessionVolumeKg(wk.exercises), 0),
    [workouts],
  );

  const goalKg = snapshot?.weeklyVolumeGoalKg ?? 28000;
  const volumePct = Math.min(100, Math.round((weeklyVolumeKg / goalKg) * 100));

  const filteredMedia = useMemo(() => {
    const items = (snapshot?.media ?? []).map((item) => ({
      ...item,
      progressPct: progressOverrides[item.id] ?? item.progressPct,
    }));
    if (mediaFilter === "all") return items;
    return items.filter((m) => m.type === mediaFilter);
  }, [snapshot, mediaFilter, progressOverrides]);

  const handleLogSet = () => {
    const firstWorkout = workouts[0];
    if (!firstWorkout || !exerciseName.trim()) return;
    const s = Math.max(1, Number(sets) || 1);
    const r = Math.max(1, Number(reps) || 1);
    const w = Math.max(0, Number(weightKg) || 0);
    setExtraExercises((prev) => ({
      ...prev,
      [firstWorkout.id]: [
        ...(prev[firstWorkout.id] ?? []),
        { name: exerciseName.trim(), sets: s, reps: r, weightKg: w },
      ],
    }));
    setExerciseName("");
  };

  const handleStepProgress = (id: string, current: number) => {
    const next = Math.min(100, current + 10);
    setProgressOverrides((prev) => ({ ...prev, [id]: next }));
  };

  return (
    <SatelliteWindowShell
      icon="dumbbell"
      accentColor="#10B981"
      title="Ryot Fitness & Media"
      subtitle="Workout splits & tonnage tracker · 8-type media shelf with highlights"
      status={status}
      asOf={asOf}
      originalAppUrl={endpoint || "http://localhost:8000"}
      onRefresh={() => void refetch()}
      isFetching={isFetching}
      warning={warning}
      footer={
        <span>
          <strong>Non-Medical Notice:</strong> Training volume, RPE, and fitness logs are personal
          tracking records only and do not constitute medical, physiotherapy, or clinical advice.
        </span>
      }
    >
      <div className="p-4 space-y-4">
        {/* Segmented Control */}
        <div
          className="inline-flex rounded-xl p-1"
          style={{
            background: "var(--kore-surface-2)",
            border: "1px solid var(--kore-border)",
          }}
        >
          <button
            type="button"
            onClick={() => setTab("gym")}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium cursor-pointer"
            style={{
              background: tab === "gym" ? "var(--kore-accent)" : "transparent",
              color: tab === "gym" ? "#FFFFFF" : "var(--kore-text-secondary)",
            }}
          >
            <Dumbbell size={12} />
            <span>Gym Split & Volume</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("media")}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium cursor-pointer"
            style={{
              background: tab === "media" ? "var(--kore-accent)" : "transparent",
              color: tab === "media" ? "#FFFFFF" : "var(--kore-text-secondary)",
            }}
          >
            <Film size={12} />
            <span>8-Type Media Shelf ({snapshot?.media.length ?? 0})</span>
          </button>
        </div>

        {/* GYM TAB */}
        {tab === "gym" && (
          <div className="space-y-4">
            {/* Weekly Tonnage Banner */}
            <div
              className="rounded-xl p-4 space-y-2.5"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
              }}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <div className="text-[11px]" style={{ color: "var(--kore-text-secondary)" }}>
                    Weekly Training Volume (Tonnage)
                  </div>
                  <div className="kore-tabular text-[22px] font-semibold mt-0.5">
                    {weeklyVolumeKg.toLocaleString("en-US")} kg
                    <span
                      className="text-[12px] font-normal ml-1.5"
                      style={{ color: "var(--kore-text-muted)" }}
                    >
                      / {goalKg.toLocaleString("en-US")} kg goal
                    </span>
                  </div>
                </div>
                <span
                  className="kore-tabular rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                  style={{
                    background: "rgba(16, 185, 129, 0.16)",
                    color: "var(--kore-success)",
                  }}
                >
                  {volumePct}% of target · {workouts.length} sessions
                </span>
              </div>
              <div
                className="h-2 rounded-full overflow-hidden"
                style={{ background: "var(--kore-surface-3)" }}
              >
                <div
                  className="h-full rounded-full"
                  style={{ width: `${volumePct}%`, background: "#10B981" }}
                />
              </div>
            </div>

            {/* Quick Set Logger into Latest Split */}
            <div
              className="rounded-xl p-3 flex flex-wrap items-center gap-2"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
              }}
            >
              <input
                value={exerciseName}
                onChange={(e) => setExerciseName(e.target.value)}
                placeholder="Add exercise to latest session..."
                className="flex-1 min-w-[160px] rounded-lg px-2.5 py-1.5 text-[11px] outline-none"
                style={{
                  background: "var(--kore-surface-1)",
                  border: "1px solid var(--kore-border)",
                }}
              />
              <input
                type="number"
                min={1}
                value={sets}
                onChange={(e) => setSets(e.target.value)}
                aria-label="Sets"
                className="kore-tabular w-14 rounded-lg px-2 py-1.5 text-[11px] outline-none"
                style={{
                  background: "var(--kore-surface-1)",
                  border: "1px solid var(--kore-border)",
                }}
              />
              <span className="text-[11px]" style={{ color: "var(--kore-text-muted)" }}>
                ×
              </span>
              <input
                type="number"
                min={1}
                value={reps}
                onChange={(e) => setReps(e.target.value)}
                aria-label="Reps"
                className="kore-tabular w-14 rounded-lg px-2 py-1.5 text-[11px] outline-none"
                style={{
                  background: "var(--kore-surface-1)",
                  border: "1px solid var(--kore-border)",
                }}
              />
              <span className="text-[11px]" style={{ color: "var(--kore-text-muted)" }}>
                @
              </span>
              <input
                type="number"
                min={0}
                step={2.5}
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                aria-label="Weight in kg"
                className="kore-tabular w-16 rounded-lg px-2 py-1.5 text-[11px] outline-none"
                style={{
                  background: "var(--kore-surface-1)",
                  border: "1px solid var(--kore-border)",
                }}
              />
              <span className="text-[11px]" style={{ color: "var(--kore-text-muted)" }}>
                kg
              </span>
              <button
                type="button"
                onClick={handleLogSet}
                disabled={!exerciseName.trim()}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-white cursor-pointer disabled:opacity-40"
                style={{ background: "var(--kore-accent)" }}
              >
                <Plus size={12} />
                <span>Log Set</span>
              </button>
            </div>

            {/* Workout Sessions */}
            <div className="space-y-3">
              {workouts.map((wk) => {
                const sessionVol = computeSessionVolumeKg(wk.exercises);
                return (
                  <div
                    key={wk.id}
                    className="rounded-xl p-3.5 space-y-2.5"
                    style={{
                      background: "var(--kore-surface-2)",
                      border: "1px solid var(--kore-border)",
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-[13px] font-semibold">{wk.splitName}</div>
                        <div className="text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
                          {wk.date} · {wk.durationMin} min · RPE {wk.rpe}
                        </div>
                      </div>
                      <span
                        className="kore-tabular rounded-lg px-2 py-0.5 text-[11px] font-medium"
                        style={{ background: "var(--kore-surface-3)" }}
                      >
                        {sessionVol.toLocaleString("en-US")} kg total
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {wk.exercises.map((ex, idx) => (
                        <div
                          key={`${wk.id}-${ex.name}-${idx}`}
                          className="rounded-lg px-2.5 py-1.5 flex items-center justify-between text-[11px]"
                          style={{ background: "var(--kore-surface-1)" }}
                        >
                          <span className="truncate pr-2">{ex.name}</span>
                          <span
                            className="kore-tabular shrink-0 font-medium"
                            style={{ color: "var(--kore-text-secondary)" }}
                          >
                            {ex.sets}×{ex.reps} · {ex.weightKg}kg
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 8-TYPE MEDIA SHELF TAB */}
        {tab === "media" && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {MEDIA_TYPES.map((mt) => {
                const active = mediaFilter === mt.id;
                return (
                  <button
                    key={mt.id}
                    type="button"
                    onClick={() => setMediaFilter(mt.id)}
                    className="rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer"
                    style={{
                      background: active ? "var(--kore-accent)" : "var(--kore-surface-2)",
                      color: active ? "#FFFFFF" : "var(--kore-text-secondary)",
                    }}
                  >
                    {mt.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredMedia.map((item) => (
                <article
                  key={item.id}
                  className="rounded-xl p-3.5 space-y-2.5 flex flex-col justify-between"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                  }}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span
                          className="inline-block rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider mb-1"
                          style={{
                            background: "var(--kore-surface-3)",
                            color: "#34D399",
                          }}
                        >
                          {item.type}
                        </span>
                        <h3 className="text-[13px] font-semibold leading-snug">{item.title}</h3>
                        <div className="text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
                          {item.creator} · {item.progressLabel}
                        </div>
                      </div>
                      {item.rating !== null && (
                        <span
                          className="kore-tabular inline-flex items-center gap-0.5 text-[11px] font-medium shrink-0"
                          style={{ color: "var(--kore-warning)" }}
                        >
                          <Star size={11} />
                          <span>{item.rating}</span>
                        </span>
                      )}
                    </div>

                    <p
                      className="rounded-lg px-2.5 py-1.5 text-[11px] italic"
                      style={{
                        background: "var(--kore-surface-1)",
                        color: "var(--kore-text-secondary)",
                      }}
                    >
                      “{item.highlight}”
                    </p>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span style={{ color: "var(--kore-text-muted)" }}>
                        {item.progressPct >= 100 ? "Completed" : item.status}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="kore-tabular font-medium">{item.progressPct}%</span>
                        {item.progressPct < 100 && (
                          <button
                            type="button"
                            onClick={() => handleStepProgress(item.id, item.progressPct)}
                            className="rounded px-1.5 py-0.5 text-[10px] font-medium cursor-pointer hover:opacity-90"
                            style={{
                              background: "var(--kore-surface-3)",
                              color: "var(--kore-accent)",
                            }}
                          >
                            +10%
                          </button>
                        )}
                      </div>
                    </div>
                    <div
                      className="h-1.5 rounded-full overflow-hidden"
                      style={{ background: "var(--kore-surface-3)" }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${item.progressPct}%`,
                          background: item.progressPct >= 100 ? "#10B981" : "var(--kore-accent)",
                        }}
                      />
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>
    </SatelliteWindowShell>
  );
}
