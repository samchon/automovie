import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

export interface IStation {
  time: number;
  frame: IAutoMovieRigidTransform;
  posture: IAutoMovieMotionHumanPosture;
}
