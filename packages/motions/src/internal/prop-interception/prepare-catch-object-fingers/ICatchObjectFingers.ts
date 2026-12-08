import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The body and ball geometry shared by the candidate rolls of one catching
 * hand.
 */
export interface ICatchObjectFingers {
  /**
   * The catcher.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The standing pose on which the candidate wrist and elbow are ranked.
   */
  standing: IAutoMovieMotionHumanPosture;

  /**
   * The catcher's heading in degrees, used when upward lies along the palm
   * normal.
   */
  yaw: number;

  /**
   * The ball's radius in metres.
   */
  radius: number;

  /**
   * Candidate roll angles in degrees, in the law's preference order.
   */
  rolls: readonly number[];

  /**
   * Correct a world palm contact and rotation for a worn glove.
   */
  pocketPoint: (
    point: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ) => IAutoMovieVector3;
}
