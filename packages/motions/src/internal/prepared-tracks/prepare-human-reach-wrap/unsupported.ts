import { createHumanMotionAbort, type HumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

/** Report the specific input that falls outside the prepared wrap. */
export function unsupported(axis: string, value: unknown, reason: string, fix: string): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "parameter",
    axis,
    value,
    reason,
    fix,
  });
}
