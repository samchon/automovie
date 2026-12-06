import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanImpulse,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

/** An impulse's performer place, step, bone and application point. */
export interface IImpulseSite {
  force: IAutoMovieMotionHumanImpulse;
  place: number;
  step: number;
  bone: AutoMovieHumanoidBone;
  point: (frame: IAutoMovieResolvedBone) => IAutoMovieVector3;
}
