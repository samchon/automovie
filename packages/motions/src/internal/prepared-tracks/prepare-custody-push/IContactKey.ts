import type {
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** A common pose and carrier frame for fitting the hands at one key. */
export interface IContactKey {
  time: number;
  pose: IAutoMoviePose;
  frame: IAutoMovieRigidTransform;
  posture: IAutoMovieMotionHumanPosture;
}
