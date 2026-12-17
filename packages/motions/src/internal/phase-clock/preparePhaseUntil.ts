import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesUntil,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { IPhaseTimingAnchor } from "./IPhaseTimingAnchor";
import type { IPhaseTimingMeasured } from "./IPhaseTimingMeasured";
import { isAnchoredPhaseLength } from "./isAnchoredPhaseLength";
import { measurePhaseLength } from "./measurePhaseLength";

/**
 * A wait for another placed action's event.
 *
 * `manner` scales the time reserved before the event as the clock scales the
 * phase that takes it. The time added after the event keeps its seconds.
 */
export function preparePhaseUntil(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  until: IAutoMovieMotionHumanPhasesUntil,
  manner: () => number,
): IAutoMovieResult<IPhaseTimingAnchor, IAutoMovieMotionError, null> {
  const placed: ReturnType<typeof context.action> = context.action(until.against);
  if (!placed.success) return placed;
  const motion: IAutoMovieMotionHumanPrepared = placed.value.motion;
  const name: string | undefined = until.event ?? motion.decisive;
  const event: IAutoMovieMotionEvent | undefined = motion.events.find(
    (candidate: IAutoMovieMotionEvent): boolean => candidate.name === name,
  );
  if (event === undefined)
    return withContactWarnings(refuseHumanMotion({
      kind: "parameter",
      performer: context.subject,
      axis: `${axis}.event`,
      value: name,
      feasible: {
        kind: "alternatives",
        values: motion.events.map(
          (candidate: IAutoMovieMotionEvent): string => candidate.name,
        ),
      },
      reason:
        name === undefined
          ? `the ${placed.value.name} waited for has no decisive event`
          : `the ${placed.value.name} waited for has no event "${name}"`,
      fix: "name an event of that action",
    }, context.offset), placed);
  const before: ReturnType<typeof own> = own("before", until.before);
  const after: ReturnType<typeof own> = own("after", until.after);
  if (!before.success) return withContactWarnings(before, placed, after);
  if (!after.success) return withContactWarnings(after, placed, before);
  const close: number =
    placed.value.offset + event.time - context.offset -
    (before.value.duration === 0 ? 0 : before.value.duration * manner());
  return withContactWarnings<IAutoMovieResult<IPhaseTimingAnchor, IAutoMovieMotionError, null>>(
    {
      success: true,
      value: {
        uses: after.value.uses,
        measure: (
          opening: number,
        ): IAutoMovieResult<number, IAutoMovieMotionError, null> => ({
          success: true,
          value: Math.max(0, close - opening) + after.value.duration,
        }),
      },
    },
    placed,
    before,
    after,
  );

  function own(
    side: "before" | "after",
    length: IAutoMovieMotionHumanPhases.Length | undefined,
  ): IAutoMovieResult<IPhaseTimingMeasured, IAutoMovieMotionError, null> {
    if (length === undefined)
      return { success: true, value: { duration: 0, uses: [] } };
    return isAnchoredPhaseLength(length)
      ? refuseHumanMotion({
          kind: "parameter",
          performer: context.subject,
          axis: `${axis}.${side}`,
          value: length.type,
          reason: `the time ${side} an event cannot wait for another instant`,
          fix: "give it in seconds or as a timed length",
        }, context.offset)
      : measurePhaseLength(context, `${axis}.${side}`, length);
  }
}
