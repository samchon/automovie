import type { PhysicalBalanceTypes } from "../../physics/dynamics/PhysicalBalanceTypes";
import type { PhysicalDisturbanceResponse } from "../../physics/dynamics/PhysicalDisturbanceResponse";
import type { PhysicalIcpPlanner } from "../../physics/solver/PhysicalIcpPlanner";
import type { PhysicalIcpPlannerTools } from "../../physics/solver/PhysicalIcpPlannerTools";
import { preparePhysicalIcpPlannerSingleSupport } from "../icp-planner/preparePhysicalIcpPlannerSingleSupport";

export function preparePhysicalDisturbancePlacementPlan(
  scope: PhysicalDisturbanceResponse.IResponse,
  support: PhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
  swing: PhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
): (
  target: PhysicalIcpPlannerTools.IFloor,
  duration: number,
) => PhysicalIcpPlanner.ISinglePlan {
  const plan = preparePhysicalIcpPlannerSingleSupport({
    support,
    omega: scope.omega,
  });
  return (
    target: PhysicalIcpPlannerTools.IFloor,
    duration: number,
  ): PhysicalIcpPlanner.ISinglePlan => {
    const landing: PhysicalBalanceTypes.IPrepareDisturbanceSpanFoot =
      {
        ...swing,
        frame: { origin: target, forward: swing.frame.forward },
      };
    return plan(landing, duration);
  };
}
