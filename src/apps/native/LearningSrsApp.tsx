import { useMemo, useState } from "react";
import {
  createEmptyCard,
  fsrs,
  generatorParameters,
  Rating,
  type Card,
} from "ts-fsrs";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Circle,
  Download,
  Plus,
  RotateCcw,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { useKoreRepository } from "../../lib/repositories/useKoreRepository";
import { useWindowManagerStore } from "../../kernel/useWindowManagerStore";
import type {
  LearningRoadmap,
  MistakeEntry,
  SerializedFsrsCard,
  StudyFlashcard,
} from "../../lib/repositories/types";
import { exportAnkiCsv, parseAnkiCsv } from "../../lib/utils/ankiCsv";

type LearningTab = "review" | "roadmaps" | "mistakes" | "csv";

const LEECH_LAPSES_THRESHOLD = 4;
const scheduler = fsrs(generatorParameters({ request_retention: 0.9 }));

function deserializeCard(s: SerializedFsrsCard): Card {
  const base = createEmptyCard(new Date(s.due));
  return {
    ...base,
    due: new Date(s.due),
    stability: s.stability,
    difficulty: s.difficulty,
    elapsed_days: s.elapsed_days,
    scheduled_days: s.scheduled_days,
    reps: s.reps,
    lapses: s.lapses,
    state: s.state,
    last_review: s.last_review ? new Date(s.last_review) : undefined,
  };
}

function serializeCard(c: Card): SerializedFsrsCard {
  return {
    due: c.due.toISOString(),
    stability: c.stability,
    difficulty: c.difficulty,
    elapsed_days: c.elapsed_days,
    scheduled_days: c.scheduled_days,
    reps: c.reps,
    lapses: c.lapses,
    state: c.state,
    last_review: c.last_review ? c.last_review.toISOString() : undefined,
  };
}

