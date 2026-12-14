import type {
  IAutoMovieMotionHumanGrasp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The record of `IPickUpInterceptResult`'s site.
 */
export interface IPickUpInterceptResult {
  /**
   * The grasp, including colliders, at closure.
   */
  target: IAutoMovieMotionHumanGrasp.ITarget;
  /**
   * The prop's displayed world frame at closure.
   */
  frame: IAutoMovieRigidTransform;
  /**
   * Seconds from action time zero to closure.
   */
  time: number;
  /**
   * The support's horizontal velocity in world metres per second.
   */
  velocity: IAutoMovieVector3;
}
