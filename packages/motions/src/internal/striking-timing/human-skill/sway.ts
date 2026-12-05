import type { IAutoMovieMotionHumanSkill } from "@automovie/interface";

import { quantity as humanSkillQuantity } from "./quantity";

/**
 * Postural sway scale on the `balance` axis: 1.6 for a novice to 1.0 for an
 * elite (Perrin et al. 2002; provisional factor).
 * Parameter skill: The skill.
 * Returns: The factor on a family's sway amplitude.
 */
export function sway(skill: IAutoMovieMotionHumanSkill): number {
  return humanSkillQuantity(skill, "balance", 1.6, 1);
}
