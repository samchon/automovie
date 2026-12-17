import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A vector a key posture gives. */
export type ReadVector = (
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieVector3;
