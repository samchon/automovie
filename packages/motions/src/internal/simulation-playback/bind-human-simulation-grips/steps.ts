import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import type { IClock as IBindHumanSimulationGripsClock } from "../bind-human-simulation-grips/IClock";

/**
 * The first step of a contact window inside the window's grid and the step
 * after its last; the two meet when it holds at none.
 */
export function steps(
  segment: IAutoMovieMotionHumanSegment,
  window: IAutoMovieMotionHumanContactWindow,
  clock: IBindHumanSimulationGripsClock,
): readonly [number, number] {
  const start: number = Math.max(
    segment.entryTime,
    segment.offset + window.start * segment.motion.end,
  );
  const end: number = Math.min(
    segment.end,
    segment.offset + window.end * segment.motion.end,
  );
  const first: number = Math.max(
    1,
    Math.ceil((start - clock.start) * clock.rate),
  );
  const after: number = Math.min(
    clock.count + 1,
    Math.ceil((end - clock.start) * clock.rate),
  );
  return [first, after];
}
