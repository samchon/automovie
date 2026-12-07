import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanReach,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IHandTraceTrack {
  side: AutoMovieHumanSide;
  surface: IAutoMovieMotionHumanHand.Surface;
  elbow?: IAutoMovieMotionHumanReach.IElbow;
  held: {
    rotation: IAutoMovieQuaternion;
    offset: IAutoMovieVector3;
    elbow: IAutoMovieVector3;
  };
  input: string;
  stops: readonly number[];
  beats?: readonly number[];
  touch: number;
  point: (time: number) => IAutoMovieVector3;
  beneath: (time: number) => IAutoMovieMotionHumanPosture;
  pose: (time: number) => IAutoMoviePose;
  frame: (time: number) => IAutoMovieRigidTransform;
}
