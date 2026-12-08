import type {
  IAutoMovieMotionHumanSkill,
  IAutoMovieMotionHumanVariation,
  IAutoMovieProficiency,
} from "@automovie/interface";

import { quantity as humanSkillQuantity } from "../striking-timing/human-skill/quantity";

/**
 * Prepare the log-normal reaction-time reader for a skill range.
 *
 * The range's mean is in seconds. The draw is measured in pre-truncation
 * standard deviations. The model follows Luce, Response Times (1986).
 */
export function prepareHumanReactionSeconds(
  skill: IAutoMovieMotionHumanSkill,
  range: IAutoMovieMotionHumanVariation.IRange,
): (z: number) => number {
  const axis: IAutoMovieProficiency.Axis = range.axis ?? "path";
  const mean: number = humanSkillQuantity(
    skill,
    axis,
    range.novice,
    range.elite,
  );
  const cv: number =
    range.scatter === undefined
      ? 0
      : humanSkillQuantity(skill, axis, range.scatter[0], range.scatter[1]);
  const spread: number = Math.sqrt(Math.log(1 + cv * cv));
  const half: number = (spread * spread) / 2;
  return (z: number): number => mean * Math.exp(spread * z - half);
}
