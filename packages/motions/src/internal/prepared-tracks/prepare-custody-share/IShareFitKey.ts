import type {
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

export interface IShareFitKey {
  time: number;
  frame: IAutoMovieRigidTransform;
  pose: IAutoMoviePose;
  posture: IAutoMovieMotionHumanPosture;
}
