import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import type { PhysicalIcpPlanner } from "../../physics/solver/PhysicalIcpPlanner";
import { PHYSICAL_ICP_PLANNER_DEFAULTS } from "./PHYSICAL_ICP_PLANNER_DEFAULTS";
import { midPhysicalIcpPlannerToolsFeet } from "./midPhysicalIcpPlannerToolsFeet";
import { transferPhysicalIcpPlanner } from "./transferPhysicalIcpPlanner";

export function standingPhysicalIcpPlanner(
  input: PhysicalIcpPlanner.IStandingInput,
): PhysicalIcpPlanner.ITransferPlan {
  const p: PhysicalIcpPlanner.IParameters = {
    ...PHYSICAL_ICP_PLANNER_DEFAULTS,
    ...input.parameters,
  };
  const middle: PhysicalPlanarPolygon.IFrame = midPhysicalIcpPlannerToolsFeet(
    input.soles.left,
    input.soles.right,
    { origin: { x: 0, z: 0 }, forward: { x: 1, z: 0 } },
  );
  return transferPhysicalIcpPlanner(
    p,
    input.soles,
    middle,
    "midFeet",
    input.from,
    input.to,
  );
}
