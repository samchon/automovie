import type {
  IAutoMovieConstraintError,
  IAutoMovieGarmentFabric,
  IAutoMovieGarmentPattern,
  IAutoMovieGarmentTopology,
  IAutoMovieMotionIndexedCloth,
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieSoftBodyBoundarySample,
} from "@automovie/interface";

import { replayGarment } from "../internal/garment-motion/replayGarment";
import type { AutoMoviePhysicsSoftBody as Soft } from "../soft/AutoMoviePhysicsSoftBody";

/** Carry a worn garment through the motion of the body that wears it. */
export namespace AutoMoviePhysicsGarmentMotion {
  /** One rigid part of the wearer, drawn by convex shapes in its own frame. */
  export interface ISolid {
    readonly id: string;
    /** The solid it hangs from, or null for the first one. */
    readonly parent: string | null;
    readonly shapes: readonly IAutoMoviePhysicalShape[];
  }

  /** The sewn garment and the body under it. */
  export interface IWorn {
    readonly wearer: string;
    /** Its particles are the domain's, in the domain's order. */
    readonly topology: IAutoMovieGarmentTopology;
    readonly pattern: IAutoMovieGarmentPattern;
    readonly fabric: IAutoMovieGarmentFabric;
    /** Largest extension per metre of flat cloth in any direction. */
    readonly stretch: number;
    /** Smallest metres between the skin and the middle of the cloth. */
    readonly clearance: number;
    readonly solids: readonly ISolid[];
    /**
     * World frames of the solids on the way from the stance that the garment was fitted
     * in, where the domain's rest positions lie, to the pose at step zero.
     */
    readonly approach: readonly (readonly IAutoMovieRigidTransform[])[];
    /** World frames of the solids at each boundary sample. */
    readonly frames: readonly (readonly IAutoMovieRigidTransform[])[];
  }

  /**
   * Integrate a worn garment over the supplied boundaries.
   *
   * The body stands in for the domain's capsules of the same wearer. A solid takes part
   * if the cloth surrounds it, or if it is joined to one that the cloth surrounds, so an
   * arm that crosses the outside of a pair of trousers does not press them. Frame zero
   * lies on the entry pose, at rest.
   */
  export function replay(
    domain: IAutoMovieMotionIndexedCloth,
    boundaries: readonly IAutoMovieSoftBodyBoundarySample[],
    worn: IWorn,
  ): IAutoMovieResult<Soft.IHistory, IAutoMovieConstraintError, null> {
    return replayGarment(domain, boundaries, worn);
  }
}
