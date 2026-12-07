import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/** Report the specific input that falls outside the prepared wrap. */
export function unsupported(axis: string, value: unknown, reason: string, fix: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value,
    reason,
    fix,
  });
}
