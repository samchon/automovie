/** Landmarks of one picture with the scores of their detector. */
export interface ILandmarkWeightNormalizationInput {
  /** Pixel coordinates `[x0, y0, x1, y1, ...]`. */
  readonly points2d: Float64Array | Float32Array;
  /** One score for each landmark; zero leaves it out. */
  readonly weights: Float64Array | Float32Array;
  /**
   * Error of a landmark with a middle score, relative to the diagonal of the box
   * around all landmarks. It is a property of the detector: use its published
   * error, converted to that diagonal, or the error measured on pictures with
   * known landmarks.
   *
   * @exclusiveMinimum 0
   */
  readonly relativeError: number;
  /**
   * How far the scores say what the errors are. With 1 a score is an inverse
   * variance, so that four times the score means half the error. With 0 the
   * scores only say which landmarks exist. A detector whose scores order the
   * landmarks without measuring them lies between.
   *
   * @minimum 0
   */
  readonly power: number;
}
