/** The named colour of a palette that is nearest to an observed pixel. */
export interface IPhotoColorMatch<Name extends string> {
  /** Observed sRGB colour as `#rrggbb`. */
  pixel: string;

  /** Name of the nearest palette colour. */
  color: Name;

  /** The palette's own notation of that colour. */
  hex: string;

  /**
   * Euclidean Oklab distance between both colours. Black and white are 1 apart.
   * The nearest colour can still be far from the pixel.
   */
  distance: number;
}
