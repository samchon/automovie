/** How an unbent surface goes from one place to another: its middle straight, and an even turn. */
export interface IGapTurn {
  /** The middle of its box in its own frame. */
  readonly middle: Float64Array;

  /** Where that is in the world at the beginning. */
  readonly start: Float64Array;

  /** The way of it to the end, metres. */
  readonly way: Float64Array;

  /** The unit axes at the beginning, one after the other. */
  readonly axes: Float64Array;

  /** The greater length of each axis at the two ends. */
  readonly size: Float64Array;

  /** Half of the box along each axis in the world, metres. */
  readonly half: Float64Array;

  /** Greatest distance from the centre to any corner, metres. */
  readonly radius: number;

  /** The unit axis of the turn. */
  readonly pole: Float64Array;

  /** The angle of the turn, radians, at most half a turn. */
  readonly angle: number;

  /**
   * Metres by which a point may be off this motion at one of the ends, together with the rounding
   * of a frame placed between them.
   */
  readonly off: number;
}
