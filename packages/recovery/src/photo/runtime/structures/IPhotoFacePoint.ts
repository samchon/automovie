/**
 * One vertex of a detected face on the oriented photo, at pixel-centre
 * coordinates.
 *
 * A vertex locates no anatomical site by itself.
 */
export interface IPhotoFacePoint {
  /** Column in pixels. */
  x: number;

  /** Row in pixels. */
  y: number;
}
