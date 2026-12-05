import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/**
 * A planted foot's exact world goal, including its complete orientation.
 */
export type IHumanMountOffFootTarget = IAutoMovieHumanLimbGoal & { rotation: IAutoMovieQuaternion };
