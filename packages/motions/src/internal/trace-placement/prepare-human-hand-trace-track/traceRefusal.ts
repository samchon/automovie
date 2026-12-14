import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import type { ITraceMiss } from "./ITraceMiss";
import { courseDetail } from "./courseDetail";

/** Report the first wrist candidate's unresolved contact or timing bound. */
export function traceRefusal(
  context: IAutoMovieMotionHumanActionContext,
  limb: AutoMovieHumanLimb,
  miss: ITraceMiss,
  point: IAutoMovieVector3,
): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
  return refuseHumanMotion({
    performer: context.subject,
    kind: "reach",
    axis: "path",
    value: miss.gap,
    feasible: { kind: "range", minimum: 0, maximum: miss.bound, unit: "m" },
    reason: `the displayed ${limb} surface misses the timed trace by ${(miss.gap * 1000).toFixed(4)} mm at ${miss.time.toFixed(4)} s` +
      (miss.course === undefined ? "" : courseDetail(miss.course)),
    fix: "place the performer nearer or approach the trace with a different hand turn",
  }, context.offset + miss.time, point);
}
