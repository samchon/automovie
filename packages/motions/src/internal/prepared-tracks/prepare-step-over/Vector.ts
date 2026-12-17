import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A vector a key posture gives. */
export type Vector = (
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieVector3;
