/**
 * A convex set of places over a face, an edge or a corner of a surface.
 *
 * Its section at a height is a flat convex piece whose corners go out evenly with the height. No
 * place of it lies nearer to the feature than its height.
 */
export interface IRoomCell {
  /** The direction of length one along which its heights are measured from the feature. */
  readonly axis: readonly [number, number, number];

  /**
   * Its corners on the feature, three numbers each, anticlockwise as seen against the axis. Those
   * of an edge and of a corner coincide.
   */
  readonly feet: readonly number[];

  /** How each corner moves for a metre of height, three numbers each. */
  readonly ways: readonly number[];

  /** Whether it goes as far below the feature as above it, which that of a face does. */
  readonly both: boolean;
}
