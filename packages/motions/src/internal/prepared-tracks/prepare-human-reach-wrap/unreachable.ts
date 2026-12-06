import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/** Locate a failed flank or palm fit at the partner the caller can move. */
export function unreachable(partner: string, value: unknown, reason: string, maximum?: number): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "partner",
    value,
    ...(maximum === undefined ? {} : { feasible: { kind: "range", minimum: 0, maximum, unit: "m" } }),
    reason: `${partner}: ${reason}`,
    fix: "stage the partner nearer with enough room round their flank",
  });
}
