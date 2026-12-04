import type {
  IAutoMovieMotionHumanVariation,
  IAutoMovieProficiency,
} from "@automovie/interface";

import { HumanSkill } from "../../skill/internal/HumanSkill";

/**
 * Read the spread row at the stated skill axis.
 *
 * The value uses the row's unit at a variation factor of one.
 */
export function humanVariationDrawQuantity(
  source: IAutoMovieMotionHumanVariation.ISource,
  axis: IAutoMovieProficiency.Axis,
  spread: readonly [number, number],
): number {
  return HumanSkill.quantity(source.skill, axis, spread[0], spread[1]);
}
