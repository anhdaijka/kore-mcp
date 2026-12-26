import { describe, expect, it } from "vitest";
import { createEmptyCard, fsrs, generatorParameters, Rating } from "ts-fsrs";

describe("ts-fsrs learning scheduler", () => {
  it("schedules next due dates in the future for Good/Easy ratings", () => {
    const now = new Date("2026-12-26T10:00:00Z");
    const scheduler = fsrs(generatorParameters({ request_retention: 0.9 }));
    const card = createEmptyCard(now);
    const result = scheduler.repeat(card, now);

    expect(result[Rating.Good].card.due.getTime()).toBeGreaterThan(now.getTime());
    expect(result[Rating.Easy].card.due.getTime()).toBeGreaterThan(
      result[Rating.Good].card.due.getTime(),
    );
  });
});
