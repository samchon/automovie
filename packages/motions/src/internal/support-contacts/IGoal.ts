import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * Read a prepared held-limb goal from the same interval frames and ratio.
 */
export type IGoal = (
  ratio: number,
  sites: readonly IAutoMovieRigidTransform[],
) => IAutoMovieHumanLimbGoal;
