import { createHumanMotionAbort, type HumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

/**
 * The crossing's affordance refusal.
 * Parameter axis: The refused parameter's path.
 * Parameter value: The refused value.
 * Parameter reason: Why it is refused.
 * Returns: The refusal to throw.
 */
export function refusal(
  axis: string,
  value: string,
  reason: string,
): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "affordance",
    axis,
    value,
    reason,
    fix: "align the approach and select a reachable fixed crossing geometry",
  });
}
