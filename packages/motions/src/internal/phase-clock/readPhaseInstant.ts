import type {
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { MOTION_CLOCK_END } from "./MOTION_CLOCK_END";
import { MOTION_CLOCK_START } from "./MOTION_CLOCK_START";

/**
 * The action second of an instant a declaration names, or a finding on its
 * axis where the clock has no such phase, alias, `start` or `end`.
 */
export function readPhaseInstant<Instant extends string>(
  context: Pick<IAutoMovieMotionHumanActionContext, "offset" | "subject">,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  instant: Instant,
  axis: string,
): IAutoMovieResult<number, IAutoMovieMotionError, null> {
  const known: Set<string> = new Set([
    MOTION_CLOCK_START,
    MOTION_CLOCK_END,
    ...phases.clock.instants.map(
      ({ name }: IAutoMovieMotionClockInstant): string => name,
    ),
    ...phases.events().map(({ name }: IAutoMovieMotionEvent): string => name),
  ]);
  return known.has(instant)
    ? { success: true, value: phases.time(instant) }
    : refuseHumanMotion({
        kind: "parameter",
        performer: context.subject,
        axis,
        value: instant,
        feasible: { kind: "alternatives", values: [...known] },
        reason: "the clock has no instant with this name",
        fix: "use a phase name, a declared alias, start or end",
      }, context.offset);
}
