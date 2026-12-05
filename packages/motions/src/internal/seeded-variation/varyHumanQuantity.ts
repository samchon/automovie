import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionHumanSkill,
} from "@automovie/interface";
import { readHumanVariationRange as read } from "./readHumanVariationRange";
import { prepareHumanVariationDraw as prepareDraw } from "./prepareHumanVariationDraw";
import { quantity as humanSkillQuantity } from "../striking-timing/human-skill/quantity";

/** Bind range and proficiency before sampling the seeded spread. */
export function varyHumanQuantity(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanVariation.IQuantity,
): IAutoMovieMotionHumanVariation.IQuantified {
  const skill: IAutoMovieMotionHumanSkill = props.skill ?? context.skill;
  const range: IAutoMovieMotionHumanVariation.IRange = props.range;
  const mean: number = read(skill, range);
  const cv: number = scatter(skill, range);
  const value: number =
    cv === 0
      ? mean
      : mean * (1 + cv * prepareDraw(context, range)(props.repeat ?? 0));
  return { value, use: { key: range.key, value, source: range.source } };
}

/**
 * A range's coefficient of variation at a skill, on the range's axis; 0 when
 * it declares no scatter.
 */
function scatter(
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
