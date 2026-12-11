import { createHumanMotionAbort, type HumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

/**
 * The rope crossings' refusal.
 * Parameter axis: The refused parameter's path.
 * Parameter value: The refused value.
 * Parameter reason: Why it is refused.
 * Returns: The refusal to throw.
 */
export function refusal(
  axis: string,
  value: unknown,
  reason: string,
): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "reach",
    axis,
    value,
    reason,
    fix: "stage a longer rope or a nearer landing",
  });
}
