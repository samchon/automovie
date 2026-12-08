import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The geometry the native contact fit placed at one stance knot.
 */
export interface IKnot {
  bend: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  seed: IAutoMovieSwivelSeed | null;
  joints: IAutoMovieMotionHumanPosture["joints"];
}
