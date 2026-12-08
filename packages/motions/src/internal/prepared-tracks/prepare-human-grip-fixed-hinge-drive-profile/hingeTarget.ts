import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/** Name the material constraint needed to stage a profiled handle. */
export function hingeTarget(value: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: "target",
    value,
    reason: "the profiled swing needs a posed handle that directly rides an independent, limited hinge on a fixed prop",
    fix: "stage the fixed prop, the hinge's stops and its moving handle",
  });
}
