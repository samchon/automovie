import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * The site slot and its world frames at the solved keys.
 */
export interface IMaterial {
  /**
   * The index of the material frame in one interval evaluation.
   */
  index: number;

  /**
   * The material's frame at the departing and arriving keys.
   */
  endpoints: readonly [IAutoMovieRigidTransform, IAutoMovieRigidTransform];
}
