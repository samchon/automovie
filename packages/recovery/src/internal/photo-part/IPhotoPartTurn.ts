import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IPhotoPartPose } from "../../photo/IPhotoPartPose";

/** The turn of a part and the angles it consists of. */
export interface IPhotoPartTurn {
  readonly pose: IPhotoPartPose;

  /**
   * Rows of the rotation from the axes of the part to those of the camera, with
   * camera x to the image right, y up and z toward the viewer.
   */
  readonly rotation: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple];

  /** Larger angle of the part's left and upright axes to the picture, degrees. */
  readonly tilt: number;
}
