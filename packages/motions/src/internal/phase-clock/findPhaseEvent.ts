import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";

/** The event of another placed action that a phase is timed from, its decisive one when unnamed. */
export function findPhaseEvent(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  placed: IAutoMovieMotionHumanPlacedAction,
  named: string | undefined,
): IAutoMovieResult<IAutoMovieMotionEvent, IAutoMovieMotionError, null> {
  const name: string | undefined = named ?? placed.motion.decisive;
  const event: IAutoMovieMotionEvent | undefined = placed.motion.events.find(
    (candidate: IAutoMovieMotionEvent): boolean => candidate.name === name,
  );
  return event === undefined
    ? refuseHumanMotion({
        kind: "parameter",
        performer: context.subject,
        axis: `${axis}.event`,
        value: name,
        feasible: {
          kind: "alternatives",
          values: placed.motion.events.map(
            (candidate: IAutoMovieMotionEvent): string => candidate.name,
          ),
        },
        reason:
          name === undefined
            ? `the ${placed.name} waited for has no decisive event`
            : `the ${placed.name} waited for has no event "${name}"`,
        fix: "name an event of that action",
      }, context.offset)
    : { success: true, value: event };
}