function formatIntervalPreview(due: Date, now: Date): string {
  const diffMin = Math.max(1, Math.round((due.getTime() - now.getTime()) / 60_000));
  if (diffMin < 60) return `${diffMin}m`;
  const diffHours = Math.round(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h`;
  const diffDays = Math.round(diffHours / 24);
  return `${diffDays}d`;
}

function daysUntilDate(isoDate: string): number {
  const target = new Date(`${isoDate}T00:00:00Z`).getTime();
  const today = new Date("2026-12-26T00:00:00Z").getTime();
  return Math.ceil((target - today) / 86_400_000);
}

export function LearningSrsApp() {
  const activeWorkspace = useWindowManagerStore((s) => s.activeWorkspace);
  const flashcards = useKoreRepository((s) => s.flashcards);
  const roadmaps = useKoreRepository((s) => s.roadmaps);
  const mistakes = useKoreRepository((s) => s.mistakes);
  const setDomain = useKoreRepository((s) => s.setDomain);

  const [tab, setTab] = useState<LearningTab>("review");
  const [selectedDeck, setSelectedDeck] = useState<string>("all");
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [lastScheduled, setLastScheduled] = useState<string | null>(null);

  // Add card form
  const [showAddCard, setShowAddCard] = useState(false);
  const [newFront, setNewFront] = useState("");
  const [newBack, setNewBack] = useState("");
  const [newDeck, setNewDeck] = useState("KoreMCP Architecture");

  // Add roadmap form
  const [rmTitle, setRmTitle] = useState("");
  const [rmGoal, setRmGoal] = useState("");
  const [rmExamDate, setRmExamDate] = useState("2027-03-15");

  // Add mistake form
  const [mkTopic, setMkTopic] = useState("");
  const [mkText, setMkText] = useState("");
  const [mkFix, setMkFix] = useState("");

  // CSV import text
  const [csvDraft, setCsvDraft] = useState(
    'front,back,deck,tags\n"What is FSRS?","Free Spaced Repetition Scheduler based on memory stability and difficulty.","Learning Science","srs memory"',
  );

  const wsCards = useMemo(
    () => flashcards.filter((c) => c.workspaceId === activeWorkspace),
    [flashcards, activeWorkspace],
  );
  const wsRoadmaps = useMemo(
    () => roadmaps.filter((r) => r.workspaceId === activeWorkspace),
    [roadmaps, activeWorkspace],
  );
  const wsMistakes = useMemo(
    () => mistakes.filter((m) => m.workspaceId === activeWorkspace),
    [mistakes, activeWorkspace],
  );

  const decks = useMemo(
    () => Array.from(new Set(wsCards.map((c) => c.deck))).sort(),
    [wsCards],
  );

  const filteredCards = useMemo(
    () =>
      selectedDeck === "all"
        ? wsCards
        : wsCards.filter((c) => c.deck === selectedDeck),
    [wsCards, selectedDeck],
  );

  const leechCount = useMemo(
    () => wsCards.filter((c) => c.fsrs.lapses >= LEECH_LAPSES_THRESHOLD).length,
    [wsCards],
  );

  const active = filteredCards.length > 0 ? filteredCards[index % filteredCards.length] : undefined;

  const gradePreview = useMemo(() => {
    if (!active) return null;
    const now = new Date();
    const card = deserializeCard(active.fsrs);
    return { now, record: scheduler.repeat(card, now) };
  }, [active]);

  const handleGrade = (grade: Rating.Again | Rating.Hard | Rating.Good | Rating.Easy) => {
    if (!active) return;
    const now = new Date();
    const record = scheduler.repeat(deserializeCard(active.fsrs), now);
    const nextCard = record[grade].card;
    const serialized = serializeCard(nextCard);

    setDomain("flashcards", (prev) =>
      prev.map((c) => (c.id === active.id ? { ...c, fsrs: serialized } : c)),
    );

    if (grade === Rating.Again) {
      const existing = wsMistakes.find((m) => m.mistake === active.front);
      if (existing) {
        setDomain("mistakes", (prev) =>
          prev.map((m) =>
            m.id === existing.id
              ? { ...m, occurrences: m.occurrences + 1, resolved: false }
              : m,
          ),
        );
      } else {
        const entry: MistakeEntry = {
          id: `mk-${Date.now()}`,
          workspaceId: activeWorkspace,
          topic: active.deck,
          mistake: active.front,
          correction: active.back,
          occurrences: 1,
          resolved: false,
          createdAt: new Date().toISOString().slice(0, 10),
        };
        setDomain("mistakes", (prev) => [entry, ...prev]);
      }
    }

    setLastScheduled(
      `Scheduled (${Rating[grade]}): next due in ${formatIntervalPreview(nextCard.due, now)} (${nextCard.due.toLocaleDateString()})`,
    );
    setRevealed(false);
    setIndex((i) => i + 1);
  };

  const handleAddCard = () => {
    if (!newFront.trim() || !newBack.trim()) return;
    const created: StudyFlashcard = {
      id: `fc-${Date.now()}`,
      workspaceId: activeWorkspace,
      deck: newDeck.trim() || "General",
      front: newFront.trim(),
      back: newBack.trim(),
      tags: ["custom"],
      fsrs: serializeCard(createEmptyCard(new Date())),
    };
    setDomain("flashcards", (prev) => [created, ...prev]);
    setNewFront("");
    setNewBack("");
    setShowAddCard(false);
    toast.success("Added flashcard to FSRS queue.");
  };

  const handleToggleMilestone = (roadmapId: string, milestoneId: string) => {
    setDomain("roadmaps", (prev) =>
      prev.map((rm) => {
        if (rm.id !== roadmapId) return rm;
        const milestones = rm.milestones.map((m) =>
          m.id === milestoneId ? { ...m, done: !m.done } : m,
        );
        const doneCount = milestones.filter((m) => m.done).length;
        const progressPct = Math.round(
          (doneCount / Math.max(1, milestones.length)) * 100,
        );
        return { ...rm, milestones, progressPct };
      }),
    );
  };

  const handleAddRoadmap = () => {
    if (!rmTitle.trim()) return;
    const created: LearningRoadmap = {
      id: `rm-${Date.now()}`,
      workspaceId: activeWorkspace,
      title: rmTitle.trim(),
      goal: rmGoal.trim() || "Complete exam milestone",
      examDate: rmExamDate || "2027-03-15",
      progressPct: 0,
      milestones: [
        { id: `ms-${Date.now()}-1`, label: "Core theory & notes", done: false },
        { id: `ms-${Date.now()}-2`, label: "Practice exam & mistake review", done: false },
      ],
    };
    setDomain("roadmaps", (prev) => [created, ...prev]);
    setRmTitle("");
    setRmGoal("");
    toast.success("Created learning roadmap.");
  };

  const handleAddMistake = () => {
    if (!mkText.trim() || !mkFix.trim()) return;
    const created: MistakeEntry = {
      id: `mk-${Date.now()}`,
      workspaceId: activeWorkspace,
      topic: mkTopic.trim() || "General",
      mistake: mkText.trim(),
      correction: mkFix.trim(),
      occurrences: 1,
      resolved: false,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setDomain("mistakes", (prev) => [created, ...prev]);
    setMkTopic("");
    setMkText("");
    setMkFix("");
    toast.success("Logged entry to Mistake Bank.");
  };

  const handleImportCsv = () => {
    const parsed = parseAnkiCsv(csvDraft, selectedDeck === "all" ? "Anki Import" : selectedDeck);
    if (parsed.length === 0) {
      toast.error("No valid front,back rows found in CSV.");
      return;
    }
    const nowCard = serializeCard(createEmptyCard(new Date()));
    const created: StudyFlashcard[] = parsed.map((row, idx) => ({
      id: `fc-csv-${Date.now()}-${idx}`,
      workspaceId: activeWorkspace,
      deck: row.deck,
      front: row.front,
      back: row.back,
      tags: row.tags,
      fsrs: nowCard,
    }));
    setDomain("flashcards", (prev) => [...created, ...prev]);
    toast.success(`Imported ${created.length} flashcard(s) from Anki CSV.`);
    setTab("review");
  };

  const handleExportCsv = () => {
    const csv = exportAnkiCsv(
      wsCards.map((c) => ({
        front: c.front,
        back: c.back,
        deck: c.deck,
        tags: c.tags,
      })),
    );
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `koremcp-fsrs-${activeWorkspace}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${wsCards.length} flashcards to Anki CSV.`);
  };

  return (
    <div className="p-4 space-y-4">
      {/* Header + Segmented Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-semibold">Learning & SRS (ts-fsrs)</h2>
          <p className="kore-tabular text-[11px]" style={{ color: "var(--kore-text-secondary)" }}>
            Retention target 90% · {wsCards.length} cards · {leechCount} leech flagged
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
              { id: "review", label: "Review" },
              { id: "roadmaps", label: `Roadmaps (${wsRoadmaps.length})` },
              { id: "mistakes", label: `Mistake Bank (${wsMistakes.length})` },
              { id: "csv", label: "Anki CSV" },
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

      {/* TAB 1: REVIEW SESSION */}
      {tab === "review" && (
        <div className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <select
              value={selectedDeck}
              onChange={(e) => {
                setSelectedDeck(e.target.value);
                setIndex(0);
                setRevealed(false);
              }}
              className="rounded-lg px-2.5 py-1.5 text-[12px] outline-none"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
                color: "var(--kore-text-primary)",
              }}
            >
              <option value="all">All Decks ({wsCards.length})</option>
              {decks.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowAddCard((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap cursor-pointer"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
              }}
            >
              <Plus size={12} /> New Card
            </button>
          </div>

          {showAddCard && (
            <div
              className="rounded-xl p-3 space-y-2"
              style={{
                background: "var(--kore-surface-1)",
                border: "1px solid var(--kore-accent)",
              }}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  value={newDeck}
                  onChange={(e) => setNewDeck(e.target.value)}
                  placeholder="Deck name"
                  className="rounded-lg px-2.5 py-1.5 text-[12px] outline-none"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                  }}
                />
                <input
                  value={newFront}
                  onChange={(e) => setNewFront(e.target.value)}
                  placeholder="Question / Front prompt"
                  className="rounded-lg px-2.5 py-1.5 text-[12px] outline-none"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                  }}
                />
              </div>
              <textarea
                value={newBack}
                onChange={(e) => setNewBack(e.target.value)}
                rows={2}
                placeholder="Answer / Back explanation"
                className="w-full rounded-lg px-2.5 py-1.5 text-[12px] outline-none resize-none"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                }}
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddCard(false)}
                  className="rounded-lg px-2.5 py-1 text-[11px] cursor-pointer"
                  style={{ background: "var(--kore-surface-2)" }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleAddCard}
                  className="rounded-lg px-3 py-1 text-[11px] font-medium text-white cursor-pointer"
                  style={{ background: "var(--kore-accent)" }}
                >
                  Save Card
                </button>
              </div>
            </div>
          )}

          {active ? (
            <div
              className="rounded-2xl p-5 min-h-[210px] flex flex-col justify-between gap-4"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border-strong)",
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span style={{ color: "var(--kore-text-muted)" }}>
                  {active.deck} · Card {(index % filteredCards.length) + 1}/{filteredCards.length}
                </span>
                <div className="kore-tabular flex items-center gap-2">
                  {active.fsrs.lapses >= LEECH_LAPSES_THRESHOLD && (
                    <span
                      className="inline-flex items-center gap-1 font-semibold"
                      style={{ color: "var(--kore-warning)" }}
                    >
                      <AlertTriangle size={12} /> Leech ({active.fsrs.lapses} lapses)
                    </span>
                  )}
                  <span style={{ color: "var(--kore-text-muted)" }}>
                    Reps: {active.fsrs.reps} · Stability: {active.fsrs.stability.toFixed(1)}d
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                <div className="text-[15px] font-medium leading-snug">
                  {active.front}
                </div>
                {revealed && (
                  <div
                    className="rounded-xl p-3.5 text-[13px] leading-relaxed"
                    style={{
                      background: "var(--kore-surface-1)",
                      border: "1px solid var(--kore-border)",
                      color: "var(--kore-text-primary)",
                    }}
                  >
                    {active.back}
                  </div>
                )}
              </div>

              {!revealed ? (
                <button
                  type="button"
                  onClick={() => setRevealed(true)}
                  className="w-full rounded-xl py-2.5 text-[12px] font-medium text-white cursor-pointer"
                  style={{ background: "var(--kore-accent)" }}
                >
                  Show Answer
                </button>
              ) : (
                <div className="grid grid-cols-4 gap-2">
                  {(
                    [
                      { grade: Rating.Again, label: "Again", color: "var(--kore-danger)" },
                      { grade: Rating.Hard, label: "Hard", color: "var(--kore-warning)" },
                      { grade: Rating.Good, label: "Good", color: "var(--kore-accent)" },
                      { grade: Rating.Easy, label: "Easy", color: "var(--kore-success)" },
                    ] as const
                  ).map((btn) => {
                    const nextDue = gradePreview?.record[btn.grade].card.due;
                    const interval =
                      nextDue && gradePreview
                        ? formatIntervalPreview(nextDue, gradePreview.now)
                        : "";
                    return (
                      <button
                        key={btn.label}
                        type="button"
                        onClick={() => handleGrade(btn.grade)}
                        className="rounded-xl py-2 px-1 flex flex-col items-center cursor-pointer hover:opacity-90"
                        style={{
                          background: "var(--kore-surface-1)",
                          color: btn.color,
                          border: `1px solid ${btn.color}`,
                        }}
                      >
                        <span className="text-[12px] font-semibold">{btn.label}</span>
                        <span className="kore-tabular text-[10px] opacity-80">
                          {interval}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div
              className="rounded-xl p-8 text-center text-[12px]"
              style={{
                background: "var(--kore-surface-1)",
                border: "1px solid var(--kore-border)",
                color: "var(--kore-text-secondary)",
              }}
            >
              No flashcards in this deck yet. Create a card or import an Anki CSV.
            </div>
          )}

          {lastScheduled && (
            <div
              className="kore-tabular flex items-center gap-2 rounded-lg px-3 py-1.5 text-[11px]"
              style={{
                background: "rgba(48,209,88,0.14)",
                color: "var(--kore-success)",
              }}
            >
              <RotateCcw size={12} />
              <span>{lastScheduled}</span>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ROADMAPS & EXAM COUNTDOWN */}
      {tab === "roadmaps" && (
        <div className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input
              value={rmTitle}
              onChange={(e) => setRmTitle(e.target.value)}
              placeholder="Roadmap title (e.g. Kubernetes CKA)"
              className="sm:col-span-2 rounded-lg px-2.5 py-1.5 text-[12px] outline-none"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
              }}
            />
            <input
              type="date"
              value={rmExamDate}
              onChange={(e) => setRmExamDate(e.target.value)}
              className="kore-tabular rounded-lg px-2.5 py-1.5 text-[12px] outline-none"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
              }}
            />
            <button
              type="button"
              onClick={handleAddRoadmap}
              className="inline-flex items-center justify-center gap-1 rounded-lg px-3 py-1.5 text-[12px] font-medium text-white cursor-pointer"
              style={{ background: "var(--kore-accent)" }}
            >
              <Plus size={12} /> Add Roadmap
            </button>
          </div>

          <div className="space-y-3">
            {wsRoadmaps.map((rm) => {
              const daysLeft = daysUntilDate(rm.examDate);
              return (
                <div
                  key={rm.id}
                  className="rounded-xl p-3.5 space-y-2.5"
                  style={{
                    background: "var(--kore-surface-1)",
                    border: "1px solid var(--kore-border)",
                  }}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="text-[13px] font-semibold">{rm.title}</div>
                      <div
                        className="text-[11px]"
                        style={{ color: "var(--kore-text-secondary)" }}
                      >
                        {rm.goal}
                      </div>
                    </div>
                    <div className="kore-tabular text-right">
                      <div
                        className="inline-flex items-center gap-1 text-[12px] font-semibold"
                        style={{
                          color:
                            daysLeft <= 30
                              ? "var(--kore-warning)"
                              : "var(--kore-accent)",
                        }}
                      >
                        <CalendarClock size={12} />
                        {daysLeft > 0 ? `${daysLeft} days left` : "Exam day"}
                      </div>
                      <div
                        className="text-[10px]"
                        style={{ color: "var(--kore-text-muted)" }}
                      >
                        Target {rm.examDate} · {rm.progressPct}%
                      </div>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div
                    className="h-1.5 w-full rounded-full overflow-hidden"
                    style={{ background: "var(--kore-surface-2)" }}
                  >
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${rm.progressPct}%`,
                        background: "var(--kore-accent)",
                      }}
                    />
                  </div>

                  {/* Milestones */}
                  <div className="space-y-1">
                    {rm.milestones.map((ms) => (
                      <button
                        key={ms.id}
                        type="button"
                        onClick={() => handleToggleMilestone(rm.id, ms.id)}
                        className="flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left text-[12px] cursor-pointer hover:bg-white/5"
                      >
                        {ms.done ? (
                          <CheckCircle2
                            size={14}
                            style={{ color: "var(--kore-success)" }}
                          />
                        ) : (
                          <Circle
                            size={14}
                            style={{ color: "var(--kore-text-muted)" }}
                          />
                        )}
                        <span
                          style={{
                            textDecoration: ms.done ? "line-through" : "none",
                            color: ms.done
                              ? "var(--kore-text-muted)"
                              : "var(--kore-text-primary)",
                          }}
                        >
                          {ms.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: MISTAKE BANK */}
      {tab === "mistakes" && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input
              value={mkTopic}
              onChange={(e) => setMkTopic(e.target.value)}
              placeholder="Topic"
              className="rounded-lg px-2.5 py-1.5 text-[12px] outline-none"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
              }}
            />
            <input
              value={mkText}
              onChange={(e) => setMkText(e.target.value)}
              placeholder="Recurring mistake"
              className="rounded-lg px-2.5 py-1.5 text-[12px] outline-none"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
              }}
            />
            <input
              value={mkFix}
              onChange={(e) => setMkFix(e.target.value)}
              placeholder="Root-cause fix / rule"
              className="rounded-lg px-2.5 py-1.5 text-[12px] outline-none"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
              }}
            />
            <button
              type="button"
              onClick={handleAddMistake}
              className="inline-flex items-center justify-center gap-1 rounded-lg px-3 py-1.5 text-[12px] font-medium text-white cursor-pointer"
              style={{ background: "var(--kore-accent)" }}
            >
              <Plus size={12} /> Log Mistake
            </button>
          </div>

          <div className="space-y-2">
            {wsMistakes.map((m) => (
              <div
                key={m.id}
                className="rounded-xl p-3 space-y-1.5"
                style={{
                  background: "var(--kore-surface-1)",
                  border: "1px solid var(--kore-border)",
                  opacity: m.resolved ? 0.72 : 1,
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[12px] font-semibold">
                    {m.topic} ·{" "}
                    <span className="kore-tabular font-normal" style={{ color: "var(--kore-warning)" }}>
                      {m.occurrences}x
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setDomain("mistakes", (prev) =>
                          prev.map((item) =>
                            item.id === m.id
                              ? { ...item, occurrences: item.occurrences + 1 }
                              : item,
                          ),
                        )
                      }
                      className="rounded-md px-2 py-0.5 text-[11px] cursor-pointer"
                      style={{ background: "var(--kore-surface-2)" }}
                    >
                      +1
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDomain("mistakes", (prev) =>
                          prev.map((item) =>
                            item.id === m.id
                              ? { ...item, resolved: !item.resolved }
                              : item,
                          ),
                        )
                      }
                      className="rounded-md px-2 py-0.5 text-[11px] font-medium cursor-pointer"
                      style={{
                        background: m.resolved
                          ? "rgba(48,209,88,0.16)"
                          : "var(--kore-surface-2)",
                        color: m.resolved
                          ? "var(--kore-success)"
                          : "var(--kore-text-secondary)",
                      }}
                    >
                      {m.resolved ? "Resolved" : "Mark Resolved"}
                    </button>
                  </div>
                </div>
                <div className="text-[12px]">{m.mistake}</div>
                <div
                  className="text-[11px]"
                  style={{ color: "var(--kore-text-secondary)" }}
                >
                  Fix: {m.correction}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: ANKI CSV IMPORT / EXPORT */}
      {tab === "csv" && (
        <div className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-[13px] font-semibold">
                Anki CSV Import & Export
              </h3>
              <p
                className="text-[11px]"
                style={{ color: "var(--kore-text-secondary)" }}
              >
                Columns: <code className="kore-mono">front,back,deck,tags</code>
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium cursor-pointer"
              style={{
                background: "var(--kore-surface-2)",
                border: "1px solid var(--kore-border)",
              }}
            >
              <Download size={12} /> Export {wsCards.length} Cards (.csv)
            </button>
          </div>

          <textarea
            value={csvDraft}
            onChange={(e) => setCsvDraft(e.target.value)}
            rows={6}
            className="kore-mono w-full rounded-xl p-3 text-[11px] outline-none resize-y"
            style={{
              background: "var(--kore-surface-2)",
              border: "1px solid var(--kore-border)",
            }}
          />

          <div className="flex items-center justify-between gap-2">
            <span
              className="kore-tabular text-[11px]"
              style={{ color: "var(--kore-text-muted)" }}
            >
              Preview: {parseAnkiCsv(csvDraft).length} valid card(s) ready to import
            </span>
            <button
              type="button"
              onClick={handleImportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-[12px] font-medium text-white cursor-pointer"
              style={{ background: "var(--kore-accent)" }}
            >
              <Upload size={12} /> Import to Deck
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
