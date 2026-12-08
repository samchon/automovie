import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanTrace,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanTracePathLayout } from "../trace-timing/humanTracePathLayout";

/**
 * Where a path starts, as a frame target: the target an approach goal takes
 * before a `trace` stage, and the place an aimed approach's time is read to
 * (`AutoMovieMotionHumanReach.measure`).
 */
export function traceStart(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanTrace.IStart,
): IAutoMovieMotionFrameTarget {
  const first: IAutoMovieVector3 = humanTracePathLayout(
    context,
    props.path,
    props.frame,
  )[0]!;
  return {
    type: "offset",
    of: props.frame,
    transform: {
      position: first,
      rotation: AutoMovieEngineQuaternion.identity(),
    },
  };
}
