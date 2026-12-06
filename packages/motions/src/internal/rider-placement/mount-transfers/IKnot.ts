import type { IAutoMovieVector3, IAutoMovieQuaternion, IAutoMovieSwivelSeed, IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * The geometry the native contact fit placed at one stance knot.
 */
export interface IKnot {
  bend: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  seed: IAutoMovieSwivelSeed | null;
  joints: IAutoMovieMotionHumanPosture["joints"];
}
