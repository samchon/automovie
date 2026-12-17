/**
 * The baseline face width standing in for the frontal cheek chord of a photo
 * without a scale. Every estimate is then a proportion of that width.
 */
export interface IPhotoFaceAssumedScale {
  type: "assumed";

  /** The baseline `faceWidth` in millimetres. */
  faceWidth: number;

  /**
   * Millimetres per photo pixel that the assumption implies.
   *
   * @exclusiveMinimum 0
   */
  mmPerPixel: number;
}
