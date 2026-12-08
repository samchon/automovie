import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";

/**
 * Report a timeline that cannot be sampled as authored.
 */
export function refuse(
  axis: string,
  value: unknown,
  reason: string,
  fix: string,
): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value,
    feasible: null,
    reason,
    fix,
  });
}
