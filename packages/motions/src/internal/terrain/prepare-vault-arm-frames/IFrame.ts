import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The displayed arm frame, in world metres and unit quaternion axes.
 */
export interface IFrame {
  /**
   * The displayed wrist position.
   */
  wrist: IAutoMovieVector3;
  /**
   * The bend goal's reference at the displayed elbow.
   */
  elbow: IAutoMovieVector3;
  /**
   * The displayed wrist orientation.
   */
  rotation: IAutoMovieQuaternion;
}
