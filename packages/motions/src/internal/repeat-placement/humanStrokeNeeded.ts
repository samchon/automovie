import type {
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanRepeat,
} from "@automovie/interface";

import type { IHumanStrokeArm } from "./IHumanStrokeArm";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

/**
 * The point a stroke moves, refused when neither the stroke stage nor the
 * command names one.
 */
export function humanStrokeNeeded(
  props: Pick<IHumanStrokeArm, "effector">,
  stroke: IAutoMovieMotionHumanRepeat.IStroke,
): IAutoMovieMotionHumanEffector {
  const effector: IAutoMovieMotionHumanEffector | undefined =
    "effector" in stroke && stroke.effector !== undefined
      ? stroke.effector
      : props.effector;
  if (effector === undefined)
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: "effector",
      value: stroke.type,
      reason: `a ${stroke.type} stroke needs the point that strokes`,
      fix: "name the effector on the stroke stage or the command",
    });
  return effector;
}
