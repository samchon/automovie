/**
 * Turn of a part toward the camera, in degrees: roll about the camera axis
 * after pitch about the part's axis to its left after yaw about its upright axis.
 */
export interface IPhotoPartPose {
  /**
   * Turn toward the part's left, the image right of an unmirrored photo.
   *
   * @minimum -180
   * @maximum 180
   */
  yaw: number;

  /**
   * Turn raising the front.
   *
   * @minimum -90
   * @maximum 90
   */
  pitch: number;

  /**
   * Counterclockwise turn in the photo.
   *
   * @minimum -180
   * @maximum 180
   */
  roll: number;
}
