import type { IPlaceRideFeetRetained } from "./IPlaceRideFeetRetained";
import type { IPlaceRideFeetRideFoot } from "./IPlaceRideFeetRideFoot";
import type { IPlaceRideFeetRidePedal } from "./IPlaceRideFeetRidePedal";

/**
 * A ride's acquired, retained stirrup, and part-relative pedal supports.
 */
export interface IPlaceRideFeetSupports {
  /**
   * Feet already resting on a moving part.
   */
  pedals: IPlaceRideFeetRidePedal[];

  /**
   * Feet acquired onto their named support.
   */
  placed: IPlaceRideFeetRideFoot[];

  /**
   * Feet continuing their entering stirrup fit.
   */
  retained: IPlaceRideFeetRetained[];
}
