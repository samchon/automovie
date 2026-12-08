import type { IAutoMovieMotionHumanDefenceOutcome } from "@automovie/interface";

/**
 * The outcome of a margin `t_hit - (t_start + T_def)` for a defence taking
 * `movement` seconds.
 */
export function humanWeaponDefenceClassify(
  margin: number,
  movement: number,
): IAutoMovieMotionHumanDefenceOutcome.Outcome {
  if (margin >= 0) return "inTime";
  if (margin > -0.5 * movement) return "late";
  return "fail";
}
