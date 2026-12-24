import type { AutoMovieGeometrySkinning } from "@automovie/geometry";

import type { IContactRestUpdate } from "../skeletal-pose/IContactRestUpdate";
import type { IPreparedShapePiece } from "./IPreparedShapePiece";

/**
 * One part's rest-shape rewrite target within one instance: the drawn pieces
 * its update scatters into, the source vertex count and triangle topology the
 * update's arrays are indexed by, its authored morph target names, and its
 * contact rebase entry (#5154).
 */
export interface IPreparedShapePart {
  /** The part's drawn pieces: the part mesh and its morph region pieces. */
  readonly pieces: readonly IPreparedShapePiece[];

  /**
   * Source vertex count: the update's positions and normals are indexed by
   * the unsplit mesh's vertex order, which each piece's
   * `automovieSourceVertices` indirection maps.
   */
  readonly vertices: number;

  /**
   * Source triangle indices, three per triangle, for area-weighted rest
   * normals; null when the source is not indexed, which is never a split or
   * contact part, so recomputing per piece cannot seam.
   */
  readonly indices: ArrayLike<number> | null;

  /** Where the slopes of the skin's weights lie, for weights that change along it. */
  readonly slopes: AutoMovieGeometrySkinning.ISkinSlopeLayout | undefined;

  /** Authored source morph target names admitted by `morphDeltas` updates. */
  readonly targetNames: ReadonlySet<string>;

  /**
   * Contact rebase entry, present when the part carries contact, strain or
   * skin correctives.
   */
  readonly contact: IContactRestUpdate | undefined;
}
