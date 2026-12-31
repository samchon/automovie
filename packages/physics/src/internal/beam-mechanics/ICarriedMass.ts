import type { IAutoMovieRigMass } from "@automovie/interface";

import type { IFinding } from "../findings/IFinding";

/** Everything that a link carries, itself included, as one rigid body. */
export interface ICarriedMass {
  /** Mass, centre and inertia in the link's frame, or `null` while a carried mass is unusable. */
  readonly mass: IAutoMovieRigMass | null;

  /** Why the link's own mass is unusable, or `null` when it is usable. */
  readonly fault: IFinding | null;

  /** The links directly on this one whose `mass` is `null`, in joint order. */
  readonly faulty: readonly ICarriedMass[];
}
