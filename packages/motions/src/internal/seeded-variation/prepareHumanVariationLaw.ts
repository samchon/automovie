import type {
  IAutoMovieMotionHumanSkill,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { HUMAN_VARIATION_MECHANISMS as MECHANISMS } from "./HUMAN_VARIATION_MECHANISMS";
import { HUMAN_VARIATION_POINT as POINT } from "./HUMAN_VARIATION_POINT";
import type { IHumanVariationFitts as IFitts } from "./IHumanVariationFitts";
import { readHumanVariationRange as read } from "./readHumanVariationRange";

/**
 * The performer's Fitts law in its Shannon form, the goal at least `POINT`
 * wide.
 */
export function prepareHumanVariationLaw(
  own: IAutoMovieMotionHumanVariation.IMechanisms | undefined,
  skill: IAutoMovieMotionHumanSkill,
): IFitts {
  const intercept: IAutoMovieMotionHumanVariation.IRange =
    own?.intercept ?? MECHANISMS.intercept;
  const slope: IAutoMovieMotionHumanVariation.IRange =
    own?.slope ?? MECHANISMS.slope;
  const a: number = read(skill, intercept);
  const b: number = read(skill, slope);
  return {
    prepareDuration: (width: number): ((distance: number) => number) => {
      const goal: number = Math.max(POINT, width);
      return (distance: number): number =>
        a + b * Math.log2(distance / goal + 1);
    },
    uses: [
      { key: intercept.key, value: a, source: intercept.source },
      { key: slope.key, value: b, source: slope.source },
    ],
  };
}
