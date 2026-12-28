import type {
  AutoMovieGeometrySeparationOperations,
  AutoMovieGeometrySurfaceGapOperations,
} from "@automovie/geometry";

import type { IClearanceReadout } from "./IClearanceReadout";
import type { IClearanceSolid } from "./IClearanceSolid";
import type { IClearanceSurface } from "./IClearanceSurface";
import type { IClearanceSurfaceCache } from "./IClearanceSurfaceCache";

/** Buffers that readings of distances share one after another. */
export interface IClearanceWorkspace {
  readonly separation: AutoMovieGeometrySeparationOperations.ISeparationWorkspace;
  /** A triangle of each side as a convex solid, filled anew for each one that is read. */
  readonly triangles: readonly [
    AutoMovieGeometrySurfaceGapOperations.ISurfaceGapTriangle,
    AutoMovieGeometrySurfaceGapOperations.ISurfaceGapTriangle,
  ];
  /** Request-scoped lazy cache of filled immutable triangles per static surface tree. */
  readonly surfaceTriangles: Map<Float64Array, IClearanceSurfaceCache>;
  /** The balls around the nodes of each tree below whose root a search has come, by `readSurfaceBalls`. */
  readonly surfaceBalls: Map<Float64Array, Float64Array>;
  /** Four separating directions of a query triangle and its projected intervals. */
  readonly facetAxes: Float64Array;
  /** Stationary triangle projections, prepared on first visit in tree order. */
  readonly surfaceAxes: Map<Float64Array, (Float64Array | undefined)[]>;
  /** For each convex solid those whose cores overlapped its own at their last reading. They say what to ask first and no answer. */
  readonly overlaps: Map<IClearanceSolid, Set<IClearanceSolid>>;
  /** For the tree of each ground below whose end a solid was read, the same ground with longer walls. */
  readonly sunk: Map<Float64Array, IClearanceSurface>;
  readonly found: AutoMovieGeometrySeparationOperations.ISeparation;
  /** The reading of one solid against one other. */
  readonly trial: IClearanceReadout;
  /** The reading of the one of several walls that holds a solid best. */
  readonly held: IClearanceReadout;
  /** The least of several of them. */
  readonly best: IClearanceReadout;
  /** Signed distance of a point from a surface, then the surface point and its way out. */
  readonly spot: Float64Array;
  readonly weights: Float64Array;
  readonly point: Float64Array;
  readonly way: Float64Array;
}
