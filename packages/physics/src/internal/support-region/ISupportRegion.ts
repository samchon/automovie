import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISupportRegionCorner } from "./ISupportRegionCorner";
import type { ISupportRegionEdge } from "./ISupportRegionEdge";

/**
 * Where the mass centre may be so that the contacts balance the body.
 *
 * The region is convex and runs along the total contact force, so at rest it is
 * a vertical prism. It is the hull of its corners, extended along its open
 * directions, and every place in it is balanced by forces inside the friction
 * cones.
 */
export interface ISupportRegion {
  readonly success: true;

  /**
   * Counter-clockwise in x and z. A point has four edges and a segment two
   * sides and two ends. An open region has only the edges that bound it, none
   * where everything balances.
   */
  readonly edges: readonly ISupportRegionEdge[];

  /**
   * Counter-clockwise in x and z. Along any level direction that leaves every
   * open one, the region ends at the farthest corner.
   */
  readonly corners: readonly ISupportRegionCorner[];

  /**
   * Level unit directions in which the region has no end, because contacts that
   * squeeze against each other or grips without a strength give any moment. The
   * region is open between them too, so only the rims are listed. Empty for a
   * bounded region.
   */
  readonly open: readonly IAutoMovieVector3[];

  /**
   * Sum of the contact forces, newtons, up to which no balance is proven to lie
   * beyond an edge by more than the tolerance. It is thousands of weights of the
   * body for a tolerance of a tenth of a millimetre.
   */
  readonly load: number;
}
