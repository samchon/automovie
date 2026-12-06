import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

/**
 * A subject's colliders as the arm planner takes them: a performer's
 * segments among the other bodies (`IAutoMovieHumanLimbGoal.clear`), a
 * prop's shapes and the obstacles' prisms among what no human body carries
 * (`IAutoMovieHumanLimbGoal.clearExternal`).
 */
export interface IHumanClearanceSubjectsLaid {
  clear: readonly IAutoMovieMotionHumanColliders.IPlaced[];
  external: readonly IAutoMovieMotionHumanColliders.IExternal[];
}
