import type {
  IAutoMovieMotionHumanSkill,
  IAutoMovieMotionHumanVariation,
  IAutoMovieProficiency,
} from "@automovie/interface";

import { quantity as humanSkillQuantity } from "../striking-timing/human-skill/quantity";

/**
 * A range read at a skill on its axis.
 */
export function readHumanVariationRange(
  skill: IAutoMovieMotionHumanSkill,
  range: IAutoMovieMotionHumanVariation.IRange,
): number {
  const axis: IAutoMovieProficiency.Axis = range.axis ?? "path";
  return humanSkillQuantity(skill, axis, range.novice, range.elite);
}
