import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { INeed } from "../step/INeed";

/**
 * The step: the root it reaches and the instants it starts and ends.
 */
export interface IStepped {
  root: IAutoMovieRigidTransform;
  from: string;
  to: string;
  /** All post-arrival targets served by this one adjustment step. */
  needs: readonly INeed[];
}
