import { createHumanMotionAbort, type HumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

/** Diagnose a missing or incompatible drive. */
export function plateRefusal(axis: string, value: string, fix: string): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "affordance",
    axis,
    value,
    reason: "the pedal needs a fixed plate with one independently driven coordinate",
    fix,
  });
}
