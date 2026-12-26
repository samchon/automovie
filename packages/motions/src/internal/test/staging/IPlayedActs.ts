import type { AutoMovieCompilerSide, IAutoMovieRigidTransform, IAutoMovieStagedMotion, IAutoMovieStagingReport } from "@automovie/interface";

/** A staging of acts, read by the names of its declaration. */
export interface IPlayedActs {
  /** The played motion. */
  readonly motion: IAutoMovieStagedMotion;

  /** What was asked and what was reached. */
  readonly report: IAutoMovieStagingReport;

  /** The second of a moment, whose groups stand before it with slashes, such as `first/end`. */
  second(name: string): number;

  /** A link or a site of a body, or its root, in the world. */
  frame(body: string, part: string | null, second: number, side?: AutoMovieCompilerSide): IAutoMovieRigidTransform;

  /** Degrees or metres of a joint. One with several axes needs the name of one. */
  value(body: string, joint: string, second: number, axis?: string | null, side?: AutoMovieCompilerSide): number;
}
