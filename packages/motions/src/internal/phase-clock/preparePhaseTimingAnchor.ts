import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IPhaseBeatTimes } from "./IPhaseBeatTimes";
import type { IPhaseTimingAnchor } from "./IPhaseTimingAnchor";
import type { IPhaseTimingAxis } from "./IPhaseTimingAxis";
import { isAnchoredPhaseLength } from "./isAnchoredPhaseLength";
import { prepareCycleSpanSeconds } from "./prepareCycleSpanSeconds";
import { preparePhaseFilm } from "./preparePhaseFilm";
import { preparePhasePin } from "./preparePhasePin";
import { preparePhaseReaction } from "./preparePhaseReaction";
import { preparePhaseUntil } from "./preparePhaseUntil";
import { readPhaseBeat } from "./readPhaseBeat";
import { readPhaseCycle } from "./readPhaseCycle";

/**
 * The anchor of a phase whose length depends on its opening, none for a length
 * of its own.
 *
 * A cycle span measures from the film second its phase opens at. A pinned
 * phase lasts until its second or beat, never negative, and is refused when it
 * opens after it. A wait lasts until the other action's event, the performer's
 * reaction to that action or a film second.
 *
 * @param context The action's context.
 * @param axis The phase's length and axis.
 * @param beats The clock's reader of beat sources.
 * @param following The manner factor of the phase after this one.
 * @returns The anchor, or none.
 */
export function preparePhaseTimingAnchor(
  context: IAutoMovieMotionHumanActionContext,
  axis: IPhaseTimingAxis,
  beats: IPhaseBeatTimes,
  following: () => number,
): IAutoMovieResult<IPhaseTimingAnchor | undefined, IAutoMovieMotionError, null> {
  const length: IAutoMovieMotionHumanPhases.Length = axis.length;
  if (!isAnchoredPhaseLength(length)) return { success: true, value: undefined };
  switch (length.type) {
    case "at":
      return {
        success: true,
        value: preparePhasePin(context, axis.axis, length),
      };
    case "beat": {
      const time: ReturnType<typeof readPhaseBeat> = readPhaseBeat(
        axis.axis,
        length,
        beats,
      );
      return time.success
        ? {
            ...time,
            value: preparePhasePin(context, axis.axis, {
              type: "at",
              time: time.value,
            }),
          }
        : time;
    }
    case "until":
      return preparePhaseUntil(context, axis.axis, length, following);
    case "reaction":
      return preparePhaseReaction(context, axis.axis, length);
    case "film":
      return preparePhaseFilm(context, axis.axis, length, following);
    case "cycle": {
      const cycle: ReturnType<typeof readPhaseCycle> = readPhaseCycle(
        context,
        axis.axis,
        length,
      );
      if (!cycle.success) return cycle;
      const spanned: ReturnType<typeof prepareCycleSpanSeconds> =
        prepareCycleSpanSeconds(axis.axis, length, cycle.value);
      const offset: number = context.offset;
      return {
        ...cycle,
        value: {
          measure: (opening: number): ReturnType<typeof spanned> =>
            spanned(offset + opening),
        },
      };
    }
  }
}
