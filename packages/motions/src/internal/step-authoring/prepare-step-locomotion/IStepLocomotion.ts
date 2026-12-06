import type { IAutoMovieMotionHumanVariationProfiled } from "@automovie/interface";

import type { IStepLocomotionStage as IPlaceStepLocomotionStepLocomotionStage } from "../place-step-locomotion/IStepLocomotionStage";

/** The stepped schedule in seconds relative to its opening. */
export interface IStepLocomotion {
  end: number;
  stages: readonly IPlaceStepLocomotionStepLocomotionStage[];
  profile?: IAutoMovieMotionHumanVariationProfiled;
}
