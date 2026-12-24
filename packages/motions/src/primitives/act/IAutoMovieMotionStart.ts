import type {
  IAutoMovieCompilerLocation,
  IAutoMovieInstantReference,
} from "@automovie/interface";

/**
 * What every act takes.
 *
 * An act is a group of statements. Its moments `begin` and `end` stand directly in it,
 * so the next act may begin at `first/end`.
 */
export interface IAutoMovieMotionStart {
  /** Id of the act in the staging, without a slash. */
  readonly id: string;

  /** Where the author calls it. */
  readonly location?: IAutoMovieCompilerLocation;

  /** The moment at which the act begins. */
  readonly from: IAutoMovieInstantReference;

  /**
   * Moment that calls the act off, such as the first touch. What it does ends there, and
   * its planned moments stay. Absent, nothing calls it off.
   */
  readonly until?: IAutoMovieInstantReference;
}
