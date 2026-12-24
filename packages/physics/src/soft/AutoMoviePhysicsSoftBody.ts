import type {
  IAutoMovieGarmentTopology,
  IAutoMovieModelProducts,
  IAutoMovieMotionTextile,
  IAutoMovieRigidTransform,
  IAutoMovieSoftBodyBudget,
  IAutoMovieSoftBodySurface,
  IAutoMovieSoftBodySurfaceGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISoftBodyDomainOrCloth } from "../internal/soft-body-lattice/ISoftBodyDomainOrCloth";
import { prepareSoftBodySurfaceGeometry as prepareSoftBodySurfaceGeometryInternal } from "../internal/soft-body-surface/prepareSoftBodySurfaceGeometry";
import { prepareTextile } from "../internal/soft-body-textile/prepareTextile";
import { softBodyBudget as softBodyBudgetInternal } from "../internal/soft-body-validation/softBodyBudget";

/** Lay a measured textile as a lattice and count what its solution costs. */
export namespace AutoMoviePhysicsSoftBody {
  /** Measured textile and its placement at the first boundary. */
  export interface ITextile {
    readonly id: string;
    readonly textile: IAutoMovieMotionTextile;
    /** Model to world, or the matching staff's placement for a flag. */
    readonly root: IAutoMovieRigidTransform;
    readonly dimensions: IAutoMovieModelProducts["dimensions"];
    /** Panel centre in model space, width along X and length along Z. */
    readonly panel?: IAutoMovieRigidTransform;
    /** Model-space endpoints of a one-column textile. */
    readonly firstEnd?: IAutoMovieVector3;
    readonly secondEnd?: IAutoMovieVector3;
  }

  /** Distribute measured mass over particle spans and preserve authored bindings. */
  export const textile = prepareTextile;

  /**
   * Measure declared cloth topology, final state bytes and worst-case neighbour
   * gathers without integrating a frame. The report counts two output xyz
   * arrays, not every solver working buffer or supplied moving-boundary
   * record.
   */
  export function softBodyBudget(
    domain: ISoftBodyDomainOrCloth,
  ): IAutoMovieSoftBodyBudget {
    return softBodyBudgetInternal(domain);
  }

  /**
   * Prepare fresh mesh arrays from a solved particle field.
   *
   * Two fixed triangles cover each lattice quad. An indexed cloth keeps its
   * authored triangles and UVs. Zero accumulated normals use +Y. Bounds
   * include indexed triangle vertices; a cord with no quads returns null bounds.
   */
  export function prepareSoftBodySurfaceGeometry(
    domain: IAutoMovieSoftBodySurfaceGeometry.IProps["domain"] | (IAutoMovieGarmentTopology & { readonly id: string }),
  ): (
    state: IAutoMovieSoftBodySurfaceGeometry.IProps["state"],
  ) => IAutoMovieSoftBodySurface {
    return prepareSoftBodySurfaceGeometryInternal(domain);
  }
}
