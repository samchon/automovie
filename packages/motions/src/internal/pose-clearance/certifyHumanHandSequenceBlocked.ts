import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

export function certifyHumanHandSequenceBlocked(value: number, reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "keys",
    value,
    reason,
    fix: "change the digit angles or add a clear intermediate key",
  });
}
