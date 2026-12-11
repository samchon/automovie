import { createHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

/**
 * Report the failed boarding premise in the action's existing refusal form.
 */
export function refuse(
  axis: string,
  value: unknown,
  reason: string,
  fix: string,
): never {
  throw createHumanMotionAbort({
    kind: "base",
    axis,
    value,
    feasible: null,
    reason,
    fix,
  });
}
