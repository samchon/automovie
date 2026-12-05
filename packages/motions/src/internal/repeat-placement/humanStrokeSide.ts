import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanRepeat,
} from "@automovie/interface";

import { humanStrokeNeeded } from "./humanStrokeNeeded";
import { humanStrokeSideOf } from "./humanStrokeSideOf";

/**
 * The arm a stroke moves: the side of its own effector, or of the point the
 * command names. Refuses as `arm` does for a missing or non-arm point.
 */
export function humanStrokeSide(
  context: IAutoMovieMotionHumanActionContext,
  stroke: IAutoMovieMotionHumanRepeat.IStroke,
  effector: IAutoMovieMotionHumanEffector | undefined,
): AutoMovieHumanSide {
  if (stroke.type === "between") return humanStrokeSideOf(context, stroke.from.effector);
  return humanStrokeSideOf(
    context,
    humanStrokeNeeded(effector === undefined ? {} : { effector }, stroke),
  );
}
