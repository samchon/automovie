/** The pace of a stroke, seconds. */
export interface IRacketSeconds {
  /**
   * From the stand to the racket set, with any step.
   *
   * @exclusiveMinimum 0
   */
  readonly set: number;

  /**
   * From there to the farthest point behind.
   *
   * @exclusiveMinimum 0
   */
  readonly back: number;

  /**
   * From there through the ball to the end of the follow-through. The ball is met halfway.
   *
   * @exclusiveMinimum 0
   */
  readonly swing: number;

  /**
   * The follow-through held.
   *
   * @minimum 0
   */
  readonly hold: number;

  /**
   * Back to the stand.
   *
   * @exclusiveMinimum 0
   */
  readonly recover: number;
}
