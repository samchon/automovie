/**
 * One named output of a detector on the oriented photo, at pixel-centre
 * coordinates.
 *
 * The name is the detector's. It locates no anatomical landmark by itself.
 */
export interface IPhotoInstancePoint {
  /** The output's name, or its index when the model names none. */
  name: string;

  /** Column in pixels. */
  x: number;

  /** Row in pixels. */
  y: number;

  /**
   * The detector's score of this point, a relative weight and never a standard
   * deviation, or null when it gives none.
   */
  confidence: number | null;
}
