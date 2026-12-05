import type {
  IAutoMovieMotionHumanHeld,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The steadying tool's aim.
 */
export interface IWritingSteadyAim {
  /**
   * The held tool.
   */
  held: IAutoMovieMotionHumanHeld.IHeld;

  /**
   * The hand's world rotation holding it as at the entry.
   */
  rotation: IAutoMovieQuaternion;

  /**
   * The working point from the wrist, in the hand's frame, metres.
   */
  contact: IAutoMovieVector3;

  /**
   * The surface point it presses, world metres.
   */
  target: IAutoMovieVector3;
}
