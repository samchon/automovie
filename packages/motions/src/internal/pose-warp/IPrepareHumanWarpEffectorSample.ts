import type { IAutoMovieMotionHumanPosture, IAutoMoviePose, IAutoMovieResolvedBones, IAutoMovieMotionFrameSample, IAutoMovieVector3 } from "@automovie/interface";

/** The authored body and input frame at one second of the warp. */
export interface IPrepareHumanWarpEffectorSample {
  posture: IAutoMovieMotionHumanPosture;
  pose: IAutoMoviePose;
  bones: IAutoMovieResolvedBones;
  frame: IAutoMovieMotionFrameSample | undefined;
  point: IAutoMovieVector3;
}
