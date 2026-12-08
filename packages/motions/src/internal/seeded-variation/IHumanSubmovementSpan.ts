/**
 * One submovement before it is scaled into its movement.
 */
export interface IHumanSubmovementSpan {
  /**
   * The distance it covers: metres, or a share of the movement's distance
   * once scaled.
   */
  amplitude: number;

  /**
   * Its own seconds, before the movement's are shared out.
   */
  duration: number;
}
