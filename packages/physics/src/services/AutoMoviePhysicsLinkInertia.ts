import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieRigMass,
} from "@automovie/interface";

import { combineLinkMass } from "../internal/link-inertia/combineLinkMass";

/** Combine rigid sub-part mass properties stated in one common frame into a composite link mass. */
export namespace AutoMoviePhysicsLinkInertia {
  /** Rigid sub-parts to combine in a single frame. */
  export interface IProps {
    /** Parts stated in one common frame. */
    readonly parts: readonly IAutoMovieCombinePhysicalMassProperties.IPart[];
  }

  /**
   * Compute total mass, mass-weighted centre of mass, and parallel-axis
   * composite inertia tensor in the common frame. Returns zero mass, origin
   * centre, and zero inertia when `parts` is empty or has zero total mass.
   */
  export function combine(props: IProps): IAutoMovieRigMass {
    return combineLinkMass(props.parts);
  }
}
