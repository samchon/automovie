import type { PhysicalDisturbanceResponse } from "../../physics/dynamics/PhysicalDisturbanceResponse";
import type { PhysicalIcpPlannerTools } from "../../physics/solver/PhysicalIcpPlannerTools";

export function targetPhysicalDisturbanceResponse(
  scope: PhysicalDisturbanceResponse.IResponse,
): PhysicalIcpPlannerTools.IState {
  return scope.pair?.target ?? scope.authored;
}
