import type { IAutoMovieMotionClockPhase } from "@automovie/interface";

import type { IWorkoutSpan } from "./IWorkoutSpan";
import type { IWorkoutSpanBridge } from "./IWorkoutSpanBridge";

/**
 * The planned spans.
 */
export interface IPlannedWorkoutSpans {
  /**
   * The clock's phases.
   */
  phases: IAutoMovieMotionClockPhase[];

  /**
   * The spans, one per phase.
   */
  spans: IWorkoutSpan[];

  /**
   * Each repetition span's events and side.
   */
  between: IWorkoutSpanBridge[];

  /**
   * The held instants.
   */
  held: string[];
}
