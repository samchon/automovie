import type {
  IAutoMovieMotionHumanSkill,
  IAutoMovieReactionTimeDistribution,
} from "@automovie/interface";

import { humanWeaponDefenceLaw } from "./humanWeaponDefenceLaw";

/**
 * The 1 % and 99 % points of a skill's reaction time, seconds: the normal
 * part's 2.326 sigma below the mean, and above it the normal's 2.326 sigma
 * plus the exponential's 99 % point (tau ln 100), a conservative bound of the
 * sum's upper tail.
 */
export function humanWeaponDefenceReactions(
  skill: IAutoMovieMotionHumanSkill,
): readonly [number, number] {
  const r: IAutoMovieReactionTimeDistribution = humanWeaponDefenceLaw(skill);
  return [
    r.mu - 2.326 * r.sigma,
    r.mu + 2.326 * r.sigma + r.tau * Math.log(100),
  ];
}
