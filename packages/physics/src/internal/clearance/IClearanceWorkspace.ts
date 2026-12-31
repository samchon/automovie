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
  /** Two grids keep the incumbent and its challenger separate through exact comparison. */
  surfaceProjection?: { values: number[]; trial: bigint[]; retained: bigint[] };
  /** A single oriented triangle for exact ball projection, independent of the filled GJK cores. */
  sphereFace?: AutoMovieGeometrySeparationOperations.ISeparationCore;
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
  /** Exact coordinates of each immutable ring reached by an uncertain plane comparison. */
  readonly groundRing: (rings: IClearanceGround["rings"], index: number, ground?: IClearanceGround) => readonly bigint[];
  /** Drop the retained face and walls with an evicted proof part. */
  readonly releaseGround: (ground: IClearanceGround) => void;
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
  /** Exact signed gap or mesh margin when the bounds are adjacent binary64 values. */
  trialGap: AutoMovieGeometrySeparationOperations.ISeparationGap | undefined;
  /** Exact projection of the selected witness, independent of later trials. */
  bestGap: AutoMovieGeometrySeparationOperations.ISeparationGap | undefined;
  /** Least unresolved competing lower bound, before subtracting the requested gap. */
  uncertainNear: number;
  /** Metres by which the least distance of the last surface search may lie lower, then higher. */
  readonly searchError: { under: number; over: number };
  /** The last signed triangle also supports its entire mesh along the contact normal. */
  supportingFace?: boolean;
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
  /** Link poses composed with mesh origins, separate from trial motion during depth refinement. */
  surfacePoses?: Float64Array;
  /** Lazily grown per-corner `planeOffset` scratch (`6 * count` floats) for `readGroundDistance`. */
  groundCorners?: Float64Array;
  /** Wall coefficients for prepared grounds, allocated only on a change of wall. */
  wallsByGround?: Map<IClearanceGround, NonNullable<IClearanceWorkspace["groundWalls"]>>;
  /** Last wall, including a ground supplied at only one pose. */
  groundWalls?: {
    readonly ground: IClearanceGround;
    readonly edges: Float64Array;
    readonly hasInfiniteEdge: boolean;
  };
}
