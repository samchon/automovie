import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { prepareHumanCurve } from "../../prepared-tracks/prepareHumanCurve";
import { prepareReadPreparedScalar } from "../prepareReadPreparedScalar";
import { joinsGripAngle } from "./joinsGripAngle";
import { replaceGripSpans } from "./replaceGripSpans";

/** Add the closure rate and keep each angular segment monotone. */
export function gripAngleArrival(
  curve: IAutoMovieMotionHumanPreparedCurve,
  index: number,
  velocity: number,
  step: number,
): IAutoMovieMotionHumanPreparedCurve {
  const at: (t: number) => number = prepareReadPreparedScalar(curve);
  const previous: number = curve.times[index - 1]!;
  const closed: number = curve.times[index]!;
  const next: number = curve.times[index + 1]!;
  const angle: number = at(closed);
  const before: number = at(previous);
  const after: number = at(next);
  const travel: number = velocity * step;
  if (angle - travel === angle || angle + travel === angle) return curve;
  // If an earlier or later key contradicts the local tangent, the approach
  // turns on that side. Keep the fitted tangent over its neighboring pose
  // interval and put the turn on its own stop instead of overshooting a span.
  const enter: boolean = joinsGripAngle(
    angle - before,
    closed - previous,
    velocity,
  );
  const leave: boolean = joinsGripAngle(after - angle, next - closed, velocity);
  const spans: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "scalar",
    keys: [
      { type: "stop", time: previous, value: before },
      ...(enter ? [] : [{ type: "stop" as const, time: closed - step, value: angle - travel }]),
      { type: "velocity", time: closed, value: angle, velocity },
      ...(leave ? [] : [{ type: "stop" as const, time: closed + step, value: angle + travel }]),
      { type: "stop", time: next, value: after },
    ],
  });
  return replaceGripSpans(curve, index, spans);
}
