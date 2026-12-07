import type {
  IAutoMovieMotionHumanSkill,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { quantity as humanSkillQuantity } from "../striking-timing/human-skill/quantity";

/**
 * A range's coefficient of variation at a skill, on the range's axis; 0 when
 * it declares no scatter.
 */
export function scatterHumanQuantity(
  skill: IAutoMovieMotionHumanSkill,
  range: IAutoMovieMotionHumanVariation.IRange,
): number {
  return range.scatter === undefined
    ? 0
    : humanSkillQuantity(
        skill,
        range.axis ?? "path",
        range.scatter[0],
        range.scatter[1],
      );
}
