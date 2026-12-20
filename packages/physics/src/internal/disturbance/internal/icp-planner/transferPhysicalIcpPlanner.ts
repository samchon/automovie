import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import type { PhysicalIcpPlanner } from "../../physics/solver/PhysicalIcpPlanner";
import type { PhysicalIcpPlannerTools } from "../../physics/solver/PhysicalIcpPlannerTools";
import { preparePhysicalIcpPlannerToolsAttach } from "./preparePhysicalIcpPlannerToolsAttach";

/**
 * Build a double-support plan over the final transfer (l.611-620).
 *
 * The cubic runs between two capture points and rates
 * (`ICPPlannerTrajectoryGenerator` l.39-105), its start attached once to the
 * given frame and its end to the mid-feet frame (`setInitialConditions` and
 * `setFinalConditions` l.44-64). The first mid-feet frame uses an identity
 * rotation, the fallback's world-forward axis.
 */
export function transferPhysicalIcpPlanner(
  p: PhysicalIcpPlanner.IParameters,
  soles: PhysicalIcpPlanner.ISoles,
  middle: PhysicalPlanarPolygon.IFrame,
  initial: PhysicalIcpPlanner.IAttachment,
  from: PhysicalIcpPlannerTools.IState,
  to: PhysicalIcpPlannerTools.IState,
): PhysicalIcpPlanner.ITransferPlan {
  const frame: PhysicalPlanarPolygon.IFrame =
    initial === "midFeet"
      ? middle
      : initial === "left"
        ? soles.left
        : soles.right;
  return {
    kind: "transfer",
    duration: p.finalTransfer,
    decay: p.velocityDecay,
    cubicDuration: p.finalTransfer,
    initial: {
      frame: initial,
      state: preparePhysicalIcpPlannerToolsAttach(frame)(from),
    },
    final: {
      frame: "midFeet",
      state: preparePhysicalIcpPlannerToolsAttach(middle)(to),
    },
    fallback: middle,
  };
}
