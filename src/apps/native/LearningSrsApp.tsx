import { useState } from "react";
import { createEmptyCard, fsrs, generatorParameters, Rating, type Card } from "ts-fsrs";
import { RotateCcw, AlertTriangle } from "lucide-react";

interface StudyCard {
  id: string;
  deck: string;
  front: string;
  back: string;
  fsrsCard: Card;
}

const scheduler = fsrs(generatorParameters({ request_retention: 0.9 }));

const INITIAL_CARDS: StudyCard[] = [
  {
    id: "c-1",
    deck: "KoreMCP Architecture",
    front: "Why must RLS policies never query workspace_members recursively?",
    back: "Recursive policy checks cause Postgres infinite recursion errors. Always use a SECURITY DEFINER helper with SET search_path = public.",
    fsrsCard: createEmptyCard(new Date()),
  },
  {
    id: "c-2",
    deck: "Finance Engineering",
    front: "What should happen when a live market quote is unavailable?",
    back: "Return null paired with as_of_timestamp (never 0) to prevent silent net-worth distortion.",
    fsrsCard: createEmptyCard(new Date()),
  },
  {
    id: "c-3",
    deck: "License Firewall",
    front: "How does KoreMCP integrate with AGPL-3.0 satellite apps?",
    back: "Strictly as separate external processes via public REST/GraphQL/MCP contracts — zero copied source code.",
    fsrsCard: createEmptyCard(new Date()),
  },
];

export function LearningSrsApp() {
  const [cards, setCards] = useState<StudyCard[]>(INITIAL_CARDS);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [lastScheduled, setLastScheduled] = useState<string | null>(null);
  const [mistakes, setMistakes] = useState<string[]>([
    "Used floating point `+=` instead of `Decimal.plus()` in split prototype.",
  ]);

  const active = cards[index % cards.length];

  const handleGrade = (grade: Rating.Again | Rating.Hard | Rating.Good | Rating.Easy) => {
    const now = new Date();
    const record = scheduler.repeat(active.fsrsCard, now);
    const nextCard = record[grade].card;
    const dueLabel = nextCard.due.toLocaleString();

    setCards((prev) =>
      prev.map((c) => (c.id === active.id ? { ...c, fsrsCard: nextCard } : c)),
    );
    if (grade === Rating.Again) {
      setMistakes((prev) =>
        prev.includes(active.front) ? prev : [active.front, ...prev],
      );
    }
    setLastScheduled(`Next due (${Rating[grade]}): ${dueLabel}`);
    setRevealed(false);
    setIndex((i) => i + 1);
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[15px] font-semibold">Learning & SRS (ts-fsrs)</h2>
          <p className="text-[11px]" style={{ color: "var(--kore-text-secondary)" }}>
            Target retention 0.90 · FSRS v4/v5 real scheduler
          </p>
        </div>
        <span
          className="kore-tabular rounded-full px-2.5 py-0.5 text-[11px] font-medium"
          style={{ background: "var(--kore-accent-soft)", color: "var(--kore-accent)" }}
        >
          {cards.length} Cards
        </span>
      </div>

      {/* Active Card */}
      <div
        className="rounded-2xl p-5 min-h-[190px] flex flex-col justify-between gap-4"
        style={{ background: "var(--kore-surface-2)", border: "1px solid var(--kore-border-strong)" }}
      >
        <div className="flex items-center justify-between text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
          <span>{active.deck}</span>
          <span className="kore-tabular">Reps: {active.fsrsCard.reps} · Lapses: {active.fsrsCard.lapses}</span>
        </div>

        <div className="space-y-3">
          <div className="text-[15px] font-medium leading-snug">{active.front}</div>
          {revealed && (
            <div
              className="rounded-xl p-3 text-[13px] leading-relaxed"
              style={{ background: "var(--kore-surface-1)", color: "var(--kore-text-primary)" }}
            >
              {active.back}
            </div>
          )}
        </div>

        {!revealed ? (
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="w-full rounded-xl py-2 text-[12px] font-medium text-white cursor-pointer"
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
            ).map((btn) => (
              <button
                key={btn.label}
                type="button"
                onClick={() => handleGrade(btn.grade)}
                className="rounded-xl py-2 text-[12px] font-semibold cursor-pointer hover:opacity-90"
                style={{
                  background: "var(--kore-surface-1)",
                  color: btn.color,
                  border: `1px solid ${btn.color}`,
                }}
              >
                {btn.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {lastScheduled && (
        <div
          className="kore-tabular flex items-center gap-2 rounded-lg px-3 py-1.5 text-[11px]"
          style={{ background: "rgba(48,209,88,0.14)", color: "var(--kore-success)" }}
        >
          <RotateCcw size={12} />
          <span>{lastScheduled}</span>
        </div>
      )}

      {/* Mistake Bank */}
      <div className="space-y-2">
        <div
          className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider"
          style={{ color: "var(--kore-text-muted)" }}
        >
          <AlertTriangle size={12} style={{ color: "var(--kore-warning)" }} />
          <span>Mistake Bank ({mistakes.length})</span>
        </div>
        <div className="space-y-1.5">
          {mistakes.map((m) => (
            <div
              key={m}
              className="rounded-xl px-3 py-2 text-[12px]"
              style={{ background: "var(--kore-surface-1)", border: "1px solid var(--kore-border)" }}
            >
              {m}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
