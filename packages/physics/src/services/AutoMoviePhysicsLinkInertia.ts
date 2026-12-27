import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieModelProducts,
  IAutoMovieRigMass,
} from "@automovie/interface";

import { combineLinkMass } from "../internal/link-inertia/combineLinkMass";
import { contentsAtRest } from "../internal/link-inertia/contentsAtRest";

/** Combine rigid sub-part mass properties stated in one common frame into a composite link mass. */
export namespace AutoMoviePhysicsLinkInertia {
  /** One room and the channel values at the rig's rest pose. */
  export interface IAtRestProps {
    /** Fill rows in increasing order of share, in the model frame. */
    readonly fill: IAutoMovieModelProducts.IFill;
    /** Rest value by channel id. An absent channel contributes zero. */
    readonly rests: ReadonlyMap<string, number>;
  }

  /** Contributions to the rest mass in model coordinates, in fill row order. */
  export function atRest(
    props: IAtRestProps,
  ): readonly IAutoMovieCombinePhysicalMassProperties.IPart[] {
    return contentsAtRest(props);
  }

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
