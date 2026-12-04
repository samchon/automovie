import { test_engine_geometry_convex_fracture as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_convex_fracture.test";

/**
 * Partition a convex stage prop into deterministic closed shards.
 *
 * Scenarios:
 * 1. Opposite sites divide the unit cube into two half cubes or diagonal
 *    half prisms depending on the direction of the bisector.
 * 2. Four equidistant horizontal sites produce four quarter cubes without
 *    discarding an equal-distance neighbor.
 * 3. Duplicate and outside sites refuse, as does a cut whose rounded corner
 *    would cross its original bisector.
 */
export function test_engine_geometry_convex_fracture(): void {
  verify();
}
