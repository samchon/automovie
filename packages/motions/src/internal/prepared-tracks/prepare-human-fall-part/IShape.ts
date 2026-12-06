import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
} from "@automovie/interface";

export interface IShape {
  time: number;
  type: "stop" | "pass";
  lift: number;
  heading: IAutoMovieQuaternion;
  joints: IAutoMovieMotionHumanPosture["joints"];
}
