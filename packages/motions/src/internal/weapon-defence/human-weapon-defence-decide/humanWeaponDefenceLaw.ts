import type {
  IAutoMovieMotionHumanSkill,
  IAutoMovieReactionTimeDistribution,
} from "@automovie/interface";
import {
  quantity as humanSkillQuantity,
} from "../../striking-timing/human-skill/quantity";

/**
 * The ex-Gaussian simple reaction law of a skill, seconds: mu 335, sigma 60,
 * tau 40 ms for a novice to 290, 40, 20 ms for an elite on the `reaction`
 * axis (Liu et al. 2018, combat athletes' reaction times).
 */
export function humanWeaponDefenceLaw(
  skill: IAutoMovieMotionHumanSkill,
): IAutoMovieReactionTimeDistribution {
  return {
    mu: humanSkillQuantity(skill, "reaction", 0.335, 0.29),
    sigma: humanSkillQuantity(skill, "reaction", 0.06, 0.04),
    tau: humanSkillQuantity(skill, "reaction", 0.04, 0.02),
  };
}
