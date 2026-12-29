import type { AutoMovieGeometrySeparationOperations } from "@automovie/geometry";

import type { IClearanceGround } from "./IClearanceGround";
import type { IClearanceReadout } from "./IClearanceReadout";
import type { IClearanceSolid } from "./IClearanceSolid";
import type { IClearanceSurface } from "./IClearanceSurface";
import type { IClearanceSurfaceCache } from "./IClearanceSurfaceCache";

/** Buffers that readings of distances share one after another. */
export interface IClearanceWorkspace {
  /** Depth-first walks store only pending nodes, overwriting slots on each call. */
  readonly surfaceStack: number[];
  /** Corner callbacks can start a second walk while the first is still live. */
  readonly cornerStack: number[];
  /** Transformed bounds and rounding allowance for one leaf, seven numbers per face. */
  readonly leafBoxes: number[];
  /** View into the witness following the signed distance. */
  readonly surfacePoint: Float64Array;
  readonly separation: AutoMovieGeometrySeparationOperations.ISeparationWorkspace;
  /** Expand separation buffers for triangular faces on the first surface traversal. */
  readonly surfaceSeparation: AutoMovieGeometrySeparationOperations.ISeparationWorkspace;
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
  /** Coordinate offset of the trial's inner sphere centre, or -1 for a non-spherical bound. */
  sphereCorner: number;
  /** The reading of the one of several walls that holds a solid best. */
  readonly held: IClearanceReadout;
  /** The least of several of them. */
  readonly best: IClearanceReadout;
  /** Signed distance of a point from a surface, then the surface point and its way out. */
  readonly spot: Float64Array;
  readonly weights: Float64Array;
  readonly point: Float64Array;
  readonly way: Float64Array;
  /** Lazily allocated 14-slot pose scratch for `readSurfaceDistance.moveOut`. */
  movePoses?: Float64Array;
  /** Lazily grown per-corner `planeOffset` scratch (`6 * count` floats) for `readGroundDistance`. */
  groundCorners?: Float64Array;
  /** Only the last ground queried at a wall remains live. */
  groundWalls?: {
    readonly ground: IClearanceGround;
    readonly edges: Float64Array;
    readonly hasInfiniteEdge: boolean;
  };
}
