import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface ITraceProbe {
  point: IAutoMovieVector3;
  posture: IAutoMovieMotionHumanPosture;
  sample: IAutoMovieMotionFrameSample;
  local: (point: IAutoMovieVector3) => IAutoMovieVector3;
}
