import type { CareerObjective } from "../repositories/types";

export function computeObjectiveProgress(
  obj: CareerObjective,
  all: CareerObjective[],
): number {
  const krScores = obj.keyResults.map((kr) =>
    Math.min(100, Math.round((kr.current / Math.max(1, kr.target)) * 100)),
  );
  const children = all.filter((c) => c.parentId === obj.id);
  const childScores = children.map((c) => computeObjectiveProgress(c, all));
  const combined = [...krScores, ...childScores];
  if (combined.length === 0) return 0;
  return Math.round(combined.reduce((a, b) => a + b, 0) / combined.length);
}
