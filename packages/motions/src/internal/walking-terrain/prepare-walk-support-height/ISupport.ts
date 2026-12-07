import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IWalkStepsPlanResult } from "../../walk-step-schedule/IWalkStepsPlanResult";

/**
 * Walking pelvis height and the approaching ankle's claim at touchdown.
 */
export interface ISupport {
  /**
   * The scheduled horizontal path at its contact-constrained height.
   */
  root: IWalkStepsPlanResult["root"];

  /**
   * Residual lowering at each footfall, metres, in its foot's schedule.
   */
  lowering: Readonly<Record<AutoMovieHumanSide, readonly (number | undefined)[]>>;
}
