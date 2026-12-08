import type {
  IAutoMovieMotionHumanSkill,
  IAutoMovieRandom,
} from "@automovie/interface";

import { normal as humanSkillNormal } from "./normal";
import { quantity as humanSkillQuantity } from "./quantity";

/**
 * A duration with timing variability: a log-normal draw whose mean is the
 * planned `T` and whose standard deviation is Wing and Kristofferson's
 * two-level `sigma = sqrt(motor^2 + (CV T)^2)`. A duration is positive and
 * its spread grows with its length (the scalar property of timing, Gibbon
 * 1977, Psychological Review 84:279), so its distribution is the log-normal,
 * the one of a positive quantity with multiplicative noise, rather than a
 * normal whose tail crosses zero: with `s^2 = ln(1 + sigma^2 / T^2)` and `m =
 * ln T - s^2 / 2`, the draw is `exp(m + s N(0, 1))`, which has the two-level
 * model's mean and variance exactly and needs no floor.
 * Parameter skill: The skill.
 * Returns: The realised duration of a planned duration in seconds, drawn on a
 * stream: positive for a positive plan; a plan of no time is returned as
 * given.
 */
export function prepareJitter(
  skill: IAutoMovieMotionHumanSkill,
): (random: IAutoMovieRandom, duration: number) => number {
  const cv: number = humanSkillQuantity(skill, "timing", 0.07, 0.025);
  const motor: number = humanSkillQuantity(skill, "timing", 0.025, 0.01);
  return (random: IAutoMovieRandom, duration: number): number => {
    if (duration <= 0) return duration;
    const sigma: number = Math.sqrt(motor * motor + (cv * duration) ** 2);
    const spread: number = Math.log(
      1 + (sigma * sigma) / (duration * duration),
    );
    return Math.exp(
      Math.log(duration) - spread / 2 + Math.sqrt(spread) * humanSkillNormal(random, 0),
    );
  };
}
