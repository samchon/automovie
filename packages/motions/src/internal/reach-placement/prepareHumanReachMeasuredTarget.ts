import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import type {
  IHumanReachMeasuredResult as IMeasuredReach,
} from "./IHumanReachMeasuredResult";
import type { IHumanReachMeasuring as IMeasuring } from "./IHumanReachMeasuring";
import {
  prepareHumanReachMeasuredPoint as prepareMeasuredPoint,
} from "./prepareHumanReachMeasuredPoint";

/**
 * `AutoMovieMotionHumanReach.prepareMeasure` with its defaults' uses, by the
 * target and then the second: on the entry posture, or, when the context
 * carries parts (`AutoMovieMotionHumanAuthoring.over`), on the body they carry
 * at that second, so a step or a lean beneath brings the root along.
 */
export function prepareHumanReachMeasuredTarget(
  context: IAutoMovieMotionHumanActionContext,
  props: IMeasuring,
): (target: IAutoMovieMotionFrameTarget) => (t: number) => IMeasuredReach {
  const measure = prepareMeasuredPoint(context, props);
  const beneath: ((t: number) => IAutoMovieMotionHumanPosture) | undefined =
    context.beneath?.length ? prepareHumanBeneath(context) : undefined;
  return (target) => {
    const frameAt = prepareHumanFrame(context, target)().at;
    return (t) => {
      const frame = frameAt(t);
      return { frame, ...measure(frame.position, beneath?.(t)) };
    };
  };
}
