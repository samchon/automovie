/** A point that sticks to a solid or to a triangle or a piece of loose matter. */
export interface ILooseGlue {
  /** Number of the statement. */
  readonly statement: number;

  /** Number of the point. */
  readonly point: number;

  /** Number of the solid, or -1. */
  readonly solid: number;

  /** The points of the other side. Empty for a solid. */
  readonly points: readonly number[];

  /** Their weights. */
  readonly weights: readonly number[];

  /**
   * Where the point stands: in the axes of the link of the solid, metres. Against a triangle
   * only the third number counts, which is the way along its normal, and against a piece the way from the piece in world axes.
   */
  readonly anchor: readonly [number, number, number];

  /** Newtons that it bears. Infinite in the step that catches it, and 0 where it let go and was not apart since. */
  readonly bears: number;
}
