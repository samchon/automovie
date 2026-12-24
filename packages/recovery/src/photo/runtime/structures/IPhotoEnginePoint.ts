/**
 * One point of a model at the image's edge coordinates: x = 0 is the left
 * side of the first column and x = width the right side of the last.
 */
export interface IPhotoEnginePoint {
  /** The model's name for it, unique in the instance. */
  name?: string;

  /** Column edge coordinate. */
  x: number;

  /** Row edge coordinate. */
  y: number;

  /** The model's score of this point, or null when it gives none. */
  confidence: number | null;
}
