/**
 * One horizontal stretch of foreground on a photo row, at pixel-centre
 * columns.
 *
 * An edge lies where the foreground probability crosses one half between two
 * neighbouring cells. A run that reaches the photo's side has no observed
 * edge there, so that side is null.
 */
export interface IPhotoSilhouetteRun {
  /** Left edge column, or null when the run reaches the photo's left side. */
  left: number | null;

  /** Right edge column, or null when the run reaches the photo's right side. */
  right: number | null;
}
