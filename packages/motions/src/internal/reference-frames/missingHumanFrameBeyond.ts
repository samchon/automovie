import type { IAutoMovieMotionHumanMeasureFailure } from "@automovie/interface";

/** Report which crossing participant is absent. */
export function missingHumanFrameBeyond(
  axis: "obstacle" | "landing",
  subject: string,
): IAutoMovieMotionHumanMeasureFailure {
  return {
    success: false,
    kind: "participant",
    axis,
    value: subject,
    feasible: null,
    reason: `the performance has no prop named ${subject}`,
    fix: "name a staged crossing prop",
  };
}
