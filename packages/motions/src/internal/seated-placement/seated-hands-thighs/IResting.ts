import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

/**
 * One hand resting on its thigh: its side and its goal at a posture, its bones
 * and its slide.
 */
export interface IResting {
  side: AutoMovieHumanSide;
  goal: (
    posture: IAutoMovieMotionHumanPosture,
    bones: IAutoMovieResolvedBones,
    slide: number,
  ) => IAutoMovieHumanLimbGoal;
}
