/** The part of a solid below a plane, in the axes of its link. */
export interface ISubmerged {
  /** Cubic metres. */
  readonly volume: number;

  /** Its middle. */
  readonly centre: readonly [number, number, number];

  /** Area of the plane inside the solid, square metres. */
  readonly area: number;

  /** The middle of that area. */
  readonly middle: readonly [number, number, number];
}
