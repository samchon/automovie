import type {
  AutoMovieGeometrySeparationOperations,
  AutoMovieGeometrySurfaceGapOperations,
} from "@automovie/geometry";

import type { IClearanceReadout } from "./IClearanceReadout";

/** Buffers that readings of distances share one after another. */
export interface IClearanceWorkspace {
  readonly separation: AutoMovieGeometrySeparationOperations.ISeparationWorkspace;
  /** A triangle of each side as a convex solid, filled anew for each one that is read. */
  readonly triangles: readonly [
    AutoMovieGeometrySurfaceGapOperations.ISurfaceGapTriangle,
    AutoMovieGeometrySurfaceGapOperations.ISurfaceGapTriangle,
  ];
  readonly found: AutoMovieGeometrySeparationOperations.ISeparation;
  /** The reading of one solid against one other. */
  readonly trial: IClearanceReadout;
  /** The least of several of them. */
  readonly best: IClearanceReadout;
  /** Signed distance of a point from a surface, then the surface point and its way out. */
  readonly spot: Float64Array;
  readonly weights: Float64Array;
  readonly point: Float64Array;
  readonly way: Float64Array;
}
