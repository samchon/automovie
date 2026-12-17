/**
 * Head rotation of MediaPipe's canonical face onto the camera, in degrees.
 *
 * The rotation is roll about the camera axis after pitch about the face's
 * transverse axis after yaw about its vertical axis.
 */
export interface IPhotoFacePose {
  /**
   * Turn toward the subject's left, the image right of an unmirrored photo.
   *
   * @minimum -180
   * @maximum 180
   */
  yaw: number;

  /**
   * Turn raising the face.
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
