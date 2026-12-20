import type { PhysicalDisturbanceForm } from "../../physics/dynamics/PhysicalDisturbanceForm";
import type { PhysicalDisturbanceResponse } from "../../physics/dynamics/PhysicalDisturbanceResponse";
import { PHYSICAL_ICP_PLANNER_DEFAULTS } from "../icp-planner/PHYSICAL_ICP_PLANNER_DEFAULTS";
import { preparePhysicalIcpPlannerCmpsBetween } from "../icp-planner/preparePhysicalIcpPlannerCmpsBetween";

export function preparePhysicalDisturbanceResponsePair(
  left: PhysicalDisturbanceForm.Foot,
  right: PhysicalDisturbanceForm.Foot,
): PhysicalDisturbanceResponse.IResponsePair {
  const position = preparePhysicalIcpPlannerCmpsBetween(
    right,
    PHYSICAL_ICP_PLANNER_DEFAULTS,
  )(left);
  return { left, right, target: { position, velocity: { x: 0, z: 0 } } };
}
