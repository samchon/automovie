/** The convex outline of a part square to its line. */
export interface IGarmentSection {
  /** Its middle, by `side` and `front` from the line. */
  readonly centre: readonly [number, number];

  /** Distance from the middle to the outline at equal angles from `side` over `front`. */
  readonly radii: Float64Array;
}
