import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * The seated posture and the verified world goals carried by both treads.
 */
export interface IPrepareCoupledMountKey {
  posture: IAutoMovieMotionHumanPosture;
  feet: Readonly<Record<AutoMovieHumanSide, IAutoMovieHumanLimbGoal>>;
}
