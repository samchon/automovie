import { createHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

export function refuse(axis: string, value: string | number, reason: string): never {
  throw createHumanMotionAbort({
    kind: "affordance",
    axis,
    value,
    reason,
    fix: "stage a clear glove chamber with a separately held cuff",
  });
}
