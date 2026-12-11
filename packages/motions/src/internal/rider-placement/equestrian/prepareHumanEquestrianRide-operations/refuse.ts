import { createHumanMotionAbort } from "../../../human-refusal-diagnostics/humanMotionAbort";

/**
 * Report a timeline that cannot be sampled as authored.
 */
export function refuse(
  axis: string,
  value: unknown,
  reason: string,
  fix: string,
): never {
  throw createHumanMotionAbort({
    kind: "parameter",
    axis,
    value,
    feasible: null,
    reason,
    fix,
  });
}
