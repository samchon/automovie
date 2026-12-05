import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * One pivot step.
 */
export interface IHumanLungePivotStep {
  /**
   * Seconds since the action's start the leading foot lifts.
   */
  start: number;

  /**
   * The foot that swings first, on the side of the turn.
   */
  lead: AutoMovieHumanSide;

  /**
   * The feet's heading before the step, degrees.
   */
  from: number;

  /**
   * The feet's heading after it, degrees.
   */
  to: number;
}
