/** Bounds of the motion of all pairs over the span that is looked at. */
export interface IPartBounds {
  /** The bound of both sides of the pair with this number together. */
  readonly of: (index: number) => number;

  /** Go on to another span, of which nothing is known yet. */
  readonly renew: () => void;
}
