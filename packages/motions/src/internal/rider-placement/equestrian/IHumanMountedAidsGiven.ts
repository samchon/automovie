import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanMounted,
} from "@automovie/interface";

/**
 * One aid given at one transition.
 */
export interface IHumanMountedAidsGiven {
  /**
   * The aid.
   */
  kind: IAutoMovieMotionHumanMounted.Aid;

  /**
   * The hand or leg; both when absent.
   */
  side?: AutoMovieHumanSide;

  /**
   * When it begins, local seconds.
   */
  onset: number;

  /**
   * The transition it cues, local seconds.
   */
  time: number;
}
