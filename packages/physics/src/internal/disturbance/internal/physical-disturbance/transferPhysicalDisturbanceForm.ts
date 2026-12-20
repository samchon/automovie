import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import type { PhysicalDisturbanceForm } from "../../physics/dynamics/PhysicalDisturbanceForm";
import type { PhysicalIcpPlanner } from "../../physics/solver/PhysicalIcpPlanner";
import { midPhysicalIcpPlannerToolsFeet } from "../icp-planner/midPhysicalIcpPlannerToolsFeet";
import { preparePhysicalIcpPlannerToolsDetach } from "../icp-planner/preparePhysicalIcpPlannerToolsDetach";
import { attachedPhysicalDisturbanceForm } from "./attachedPhysicalDisturbanceForm";
import { cubicPhysicalDisturbanceForm } from "./cubicPhysicalDisturbanceForm";

export function transferPhysicalDisturbanceForm(
  start: number,
  plan: PhysicalIcpPlanner.ITransferPlan,
  soles: PhysicalIcpPlanner.ISoles,
): PhysicalDisturbanceForm.IReference {
  const middle: PhysicalPlanarPolygon.IFrame = midPhysicalIcpPlannerToolsFeet(
    soles.left,
    soles.right,
    plan.fallback,
  );
  return cubicPhysicalDisturbanceForm(
    start,
    plan.cubicDuration,
    preparePhysicalIcpPlannerToolsDetach(
      attachedPhysicalDisturbanceForm(plan.initial.frame, middle, soles),
    )(plan.initial.state),
    preparePhysicalIcpPlannerToolsDetach(
      attachedPhysicalDisturbanceForm(plan.final.frame, middle, soles),
    )(plan.final.state),
  );
}
