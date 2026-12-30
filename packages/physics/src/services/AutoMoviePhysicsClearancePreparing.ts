import type { AutoMovieGeometrySeparationOperations } from "@automovie/geometry";
import type {
  IAutoMovieRigSolid,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { joinClearances } from "../internal/clearance/joinClearances";
import { prepareClearance } from "../internal/clearance/prepareClearance";
import { prepareClearanceSelections } from "../internal/clearance/prepareClearanceSelections";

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
    /**
     * The links as they were given, but for what is broken: a surface is mended or left
     * out, and a carrier that does not stand before its link is -1.
     */
    readonly links: readonly ILink[];

    /**
     * What is wrong with the solids or the carrier of each link, or `null`. A reading
     * takes what is there, and a proof answers `untested` for every pair of such a link.
     */
    readonly faults: readonly (string | null)[];

    /** Centre and radius of a ball around the solids of each link, four numbers each. */
    readonly balls: Float64Array;

    /**
     * Search trees of the surfaces that are no simple solids, by link and then in
     * the order of its solids. That of a ground that is no plane stands in world metres.
     * Turned faces retain the original mesh indices, coordinates and rotation
     * for exact projection. Keep the mesh buffers and the trees unchanged
     * while using the preparation. `null` where a solid needs no tree.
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
   * A carrier that stands behind what it carries, a surface that is no surface and a
   * ground whose height rule does not cover its boundary are told as errors. Everything
   * that can be read of them is there, with the reason at the link, and all other links are
   * as if they had come alone. The cost grows with the triangles and is paid once.
   */
  export function prepare(
    props: IProps,
  ): IAutoMovieStagingResult<IPrepared, IPrepared> {
    return prepareClearance(props);
  }

  /**
   * Prepare successive selections of one immutable collection. Valid solids share
   * trees and convex forms by reference. Repeated lists also share their bounds and
   * the immutable list used by proofs until the caller releases this function.
   * List shapes made for just one pose in `temporary` to leave them out of storage.
   */
  export function prepareSelections(): (
    props: IProps,
    temporary?: ReadonlySet<IAutoMovieRigSolid>,
  ) => ReturnType<typeof prepare> {
    return prepareClearanceSelections();
  }

  /**
   * Put links that were prepared apart behind each other, as if they had been prepared together.
   *
   * Nothing of a solid is computed again, and its trees and forms are those of its part. A
   * carrier is a link of the same part, so its number moves with it. The cost grows with the
   * number of links.
   *
   * @param props.parts The prepared links of each body, in the order of the bodies.
   */
  export function join(
    props: { readonly parts: readonly IPrepared[] },
  ): IPrepared {
    return joinClearances(props.parts);
  }
}
