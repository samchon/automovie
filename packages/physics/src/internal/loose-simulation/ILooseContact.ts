/** One point at which two solids are near or overlap. */
export interface ILooseContact {
  /**
   * What makes the point: a corner, or an edge over an edge. It stays the same while both
   * slide, so what holds there is found again. -1 for the deepest point of both.
   */
  readonly id: number;

  /** Where, metres in the world. */
  readonly place: readonly [number, number, number];

  /** Unit direction from the first solid to the second. */
  readonly normal: readonly [number, number, number];

  /** Metres by which both overlap there, negative for a gap. */
  readonly depth: number;
}
