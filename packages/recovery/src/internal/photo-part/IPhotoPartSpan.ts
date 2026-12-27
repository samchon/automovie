/** One length of a part as a photo shows it. */
export interface IPhotoPartSpan {
  /** Full length in pixels, or null when an end is missing. */
  readonly pixels: number | null;

  /** Share of the length that the photo shows. */
  readonly foreshortening: number;

  /** Angle between the length and the picture in degrees, or null without a turn. */
  readonly tilt: number | null;

  /** The same angle in a straight front view. */
  readonly lean: number;
}
