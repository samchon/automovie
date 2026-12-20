import type {
  IAutoMovieSolveSoftBodyCompliantSweep,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  AutoMoviePhysicsSoftBody,
} from "../../soft/AutoMoviePhysicsSoftBody";

/**
 * A compliant domain's sweep and the loads read from its multipliers.
 */
export interface ISoftBodyCompliant {
  sweep: (
    moment: Pick<
      IAutoMovieSolveSoftBodyCompliantSweep.IProps,
      "predicted" | "inverseMass" | "lambda"
    >,
  ) => void;
  loads: (
    moment: AutoMoviePhysicsSoftBody.ISoftBodyHeldLoadsMoment,
  ) => readonly (IAutoMovieVector3 | undefined)[];
}
