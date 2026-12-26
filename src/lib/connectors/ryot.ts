import type { SatelliteAdapter } from "./types";

export interface RyotExerciseSet {
  name: string;
  sets: number;
  reps: number;
  weightKg: number;
}

export interface RyotWorkoutSession {
  id: string;
  date: string;
  splitName: string;
  durationMin: number;
  rpe: number;
  exercises: RyotExerciseSet[];
}

export type RyotMediaType =
  | "book"
  | "movie"
  | "tv"
  | "game"
  | "anime"
  | "manga"
  | "podcast"
  | "music";

export interface RyotMediaItem {
  id: string;
  title: string;
  creator: string;
  type: RyotMediaType;
  progressPct: number;
  progressLabel: string;
  status: "In Progress" | "Completed" | "Queued";
  rating: number | null;
  highlight: string;
}

export interface RyotSnapshot {
  weeklyVolumeGoalKg: number;
  workouts: RyotWorkoutSession[];
  media: RyotMediaItem[];
}

export const MOCK_RYOT_SNAPSHOT: RyotSnapshot = {
  weeklyVolumeGoalKg: 28000,
  workouts: [
    {
      id: "wk-1",
      date: "2026-12-25",
      splitName: "Upper Power (Push/Pull)",
      durationMin: 62,
      rpe: 8,
      exercises: [
        { name: "Incline Dumbbell Press", sets: 4, reps: 8, weightKg: 32 },
        { name: "Weighted Pull-Ups", sets: 4, reps: 8, weightKg: 82 },
        { name: "Chest-Supported Row", sets: 3, reps: 10, weightKg: 65 },
        { name: "Overhead Cable Tricep Ext", sets: 3, reps: 12, weightKg: 27.5 },
      ],
    },
    {
      id: "wk-2",
      date: "2026-12-23",
      splitName: "Lower Hypertrophy",
      durationMin: 58,
      rpe: 8.5,
      exercises: [
        { name: "Barbell Back Squat", sets: 4, reps: 6, weightKg: 110 },
        { name: "Romanian Deadlift", sets: 4, reps: 8, weightKg: 95 },
        { name: "Bulgarian Split Squat", sets: 3, reps: 10, weightKg: 24 },
        { name: "Standing Calf Raise", sets: 4, reps: 15, weightKg: 60 },
      ],
    },
    {
      id: "wk-3",
      date: "2026-12-21",
      splitName: "Conditioning & Posterior Chain",
      durationMin: 48,
      rpe: 7.5,
      exercises: [
        { name: "Trap Bar Deadlift", sets: 3, reps: 6, weightKg: 130 },
        { name: "Kettlebell Swings", sets: 4, reps: 20, weightKg: 24 },
        { name: "Face Pulls", sets: 4, reps: 15, weightKg: 22.5 },
      ],
    },
  ],
  media: [
    {
      id: "med-1",
      title: "Designing Data-Intensive Applications",
      creator: "Martin Kleppmann",
      type: "book",
      progressPct: 74,
      progressLabel: "Ch. 9 / 12 · p. 412",
      status: "In Progress",
      rating: 5,
      highlight: "Linearizability gives a recency guarantee on reads and writes of a single object.",
    },
    {
      id: "med-2",
      title: "Arrival",
      creator: "Denis Villeneuve",
      type: "movie",
      progressPct: 100,
      progressLabel: "116 min · Rewatch",
      status: "Completed",
      rating: 5,
      highlight: "Non-linear orthographic communication shapes perception of time.",
    },
    {
      id: "med-3",
      title: "Severance (Season 2)",
      creator: "Dan Erickson",
      type: "tv",
      progressPct: 60,
      progressLabel: "S02E06 / E10",
      status: "In Progress",
      rating: 4.5,
      highlight: "Minimalist brutalist office set design mirrors emotional compartmentalization.",
    },
    {
      id: "med-4",
      title: "Hades II",
      creator: "Supergiant Games",
      type: "game",
      progressPct: 48,
      progressLabel: "24.5 hrs · Surface Run",
      status: "In Progress",
      rating: 4.5,
      highlight: "Tight cast-loop combat rewards positioning discipline over button mashing.",
    },
    {
      id: "med-5",
      title: "Frieren: Beyond Journey's End",
      creator: "Madhouse",
      type: "anime",
      progressPct: 100,
      progressLabel: "28 / 28 eps",
      status: "Completed",
      rating: 5,
      highlight: "Quiet pacing lets grief, mentorship, and memory linger naturally.",
    },
    {
      id: "med-6",
      title: "Vagabond (VizBig Vol. 7)",
      creator: "Takehiko Inoue",
      type: "manga",
      progressPct: 58,
      progressLabel: "Ch. 189 / 327",
      status: "In Progress",
      rating: 5,
      highlight: "Brushwork transitions from jagged tension to open stillness during the farming arc.",
    },
    {
      id: "med-7",
      title: "Acquired — TSMC Deep Dive",
      creator: "Ben Gilbert & David Rosenthal",
      type: "podcast",
      progressPct: 82,
      progressLabel: "3h 18m / 4h 02m",
      status: "In Progress",
      rating: 4.5,
      highlight: "Pure-play foundry trust: never competing with customers unlocked compounding capex.",
    },
    {
      id: "med-8",
      title: "Selected Ambient Works 85-92",
      creator: "Aphex Twin",
      type: "music",
      progressPct: 100,
      progressLabel: "13 / 13 tracks · Focus Rotation",
      status: "Completed",
      rating: 5,
      highlight: "Xtal & Heliosphan remain benchmark deep-work soundscapes.",
    },
  ],
};

export const ryotAdapter: SatelliteAdapter<RyotSnapshot> = {
  id: "ryot",
  fetch: async (mode, endpointUrl) => {
    if (mode === "live" && endpointUrl) {
      try {
        const res = await fetch(`${endpointUrl.replace(/\/$/, "")}/graphql`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: "{ userAnalytics { id } }" }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as RyotSnapshot;
        return { data, source: "live", status: "live", asOf: new Date().toISOString() };
      } catch (err) {
        return {
          data: MOCK_RYOT_SNAPSHOT,
          source: "mock",
          status: "offline",
          asOf: new Date().toISOString(),
          warning: `Ryot unreachable (${err instanceof Error ? err.message : "error"}); showing mock data.`,
        };
      }
    }
    return {
      data: MOCK_RYOT_SNAPSHOT,
      source: "mock",
      status: "mock",
      asOf: "2026-12-26T15:00:00Z",
    };
  },
};
