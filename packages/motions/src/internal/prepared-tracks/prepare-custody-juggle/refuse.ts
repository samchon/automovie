import { createHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

/** Refuse an infeasible input before publishing the schedule. */
export function refuse(axis: string, value: unknown, reason: string, fix: string): never {
  throw createHumanMotionAbort({
    kind: "parameter",
    axis,
    value,
    reason,
    fix,
  });
}
