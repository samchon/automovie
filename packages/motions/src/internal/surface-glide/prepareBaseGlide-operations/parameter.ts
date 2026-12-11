import { createHumanMotionAbort, type HumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

export function parameter(axis: string, value: unknown, fix: string): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "parameter",
    axis,
    value,
    reason: "the glide inputs do not fit its path or clock",
    fix,
  });
}
