import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionPhasesAt,
  IAutoMovieResult,
} from "@automovie/interface";

import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import type { IPhaseTimingAnchor } from "./IPhaseTimingAnchor";

/** A phase that ends at an action second, refused when it opens after it. */
export function preparePhasePin(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  pin: IAutoMovieMotionPhasesAt,
): IPhaseTimingAnchor {
  return {
    pin,
    measure: (
      opening: number,
    ): IAutoMovieResult<number, IAutoMovieMotionError, null> =>
      ({ success: true, value: Math.max(0, pin.time - opening) }),
    check: (opening: number): IAutoMovieMotionError | undefined =>
      pin.time < opening - 1e-9
        ? toHumanMotionError({
            kind: "parameter",
            axis,
            value: pin,
            feasible: {
              kind: "range",
              minimum: opening,
              maximum: null,
              unit: "s",
            },
            reason: `the phase is pinned to end at ${pin.time} s but opens at ${opening} s`,
            fix: "pin the phase to a second after it opens, or shorten the phases before it",
          }, context.offset + opening)
        : undefined,
  };
}
