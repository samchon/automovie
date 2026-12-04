import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";
import { prepareHumanFrame } from "../../authoring/internal/prepareHumanFrame";
import type {
  IHumanReachMeasuredResult as IMeasuredReach,
} from "./IHumanReachMeasuredResult";
import type { IHumanReachMeasuring as IMeasuring } from "./IHumanReachMeasuring";
import {
  prepareHumanReachMeasuredPoint as prepareMeasuredPoint,
} from "./prepareHumanReachMeasuredPoint";

/**
 * `AutoMovieMotionHumanReach.prepareMeasure` with its defaults' uses, on the
 * entry posture, by the target and then the second.
 */
export function prepareHumanReachMeasuredTarget(
  context: IAutoMovieMotionHumanActionContext,
  props: IMeasuring,
): (target: IAutoMovieMotionFrameTarget) => (t: number) => IMeasuredReach {
  const measure = prepareMeasuredPoint(context, props);
  return (target) => {
    const frameAt = prepareHumanFrame(context, target)().at;
    return (t) => {
      const frame = frameAt(t);
      return { frame, ...measure(frame.position) };
    };
  };
}
