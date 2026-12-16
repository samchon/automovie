import type { PhotoPoseSiteName } from "./PhotoPoseSiteName";

/**
 * One detector site on the oriented photo.
 *
 * Coordinates are pixel centres of the photo after its orientation is
 * applied: pixel (i, j) is centred at x = i, y = j, with x right and y down.
 */
export interface IPhotoPoseSite {
  /** The detector's output. */
  name: PhotoPoseSiteName;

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
