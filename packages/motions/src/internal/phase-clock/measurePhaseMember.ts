import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import type { IPhaseTimingMeasured } from "./IPhaseTimingMeasured";
import { isAnchoredPhaseLength } from "./isAnchoredPhaseLength";
import { measurePhaseLength } from "./measurePhaseLength";

/**
 * The seconds of a length that another length is made of, refused when they
 * depend on the second the phase opens at.
 */
export function measurePhaseMember(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  length: IAutoMovieMotionHumanPhases.Length,
): IAutoMovieResult<IPhaseTimingMeasured, IAutoMovieMotionError, null> {
  return isAnchoredPhaseLength(length)
    ? refuseHumanMotion({
        kind: "parameter",
        performer: context.subject,
        axis,
        value: length.type,
        reason: "a length that depends on its phase's opening has no seconds of its own to combine",
        fix: "combine lengths of their own seconds, or end each phase at its own instant",
      }, context.offset)
    : measurePhaseLength(context, axis, length);
}
