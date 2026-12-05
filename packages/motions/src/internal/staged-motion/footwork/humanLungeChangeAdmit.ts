import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * Refuse a change of hands that cannot happen.
 * Parameter change: Seconds since the start the change begins, if any.
 * Parameter whip: Whether the other hand holds a whip to pass.
 * Parameter transition: Seconds of each transition.
 * Parameter duration: The action's length.
 * For a change without a whip, or one that does not
 * fit its three transitions after the take-up and before the let-go.
 */
export function humanLungeChangeAdmit(
  change: number | undefined,
  whip: boolean,
  transition: number,
  duration: number,
): void {
  if (
    change !== undefined &&
    (!whip || change < transition || change + 4 * transition > duration)
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "change",
      value: change,
      feasible: {
        kind: "range",
        minimum: transition,
        maximum: duration - 4 * transition,
        unit: "s",
      },
      reason:
        "a change of hands passes the whip and the line, over three transitions after the take-up and before the let-go",
      fix: "Give a whip, and a change at least one transition after the start and four before the end.",
    });
}
