import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IPlant {
  anchor: IAutoMovieVector3;
  socket: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3;
  holds: (bones: IAutoMovieResolvedBones) => boolean;
}
