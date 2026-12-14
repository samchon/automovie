import type { IPlaceRideFeetRideFoot } from "../IPlaceRideFeetRideFoot";
import { preparePlaceRideFeetAcquire } from "../preparePlaceRideFeetAcquire";
import type { ILeg } from "./ILeg";

/**
 * A placed foot's side with the reader of its acquisition of its surface.
 */
export interface IAcquiring {
  foot: IPlaceRideFeetRideFoot;
  leg: ILeg;
  acquire: ReturnType<typeof preparePlaceRideFeetAcquire>;
}
