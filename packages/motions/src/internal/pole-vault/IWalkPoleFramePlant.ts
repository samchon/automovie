/**
 * A plant's straight carrying arm.
 */
export interface IWalkPoleFramePlant {
  /**
   * The arm's elevation above the horizontal ahead, degrees.
   */
  arm: number;

  /**
   * The grip's height above the floor, metres.
   */
  high: number;

  /**
   * The pole's elevation from the grip to its end, degrees, below the
   * horizontal.
   */
  pole: number;
}
