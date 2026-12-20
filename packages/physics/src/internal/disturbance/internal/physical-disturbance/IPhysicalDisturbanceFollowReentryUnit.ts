import type { PhysicalIcpPlannerTools } from "../../physics/solver/PhysicalIcpPlannerTools";

/** One unit direction of the re-entry gain operator. */
export interface IPhysicalDisturbanceFollowReentryUnit {
  /** The part's unit direction. */
  u: PhysicalIcpPlannerTools.IFloor;

  /** One plus the part's gain. */
  k: number;
}
