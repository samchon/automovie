import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Material points actually read while writing the posture at a film second. */
export interface IRideFootSample {
  posture: IAutoMovieMotionHumanPosture;
  film: number;
  left: IAutoMovieVector3 | undefined;
  right: IAutoMovieVector3 | undefined;
}
