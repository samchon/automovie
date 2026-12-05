import type { IAutoMovieMotionHumanSkill } from "@automovie/interface";

import { quantity as humanSkillQuantity } from "./quantity";

/**
 * Endpoint scatter of a movement, metres: impulse variability's `k D / T`
 * (Schmidt et al. 1979), k from 0.012 s (novice) to 0.004 s (elite) on the
 * `path` axis, provisional constants.
 * Parameter skill: The skill.
 * Returns: The standard deviation of the endpoint, metres, of a movement of
 * a distance in metres over a duration in seconds, positive.
 */
export function prepareScatter(
  skill: IAutoMovieMotionHumanSkill,
): (distance: number, duration: number) => number {
  const impulse: number = humanSkillQuantity(skill, "path", 0.012, 0.004);
  return (distance: number, duration: number): number =>
    (impulse * distance) / duration;
}
