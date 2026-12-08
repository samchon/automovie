import type { IClimbStairsCarryBoardingBody } from "./IClimbStairsCarryBoardingBody";
import type { IClimbStairsCarryBoardingEntry } from "./IClimbStairsCarryBoardingEntry";

/**
 * What `boarded` reads: the entry ankles and the ankle's own height.
 */
export interface IClimbStairsCarryBoarding {
  /**
   * The entry's feet.
   */
  entry: IClimbStairsCarryBoardingEntry;

  /**
   * The body's ankle height.
   */
  body: IClimbStairsCarryBoardingBody;
}
