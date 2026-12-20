import type { PhysicalDisturbanceResponse } from "../../physics/dynamics/PhysicalDisturbanceResponse";
import type { PhysicalIcpPlanner } from "../../physics/solver/PhysicalIcpPlanner";
import type { PhysicalIcpPlannerTools } from "../../physics/solver/PhysicalIcpPlannerTools";
import { PHYSICAL_ICP_PLANNER_DEFAULTS } from "../icp-planner/PHYSICAL_ICP_PLANNER_DEFAULTS";
import { standingPhysicalIcpPlanner } from "../icp-planner/standingPhysicalIcpPlanner";
import { physicalPushRecoveryReset } from "../physical-push-recovery/physicalPushRecoveryReset";
import { solesPhysicalDisturbanceResponse } from "./solesPhysicalDisturbanceResponse";
import { targetPhysicalDisturbanceResponse } from "./targetPhysicalDisturbanceResponse";
import { testPhysicalDisturbanceResponse } from "./testPhysicalDisturbanceResponse";
import { transferPhysicalDisturbanceForm } from "./transferPhysicalDisturbanceForm";
import { withPhysicalDisturbanceResponseReference } from "./withPhysicalDisturbanceResponseReference";

export function exitPhysicalDisturbanceBranches(
  scope: PhysicalDisturbanceResponse.IResponse,
): PhysicalDisturbanceResponse.IResponse {
  const { t } = scope;
  const hold: NonNullable<PhysicalDisturbanceResponse.IResponse["hold"]> = scope.hold!;
  const point: PhysicalIcpPlannerTools.IFloor =
    scope.motion.at(t).position;
  const error: number = Math.hypot(
    scope.state.xi.x - point.x,
    scope.state.xi.z - point.z,
  );
  if (!hold.checked && error >= scope.tolerance)
    return {
      ...scope,
      hold: {
        checked: true,
        done:
          t + Math.log(error / scope.tolerance) / (scope.omega * scope.across),
      },
    };
  const soles: PhysicalIcpPlanner.ISoles =
    solesPhysicalDisturbanceResponse(scope);
  const reference = transferPhysicalDisturbanceForm(
    t,
    standingPhysicalIcpPlanner({
      soles,
      from: { position: point, velocity: { x: 0, z: 0 } },
      to: targetPhysicalDisturbanceResponse(scope),
    }),
    soles,
  );
  return testPhysicalDisturbanceResponse({
    ...withPhysicalDisturbanceResponseReference(scope, reference),
    branches: [...scope.branches, { kind: "standing", time: t }],
    standingEnd:
      t + PHYSICAL_ICP_PLANNER_DEFAULTS.finalTransfer,
    mode: "standing",
    recovery: physicalPushRecoveryReset(scope.recovery),
    hold: undefined,
  });
}
