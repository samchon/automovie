import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhasesFilm,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { IPhaseTimingAnchor } from "./IPhaseTimingAnchor";
import type { IPhaseTimingMeasured } from "./IPhaseTimingMeasured";
import { isAnchoredPhaseLength } from "./isAnchoredPhaseLength";
import { measurePhaseLength } from "./measurePhaseLength";

/**
 * A phase that lasts until a film second, and takes no time once it has passed.
 *
 * `manner` scales the time reserved before that second as the clock scales the
 * phase that takes it.
 */
export function preparePhaseFilm(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  film: IAutoMovieMotionHumanPhasesFilm,
  manner: () => number,
): IAutoMovieResult<IPhaseTimingAnchor, IAutoMovieMotionError, null> {
  if (!Number.isFinite(film.time) || film.time < 0)
    return refuseHumanMotion({
      kind: "parameter",
      performer: context.subject,
      axis: `${axis}.time`,
      value: film.time,
      feasible: { kind: "range", minimum: 0, maximum: null, unit: "s" },
      reason: "a film second is 0 or later",
      fix: "name a second of the film",
    }, context.offset);
  const before: IAutoMovieResult<IPhaseTimingMeasured, IAutoMovieMotionError, null> =
    film.before === undefined
      ? { success: true, value: { duration: 0, uses: [] } }
      : isAnchoredPhaseLength(film.before)
        ? refuseHumanMotion({
            kind: "parameter",
            performer: context.subject,
            axis: `${axis}.before`,
            value: film.before.type,
            reason: "the time before a film second cannot wait for another instant",
            fix: "give it in seconds or as a timed length",
          }, context.offset)
        : measurePhaseLength(context, `${axis}.before`, film.before);
  if (!before.success) return before;
  const close: number =
    film.time - context.offset -
    (before.value.duration === 0 ? 0 : before.value.duration * manner());
  return withContactWarnings<IAutoMovieResult<IPhaseTimingAnchor, IAutoMovieMotionError, null>>(
    {
      success: true,
      value: {
        measure: (
          opening: number,
        ): IAutoMovieResult<number, IAutoMovieMotionError, null> => ({
          success: true,
          value: Math.max(0, close - opening),
        }),
      },
    },
    before,
  );
}
