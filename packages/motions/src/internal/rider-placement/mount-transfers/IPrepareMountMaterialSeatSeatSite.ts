import type { IPrepareMountMaterialSeatSite } from "./IPrepareMountMaterialSeatSite";
import type { SeatBox } from "./SeatBox";

/**
 * The actual seat box and its named upper bearing.
 */
export interface IPrepareMountMaterialSeatSeatSite extends IPrepareMountMaterialSeatSite {
  /**
   * The supporting box in the observed model frame.
   */
  deck: SeatBox;
}
