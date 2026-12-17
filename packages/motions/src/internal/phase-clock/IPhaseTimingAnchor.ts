import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionPhasesAt,
  IAutoMovieResult,
} from "@automovie/interface";

/**
 * A phase whose length depends on the second it opens at: a cycle span, a wait
 * for another action's event, or a phase pinned to end at a second or a beat.
 */
export interface IPhaseTimingAnchor {
  readonly pin?: IAutoMovieMotionPhasesAt;

  /** The variation reads its length made; none when absent. */
  readonly uses?: readonly IAutoMovieMotionHumanVariation.IUse[];

  /**
   * The phase's seconds when it opens at an action second, never negative.
   */
  measure: (
    opening: number,
  ) => IAutoMovieResult<number, IAutoMovieMotionError, null>;

  /**
   * Refuses the phase when it cannot open at that action second.
   */
  check?: (opening: number) => IAutoMovieMotionError | undefined;
}
