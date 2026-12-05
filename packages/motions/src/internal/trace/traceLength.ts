import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanTrace, IAutoMovieVector3 } from "@automovie/interface";
import type { IHumanTracePathTimed } from "../trace-timing/IHumanTracePathTimed";
import { humanTraceLimits } from "../trace-placement/humanTraceLimits";
import { humanTracePathLayout } from "../trace-timing/humanTracePathLayout";
import { humanTracePathLength } from "../trace-timing/humanTracePathLength";
import { humanTracePathTime } from "../trace-timing/humanTracePathTime";
import { prepareHumanTraceDefaulted } from "../trace-placement/prepareHumanTraceDefaulted";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * How many seconds a path takes, for sizing the phase {@link along} or a
 * `trace` stage runs over: its length over the tracing speed, and never less
 * than its time-optimal timing at the hand's rate limits, so a window this
 * long is never refused.
 */
export function traceLength(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanTrace.ILength,
): number {
  if (!(props.speed > 0))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "speed",
      value: props.speed,
      reason: `a path is traced at a positive pace, and this one is ${props.speed} m/s`,
      fix: "give the pace in metres per second",
    });
  const points: IAutoMovieVector3[] = humanTracePathLayout(
    context,
    props.path,
    props.frame,
  );
  const timed: IHumanTracePathTimed = humanTracePathTime(
    points,
    humanTraceLimits(context).limit,
    prepareHumanTraceDefaulted(context)("contact.touch").value,
  );
  return Math.max(humanTracePathLength(points) / props.speed, timed.end);
}
