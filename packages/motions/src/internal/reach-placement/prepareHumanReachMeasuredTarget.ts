import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import type {
  IHumanReachMeasuredResult as IMeasuredReach,
} from "./IHumanReachMeasuredResult";
import type { IHumanReachMeasuring as IMeasuring } from "./IHumanReachMeasuring";
import { prepareHumanReachLaidEnd } from "./prepareHumanReachLaidEnd";
import {
  prepareHumanReachMeasuredPoint as prepareMeasuredPoint,
} from "./prepareHumanReachMeasuredPoint";

/**
 * `AutoMovieMotionHumanReach.prepareMeasure` with its defaults' uses, by the
 * target and then the second: on the entry posture, or, when the context
 * carries parts (`AutoMovieMotionHumanAuthoring.over`), on the body they carry
 * at that second, so a step or a lean beneath brings the root along. An
 * aligned end effector is judged at the end joint its goal lays on the target
 * (`prepareHumanReachLaidEnd`).
 */
export function prepareHumanReachMeasuredTarget(
  context: IAutoMovieMotionHumanActionContext,
  props: IMeasuring,
): (target: IAutoMovieMotionFrameTarget) => (t: number) => IMeasuredReach {
  const measure = prepareMeasuredPoint(context, props);
  const beneath: ((t: number) => IAutoMovieMotionHumanPosture) | undefined =
    context.beneath?.length ? prepareHumanBeneath(context) : undefined;
  const lay = prepareHumanReachLaidEnd(context, props);
  return (target) => {
    const frameAt = prepareHumanFrame(context, target)().at;
    const laid:
      | ((posture: IAutoMovieMotionHumanPosture, t: number) => IAutoMovieVector3)
      | undefined = lay?.(target);
    return (t) => {
      const frame = frameAt(t);
      return {
        frame,
        ...measure(
          frame.position,
          beneath?.(t),
          laid === undefined
            ? undefined
            : (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
                laid(posture, t),
        ),
      };
    };
  };
}
