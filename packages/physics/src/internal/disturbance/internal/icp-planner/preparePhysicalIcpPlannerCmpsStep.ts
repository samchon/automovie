import type { PhysicalIcpPlannerCmps } from "../../physics/solver/PhysicalIcpPlannerCmps";
import { preparePhysicalIcpPlannerCmpsPivots } from "./preparePhysicalIcpPlannerCmpsPivots";

export function preparePhysicalIcpPlannerCmpsStep(
  foot: PhysicalIcpPlannerCmps.IFoot,
  parameters: PhysicalIcpPlannerCmps.IParameters,
): PhysicalIcpPlannerCmps.IPreparedStep {
  const pivots = preparePhysicalIcpPlannerCmpsPivots(foot, parameters);
  return { entry: pivots.entry(), exit: pivots.exit() };
}
