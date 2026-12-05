import type {
  AutoMovieHumanSide,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A wrist a law asks of an arm.
 */
export interface IHumanTrunkPoseWrist {
  /**
   * The arm.
   */
  side: AutoMovieHumanSide;

  /**
   * The wrist, world metres.
   */
  point: IAutoMovieVector3;

  /**
   * The hand's attitude, world.
   */
  rotation: IAutoMovieQuaternion;

  /**
   * The shoulder-to-wrist distance the arm may use, metres; the whole arm
   * (upper arm plus forearm) when absent. For a point carried by the trunk
   * itself (`from`), how near it must come to `point`.
   */
  reach?: number;

  /**
   * The point the hinge carries toward `point`, world metres, when it is not
   * the arm's shoulder: a head point, which the hinge brings within `reach`
   * of the goal itself.
   */
  from?: IAutoMovieVector3;

  /**
   * The world unit direction the goal arrives along, which a refusal
   * reports the feasible offset on; the line from the carried point toward
   * `point` when absent.
   */
  approach?: IAutoMovieVector3;
}
