import type {
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A foot that enters a walk in the air, as a hurdler's trail leg comes over
 * the bar: where it is and how fast it moves at the start.
 */
export interface IWalkStepFootAirborne {
  /**
   * The foot at the start: its placement, world metres, and toes.
   */
  foot: IAutoMovieMotionHumanWalkFoot.IFoot;

  /**
   * Its ankle's velocity at the start, world metres per second.
   */
  velocity: IAutoMovieVector3;
}
