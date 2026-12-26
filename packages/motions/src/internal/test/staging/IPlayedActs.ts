import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerReader,
  IAutoMovieRigidTransform,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
  IAutoMovieStagingReport,
} from "@automovie/interface";
import type { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";

/** A staging of acts, read by the names of its declaration. */
export interface IPlayedActs {
  /** The played motion. */
  readonly motion: IAutoMovieStagedMotion;

  /** What was asked and what was reached. */
  readonly report: IAutoMovieStagingReport;

  /** The reader prepared by drawActs. */
  readonly reader?: IAutoMovieCompilerReader<AutoMovieKinematicsMotionPlaying.IRead, IAutoMovieStagedSample>;

  /** Read several world frames of a body from one sample of this motion. */
  pose?(body: string, at: number | IAutoMovieStagedSample, side?: AutoMovieCompilerSide): (part: string | null) => IAutoMovieRigidTransform;

  /** The second of a moment, whose groups stand before it with slashes, such as `first/end`. */
  second(name: string): number;

  /** A link or a site of a body, or its root, in the world. */
  frame(body: string, part: string | null, second: number, side?: AutoMovieCompilerSide): IAutoMovieRigidTransform;

  /** Degrees or metres of a joint. One with several axes needs the name of one. */
  value(body: string, joint: string, second: number, axis?: string | null, side?: AutoMovieCompilerSide): number;
}
