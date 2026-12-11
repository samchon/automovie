import { createHumanMotionAbort, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

export function certifyHumanHandSequenceBlocked(value: number, reason: string): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "reach",
    axis: "keys",
    value,
    reason,
    fix: "change the digit angles or add a clear intermediate key",
  });
}
