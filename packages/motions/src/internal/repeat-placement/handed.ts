import type {
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanRepeat,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * The point a stroke turns or traces, refused for a foot: a pivot, a twist,
 * an aim, a trace and a meeting stroke move a hand or what it holds; a foot
 * strokes only between two goals or along a slide.
 */
export function handed(
  effector: IAutoMovieMotionHumanEffector,
  stroke: IAutoMovieMotionHumanRepeat.IStroke,
): IAutoMovieMotionHumanEffector {
  if (effector.type === "foot")
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "effector",
      value: effector.type,
      reason: `a ${stroke.type} stroke moves a hand or what it holds, not a foot`,
      fix: "stroke a foot between two goals or along a slide",
    });
  return effector;
}
