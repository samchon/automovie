import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

export function parameter(axis: string, value: unknown, fix: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value,
    reason: "the glide inputs do not fit its path or clock",
    fix,
  });
}
