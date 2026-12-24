/**
 * The foreground's highest and lowest rows on a photo, at pixel-centre rows.
 *
 * These bound the foreground, hair and footwear included; they are not the
 * vertex or the standing surface until a person confirms them. A side whose
 * foreground reaches the edge of the part the detector read is unobserved and
 * null.
 */
export interface IPhotoSilhouetteExtent {
  /** Highest edge row, or null when the foreground reaches the top. */
  top: number | null;

  /** Lowest edge row, or null when the foreground reaches the bottom. */
  bottom: number | null;
}
