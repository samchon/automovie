import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieModelProducts,
  IAutoMovieRigMass,
} from "@automovie/interface";

import { combineLinkMass } from "../internal/link-inertia/combineLinkMass";
import { contentsAtRest } from "../internal/link-inertia/contentsAtRest";
import { isRigidInertia } from "../internal/rigid-inertia/isRigidInertia";

/** Combine the masses of rigid parts into that of one link, and judge the inertia of a link. */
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

  /**
   * Tell whether some rigid matter can have these moments and products.
   *
   * No principal moment may be below 0 or exceed the sum of the two others. A violation that the rounding of a turned or
   * shifted tensor explains is admitted, so a rod and a flat plate pass in any attitude. The mass is not read.
   */
  export function isRigid(
    { moments, products }: Pick<IAutoMovieRigMass, "moments" | "products">,
  ): boolean {
    return isRigidInertia(moments.x, moments.y, moments.z, products.x, products.y, products.z);
  }
}
