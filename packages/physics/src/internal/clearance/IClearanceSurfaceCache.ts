import type { AutoMovieGeometrySurfaceGapOperations } from "@automovie/geometry";

/**
 * Per-surface lazy cache of immutable `ISurfaceGapTriangle` coefficients owned by
 * a single `IClearanceWorkspace` request lifetime.
 */
export interface IClearanceSurfaceCache {
  /** Cached triangle records indexed by leaf triangle order (`0 .. triCount - 1`). */
  readonly entries: (AutoMovieGeometrySurfaceGapOperations.ISurfaceGapTriangle | undefined)[];
  /** Backing compact slabs (64 triangles x 71 doubles each). */
  readonly slabs: Float64Array[];
  /** Next free triangle slot inside the most recent slab (`0 .. 64`). */
  nextSlot: number;
  /** Number of unique triangles filled in this cache. */
  filledCount: number;
}
