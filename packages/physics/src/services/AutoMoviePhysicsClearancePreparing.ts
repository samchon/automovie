import {
  AutoMovieGeometryRefusalOperations,
  type AutoMovieGeometrySeparationOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieRigSolid,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Prepare the solids of links once, so that many distances can be asked of them. */
export namespace AutoMoviePhysicsClearancePreparing {
  /** What is asked. */
  export interface IProps {
    /** All links of all bodies in one list, a carrier before what it carries. */
    readonly links: readonly ILink[];
  }

  /** One link. */
  export interface ILink {
    /**
     * Number of the link that carries it, smaller than its own, or -1 for the
     * world. A held body hangs on the link that holds it.
     */
    readonly parent: number;

    /**
     * Unit axis in the link's frame when it can only turn about that one line
     * against its parent, else `null`.
     */
    readonly line: IAutoMovieVector3 | null;

    /** Its solids in its own frame. */
    readonly solids: readonly IAutoMovieRigSolid[];
  }

  /** Links with everything that a distance needs of them. */
  export interface IPrepared {
    /** The links as they were given. */
    readonly links: readonly ILink[];

    /** Centre and radius of a ball around the solids of each link, four numbers each. */
    readonly balls: Float64Array;

    /**
     * Search trees of the surfaces that are no simple solids, by link and then in
     * the order of its solids. `null` where a solid needs none.
     */
    readonly trees: readonly (readonly (Float64Array | null)[])[];

    /**
     * Convex form of each solid, by link and then in the order of its solids. That of
     * a cylinder is a prism around it, in the axes of the cylinder. `null` for a mesh
     * and for a ground.
     */
    readonly cores: readonly (readonly (AutoMovieGeometrySeparationOperations.ISeparationCore | null)[])[];
  }

  /**
   * Compute balls, search trees and convex forms of the solids.
   *
   * Everything in the answer follows from the shapes and not from a pose, so one
   * preparation serves every second and every rig question of the same bodies. A
   * link without a solid has a radius of 0 and is never near anything.
   *
   * It refuses a carrier that stands behind what it carries and a surface that is
   * no surface. The cost grows with the triangles and is paid once.
   */
  export function prepare(props: IProps): IAutoMovieStagingResult<IPrepared> {
    // @todo Enclose the solids of each link in one ball and build a tree over the
    // triangles of each mesh. Every proof of a distance needs both.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMoviePhysicsClearancePreparing.prepare", props);
  }
}
