/**
 * One Face Mesh vertex on the oriented photo, at pixel-centre coordinates.
 *
 * Face Mesh reports no per-vertex confidence, and a vertex locates no
 * anatomical site by itself.
 */
export interface IPhotoFacePoint {
  /** Column in pixels. */
  x: number;

  /** Row in pixels. */
  y: number;
}
