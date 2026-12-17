import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGap } from "./IGap";

/** A goal beyond reach on the posture beneath at its arrival. */
export interface IReachMiss {
  /** The second the arm arrives, where a lowering is at its lowest. */
  baseTime: number;

  /** The posture beneath at that second. */
  posture: IAutoMovieMotionHumanPosture;

  /** The goal's place against the shoulder there. */
  gap: IGap;

  /**
   * The goal's target read again on another posture at that second, for a
   * target whose frame moves with the body; the gap's own target when absent.
   */
  locate?: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null>;
}
