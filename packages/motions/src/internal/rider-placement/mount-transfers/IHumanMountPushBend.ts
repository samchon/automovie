import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * An ankle's sagittal bend in its shank's own plane, and the axis that turns
 * the foot to lessen it.
 */
export interface IHumanMountPushBend {
  /**
   * Dorsiflexion, degrees: the shank's lean toward the toes off the foot's
   * normal, in the plane the knee bends in.
   */
  dorsiflexion: number;

  /**
   * The knee's hinge axis, signed so a positive turn about it pitches the
   * toes down.
   */
  axis: IAutoMovieVector3;
}
