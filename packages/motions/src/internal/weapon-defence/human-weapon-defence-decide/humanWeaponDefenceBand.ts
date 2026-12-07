import type { IAutoMovieMotionHumanDefenceOutcome } from "@automovie/interface";

/**
 * The margin band an outcome occupies, seconds, before plausibility; open
 * ends are infinite.
 */
export function humanWeaponDefenceBand(
  outcome: IAutoMovieMotionHumanDefenceOutcome.Outcome,
  movement: number,
): readonly [number, number] {
  if (outcome === "inTime") return [0, Infinity];
  if (outcome === "late") return [-0.5 * movement, 0];
  return [-Infinity, -0.5 * movement];
}
