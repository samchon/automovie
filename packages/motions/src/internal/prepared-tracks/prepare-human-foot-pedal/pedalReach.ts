import { createHumanMotionAbort, type HumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

/** Diagnose a pedal placement the requested rocker cannot follow. */
export function pedalReach(site: string, reason: string): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "reach",
    axis: "target",
    value: site,
    reason,
    fix: "stage the ball on the released plate and place the heel or ankle within reach of the stroke",
  });
}
