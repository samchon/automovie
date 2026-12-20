import type { PhysicalDisturbanceResponse } from "../../physics/dynamics/PhysicalDisturbanceResponse";
import type { PhysicalIcpPlanner } from "../../physics/solver/PhysicalIcpPlanner";

export function solesPhysicalDisturbanceResponse(
  scope: PhysicalDisturbanceResponse.IResponse,
): PhysicalIcpPlanner.ISoles {
  return {
    left: scope.pair!.left.frame,
    right: scope.pair!.right.frame,
  };
}
