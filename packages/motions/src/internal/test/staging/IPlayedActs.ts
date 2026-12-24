import type { AutoMovieCompilerSide, IAutoMovieRigidTransform, IAutoMovieStagedMotion } from "@automovie/interface";

/** A staging of acts, read by the names of its declaration. */
export interface IPlayedActs {
  /** The played motion. */
  readonly motion: IAutoMovieStagedMotion;

  /** The second of a moment, whose groups stand before it with slashes, such as `first/end`. */
  second(name: string): number;

  /** A link or a site of a body, or its root, in the world. */
  frame(body: string, part: string | null, second: number, side?: AutoMovieCompilerSide): IAutoMovieRigidTransform;

  /** Degrees or metres of a joint with one axis. */
  value(body: string, joint: string, second: number): number;
}
