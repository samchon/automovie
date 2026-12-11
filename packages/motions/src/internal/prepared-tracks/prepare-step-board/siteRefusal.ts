import type { AutoMovieHumanSide } from "@automovie/interface";
import { createHumanMotionAbort, type HumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";


/** Explain the material-frame requirement. */
export function siteRefusal(axis: string, side: AutoMovieHumanSide): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "affordance",
    axis,
    value: side,
    reason: `the ${side} foot needs a world or prop support`,
    fix: "use a world point, a prop root or a prop site, optionally with a local offset",
  });
}
