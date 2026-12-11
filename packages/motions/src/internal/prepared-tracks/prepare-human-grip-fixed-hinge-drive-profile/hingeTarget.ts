import { createHumanMotionAbort, type HumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

/** Name the material constraint needed to stage a profiled handle. */
export function hingeTarget(value: string): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "affordance",
    axis: "target",
    value,
    reason: "the profiled swing needs a posed handle that directly rides an independent, limited hinge on a fixed prop",
    fix: "stage the fixed prop, the hinge's stops and its moving handle",
  });
}
