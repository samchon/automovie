/** The swing of a body that changes its shape. */
export interface IShapedPendulum {
  /** Seconds after the start at which the centre of mass passes straight below the axis, ascending. */
  readonly bottoms: readonly number[];

  /**
   * The body's own downward axis at a time within the swing: radians from
   * straight below, counting on past the top, and radians per second.
   *
   * @param left Whether to read the limit from before, where the shape's speed jumps.
   */
  at(second: number, left: boolean): { angle: number; rate: number };
}
