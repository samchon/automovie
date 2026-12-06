import type {
  AutoMovieHumanSide,
  IAutoMovieMotionPropLaunch,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IBall {
  name: string;
  rotation: IAutoMovieQuaternion;
  sphere: IAutoMovieMotionPropLaunch.ISphere;
  centreFromWrist: IAutoMovieVector3;
  heldSince: number;
  released: boolean;
  caughtBy?: AutoMovieHumanSide;
}
