import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The met segment's world frame at a second.
 */
export interface IHumanWeaponRideFrame {
  /**
   * Its joint, world metres.
   */
  position: IAutoMovieVector3;

  /**
   * Its world rotation.
   */
  rotation: IAutoMovieQuaternion;
}
