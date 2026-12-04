import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IStaggerResolvedCarriage } from "../../internal/human-reaction/balance/IStaggerResolvedCarriage";
import type { IStaggerResolvedSeeds } from "../../internal/human-reaction/balance/IStaggerResolvedSeeds";

/*
 * The reader's type.
 */
export namespace staggerResolved {
  /*
   * A stagger plan's sample readers.
   */
  export interface IReader {
    /*
     * Each arm's added abduction that keeps it clear in the sample's posture,
     * degrees (`HumanArmSwing.carriage` at one instant), with the seeds of its
     * fits for the next sample to start from.
     */
    carriage(
      posture: IAutoMovieMotionHumanPosture,
      before: IStaggerResolvedSeeds | undefined,
    ): IStaggerResolvedCarriage;

    /*
     * The whole-body centre of mass of a posture of the sample, world metres
     * (`humanBalanceCentre`).
     */
    centre(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3;
  }
}
