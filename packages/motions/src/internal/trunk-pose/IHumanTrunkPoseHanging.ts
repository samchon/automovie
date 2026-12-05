import type {
  AutoMovieHumanSide,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A free arm as it hangs before a hinge (`hang`), world.
 */
export interface IHumanTrunkPoseHanging {
  /**
   * The arm.
   */
  side: AutoMovieHumanSide;

  /**
   * The shoulder joint.
   */
  shoulder: IAutoMovieVector3;

  /**
   * The elbow joint.
   */
  elbow: IAutoMovieVector3;

  /**
   * The wrist joint.
   */
  wrist: IAutoMovieVector3;

  /**
   * The hand's attitude.
   */
  rotation: IAutoMovieQuaternion;
}
