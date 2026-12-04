import type {
  IAutoMovieMotionHumanSkill,
  IAutoMovieMotionHumanVariation,
  IAutoMovieProficiency,
} from "@automovie/interface";

import { HumanSkill } from "../../skill/internal/HumanSkill";

/**
 * A range read at a skill on its axis.
 */
export function readHumanVariationRange(
  skill: IAutoMovieMotionHumanSkill,
  range: IAutoMovieMotionHumanVariation.IRange,
): number {
  const axis: IAutoMovieProficiency.Axis = range.axis ?? "path";
  return HumanSkill.quantity(skill, axis, range.novice, range.elite);
}
