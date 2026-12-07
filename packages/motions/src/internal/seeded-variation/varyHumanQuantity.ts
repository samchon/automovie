import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSkill,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { prepareHumanVariationDraw as prepareDraw } from "./prepareHumanVariationDraw";
import { readHumanVariationRange as read } from "./readHumanVariationRange";
import { scatterHumanQuantity } from "./scatterHumanQuantity";

/** Bind range and proficiency before sampling the seeded spread. */
export function varyHumanQuantity(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanVariation.IQuantity,
): IAutoMovieMotionHumanVariation.IQuantified {
  const skill: IAutoMovieMotionHumanSkill = props.skill ?? context.skill;
  const range: IAutoMovieMotionHumanVariation.IRange = props.range;
  const mean: number = read(skill, range);
  const cv: number = scatterHumanQuantity(skill, range);
  const value: number =
    cv === 0
      ? mean
      : mean * (1 + cv * prepareDraw(context, range)(props.repeat ?? 0));
  return { value, use: { key: range.key, value, source: range.source } };
}
