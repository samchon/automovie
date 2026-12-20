import type {
  IAutoMovieLowerWaterFeature,
  IAutoMovieWaterFeatureFrame,
} from "@automovie/interface";

import { prepareWater } from "./prepareWater";

/**
 * Lower one bound water feature to its state, surface and spray at a shot
 * second; a static feature reads step zero.
 */
export function lowerWaterFeature(
  props: IAutoMovieLowerWaterFeature.IProps,
): IAutoMovieWaterFeatureFrame {
  // One read has no earlier state to return to.
  return prepareWater(props, { bytes: 0 })(
    props.time,
    props.cameraDistance,
  );
}
