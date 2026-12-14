import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IHumanBodyFitMeritEvaluation } from "../body-fit/IHumanBodyFitMeritEvaluation";

/**
 * Result of closed-form geometric floor-stance construction.
 */
export interface IDirectFloorSupport {
  /** The geometrically constructed posture. */
  posture: IAutoMovieMotionHumanPosture;

  /** Full merit evaluation of the constructed posture. */
  evaluation: IHumanBodyFitMeritEvaluation;

  /** Whether the constructed posture already satisfies full admission. */
  admitted: boolean;
}
