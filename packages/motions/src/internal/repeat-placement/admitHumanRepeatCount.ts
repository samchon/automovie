import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Admit a positive whole number of repeated stroke cycles. */
export function admitHumanRepeatCount(count: number): void {
  if (!Number.isInteger(count) || count < 1)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "count",
      value: count,
      reason:
        "a repeated stroke makes a whole number of cycles, at least one",
      fix: "give a positive whole count",
    });
}
