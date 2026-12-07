import type { IAutoMovieMotionHumanWalkFoot } from "@automovie/interface";

import type { IWalkStepFootStep } from "../IWalkStepFootStep";

/**
 * A footfall of a foot's schedule with the stance before it.
 */
export interface IScheduled {
  /**
   * The footfall; none after the last.
   */
  step: IWalkStepFootStep | undefined;

  /**
   * The stance it leaves.
   */
  stance: (t: number) => IAutoMovieMotionHumanWalkFoot.IFoot;

  /**
   * Where its swing starts and ends; none after the last.
   */
  swing:
    | {
        from: IAutoMovieMotionHumanWalkFoot.IFoot;
        to: IAutoMovieMotionHumanWalkFoot.IFoot;
      }
    | undefined;
}
