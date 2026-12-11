import type { AutoMovieHumanLimb } from "@automovie/interface";

import type { ITraceMiss } from "./ITraceMiss";
import { courseDetail } from "./courseDetail";
import { createHumanMotionAbort, type HumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

/** Report the first wrist candidate's unresolved contact or timing bound. */
export function traceRefusal(limb: AutoMovieHumanLimb, miss: ITraceMiss): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "reach",
    axis: "path",
    value: miss.gap,
    feasible: { kind: "range", minimum: 0, maximum: miss.bound, unit: "m" },
    reason: `the displayed ${limb} surface misses the timed trace by ${(miss.gap * 1000).toFixed(4)} mm at ${miss.time.toFixed(4)} s` +
      (miss.course === undefined ? "" : courseDetail(miss.course)),
    fix: "place the performer nearer or approach the trace with a different hand turn",
  });
}
