import type { PhysicalIcpPlannerTools } from "../../physics/solver/PhysicalIcpPlannerTools";

export interface IPhysicalDisturbanceFormCenterError {
  b: PhysicalIcpPlannerTools.IFloor;
  rate: number;
  gain: number;
}
