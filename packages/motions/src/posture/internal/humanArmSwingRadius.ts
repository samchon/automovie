import { HUMAN_ARM_CHART_SCALE } from "../../internal/arm-trajectory/kinematics/HUMAN_ARM_CHART_SCALE";
import type { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";

/*
 * The radius of an arm's chart disc in coordinate units: the chart's unit
 * disc, widened to the rest and the back arm's own swing.
 * Parameter c: The context.
 * Parameter a: The arm.
 * Returns: The radius.
 */
export function humanArmSwingRadius(
  c: Pick<HumanArmTrajectoryModel.IContext, "rest" | "back">,
  a: number,
): number {
  return Math.max(
    HUMAN_ARM_CHART_SCALE,
    Math.hypot(c.rest[a]![0]!, c.rest[a]![1]!),
    Math.hypot(c.back[a]![0]!, c.back[a]![1]!),
  );
}
