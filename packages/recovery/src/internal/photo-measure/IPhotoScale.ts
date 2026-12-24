/** Scale of one photo and the marked length that gives it. */
export interface IPhotoScale {
  readonly mmPerPixel: number;

  /** The measure it was taken from, or null for the photo's own reference. */
  readonly by: string | null;

  /** Length across the pixels, millimetres. */
  readonly length: number;
  readonly pixels: number;
  readonly ends: ReadonlyMap<string, number>;

  /** Whether a person placed a mark it depends on, other than a reference. */
  readonly corrected: boolean;
}
