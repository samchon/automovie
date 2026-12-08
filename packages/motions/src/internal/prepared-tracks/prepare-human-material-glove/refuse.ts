import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

export function refuse(axis: string, value: string | number, reason: string): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis,
    value,
    reason,
    fix: "stage a clear glove chamber with a separately held cuff",
  });
}
