import type { IClearancePart } from "./IClearancePart";

/** Bounds of the motion of all pairs over the span that is looked at. */
export interface IPartBounds {
  /** The bound of both sides of the pair with this number together. */
  readonly of: (index: number) => number;

  /** Go on to another span, of which nothing is known yet. */
  readonly renew: () => void;

  /**
   * Create a sibling bound reader sharing the same `(part, common)` slot mapping
   * with independent value and span-version storage.
   */
  readonly fork: (
    bound: (part: IClearancePart, common: number) => number,
  ) => IPartBounds;
}
