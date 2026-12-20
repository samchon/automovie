import type { PhysicalBalanceTypes } from "../../physics/dynamics/PhysicalBalanceTypes";

/** A planted foot ranked by its distance from the capture point. */
export interface IPhysicalDisturbanceResponseChooseRankedItem {
  /** The planted foot. */
  foot: PhysicalBalanceTypes.IPrepareDisturbanceSpanFoot;

  /** The foot's place among the planted feet. */
  index: number;

  /** The capture point's floor distance from the foot's centre, metres. */
  distance: number;
}
