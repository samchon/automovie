import { test_engine_geometry_convex_separation as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_convex_separation.test";

/**
 * `boundConvexSeparation(a, b, target?)` returns a lower bound on the distance
 * between two convex point sets' hulls from complete feature projections, never
 * above the true gap; `boundProjectionSeparation` reads one direction's
 * projection gap.
 *
 * Fixture: the triangle A (0,0,0), (2,0,0), (0,2,0) and its copy at z = 1. A
 * bound is decided when it is the exact gap g within 1e-12 g and not above it.
 *
 * Scenarios:
 *
 * 1. A and its parallel copy: 1, and 1 with a sufficient target 0.5; translated by
 *    (16, -8, 32), and with the copy rounded to Float32: still 1.
 * 2. Orthogonal segments 10 s long crossing over a gap s (s = 1e-6, 1, 1e6): s, in
 *    either order; with target 0.5e-6 at s = 1e-6 the reported work counts at
 *    least three steps.
 * 3. A against itself, a shared vertex, and a triangle crossing it bound to 0.
 * 4. Points (0,0,0) and (3,4,0): 5; a collapsed triangle against (1,0,0): 1; A and
 *    its copy 3 along x: 1.
 * 5. The cube [-1, 1]^3 against its centre: 0; against (0, 0, 3): 2.
 * 6. A zero or wrong projection direction proves nothing (0); target 0 stays a
 *    lower bound.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the lower-bound contract, feature configurations, target work and degenerate projection controls.
 * @evidence contracts/development/testing.md#behavioral-verification Queries the convex and one-direction bounds on translated, rounded, near, contacting and degenerate fixtures, reading the gap and work count.
 * @evidence contracts/development/testing.md#independent-expectations Parallel triangles offset by 1 along z have a unit gap. A 3-4 point displacement gives 5, and a point at z = 3 is 2 beyond the cube. A wrong projection proves no gap.
 */
export function test_engine_geometry_convex_separation(): void {
  verify();
}
