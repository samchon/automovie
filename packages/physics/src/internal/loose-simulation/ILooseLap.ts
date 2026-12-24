/** What is kept of a place at which cords touch each other, from one step to the next. */
export interface ILooseLap {
  /** Number of a point, or that of a piece behind all points. */
  readonly a: number;

  /** Number of the piece on which it lies. */
  readonly b: number;

  /**
   * 0 for an overlap of the begin that pushes nothing, 1 in touch, 2 let go and not apart since, which only
   * two pieces are, 3 stuck, 5 in touch and sliding with a friction of its own.
   */
  readonly mark: 0 | 1 | 2 | 3 | 5;

  /**
   * How far the matter of the first side has drawn the spring of the friction against the second, metres
   * in the world. Of what is stuck it is the way from the second side to the first that both keep.
   */
  readonly anchor: readonly [number, number, number];

  /** Shares of both pieces at which both are stuck. Of a point the first is 0. */
  readonly feet: readonly [number, number];

  /** Metres of the overlap at the begin that is left. It pushes nothing. */
  readonly sunk: number;
}
