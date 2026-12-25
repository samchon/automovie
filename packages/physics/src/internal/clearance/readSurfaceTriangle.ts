import { AutoMovieGeometrySurfaceGapOperations } from "@automovie/geometry";

import type { IClearanceSurfaceCache } from "./IClearanceSurfaceCache";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";

/**
 * Return the immutable `ISurfaceGapTriangle` coefficients for `triangleIndex` of `tree`,
 * filling once on first reach via `fillSurfaceGapTriangle` into compact request-owned slabs.
 */
export function readSurfaceTriangle(
  work: IClearanceWorkspace,
  tree: Float64Array,
  corners: number,
  triangleIndex: number,
  fill: typeof AutoMovieGeometrySurfaceGapOperations.fillSurfaceGapTriangle = AutoMovieGeometrySurfaceGapOperations.fillSurfaceGapTriangle,
): AutoMovieGeometrySurfaceGapOperations.ISurfaceGapTriangle {
  let cache: IClearanceSurfaceCache | undefined = work.surfaceTriangles.get(tree);
  if (cache === undefined) {
    if (work.surfaceTriangles.size >= MAX_CACHED_SURFACES) {
      const oldest: Float64Array | undefined = work.surfaceTriangles.keys().next().value;
      if (oldest !== undefined) work.surfaceTriangles.delete(oldest);
    }
    const triCount: number = Math.floor((tree.length - corners) / 9);
    cache = {
      entries: new Array(triCount),
      slabs: [],
      nextSlot: SLAB_TRIANGLES,
      filledCount: 0,
    };
    work.surfaceTriangles.set(tree, cache);
  }
  const existing = cache.entries[triangleIndex];
  if (existing !== undefined) return existing;
  if (cache.nextSlot >= SLAB_TRIANGLES) {
    cache.slabs.push(new Float64Array(SLAB_TRIANGLES * TRIANGLE_DOUBLES));
    cache.nextSlot = 0;
  }
  const slab: Float64Array = cache.slabs[cache.slabs.length - 1]!;
  const base: number = cache.nextSlot * TRIANGLE_DOUBLES;
  cache.nextSlot += 1;
  cache.filledCount += 1;
  const slot: AutoMovieGeometrySurfaceGapOperations.ISurfaceGapTriangle = {
    count: 3,
    vertices: slab.subarray(base, base + 9),
    faces: slab.subarray(base + 9, base + 17),
    starts: TRIANGLE_STARTS,
    loops: TRIANGLE_LOOPS,
    edges: slab.subarray(base + 17, base + 62),
    sides: TRIANGLE_SIDES,
    radius: 0,
    disc: null,
    centre: slab.subarray(base + 62, base + 65),
    reach: 0,
    axis: slab.subarray(base + 65, base + 71),
    girth: 0,
    tolerance: 0,
  };
  fill(slot, tree, corners + 9 * triangleIndex, null, 0);
  cache.entries[triangleIndex] = slot;
  return slot;
}

const TRIANGLE_STARTS: Int32Array = Int32Array.of(0, 3, 6);
const TRIANGLE_LOOPS: Int32Array = Int32Array.of(0, 1, 2, 0, 2, 1);
const TRIANGLE_SIDES: Int32Array = Int32Array.of(0, 1, 0, 1, 0, 1);
const SLAB_TRIANGLES: number = 64;
const TRIANGLE_DOUBLES: number = 71;
const MAX_CACHED_SURFACES: number = 16;
