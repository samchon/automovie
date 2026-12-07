import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanVariationProfile,
  IAutoMovieMotionHumanVariationProfiled,
} from "@automovie/interface";

import { prepareHumanVariationProfile } from "../seeded-variation/prepareHumanVariationProfile";

/**
 * Read a body type's gait, stoop, width, speed and proportions.
 */
export function variationProfile(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanVariationProfile,
): IAutoMovieMotionHumanVariationProfiled {
  return prepareHumanVariationProfile(context.body, props);
}
