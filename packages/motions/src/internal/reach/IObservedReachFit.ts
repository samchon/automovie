import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** The observed frame during preparation of the played stroke. */
export interface IObservedReachFit {
  last: number;
  delta(
    posture: IAutoMovieMotionHumanPosture,
    time: number,
  ): IAutoMovieRigidTransform | undefined;
}
