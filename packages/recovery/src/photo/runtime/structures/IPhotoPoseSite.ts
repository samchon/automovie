/**
 * One detector site on the oriented photo.
 *
 * Coordinates are pixel centres of the photo after its orientation is
 * applied: pixel (i, j) is centred at x = i, y = j, with x right and y down.
 * A site is an output of the model, not an anatomical landmark: a detector
 * shoulder is no acromion and a detector heel is no standing surface.
 */
export interface IPhotoPoseSite {
  /** The detector's name for its output, such as BlazePose's `left_hip`. */
  name: string;

  /** Column in pixels. */
  x: number;

  /** Row in pixels. */
  y: number;

  /**
   * The detector's visibility score, a relative weight and never a standard
   * deviation.
   *
   * @minimum 0
   * @maximum 1
   */
  visibility: number;
}
