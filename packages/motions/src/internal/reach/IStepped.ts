import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * The step: the root it reaches and the instants it starts and ends.
 */
export interface IStepped {
  root: IAutoMovieRigidTransform;
  from: string;
  to: string;
}
