import { test_engine_physics_segment_sphere as verify } from "../../../../../packages/engine/src/physics/test_engine_physics_segment_sphere.test";

/**
 * `AutoMovieEnginePhysicalProjectile.segmentSphere` gives the parameter in [0, 1] where a segment first meets a
 * sphere, 0 when it starts inside, and null when it never does within the
 * segment.
 *
 * Scenarios, a sphere of radius 1 at (5, 0, 0) unless stated:
 *
 * 1. The segment (0, 0, 0) to (10, 0, 0) enters at x = 4, parameter 0.4.
 * 2. Beside it, the segment 5 m aside misses; one ending at x = 1, short of the
 *    sphere, misses.
 * 3. A segment starting at the centre is inside from 0; a point segment inside a
 *    sphere at the origin is 0, one outside it null.
 * 4. A radius of 0 or -1 is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines normalized first entry, starting overlap, finite-segment misses and refusal for nonpositive radii.
 * @evidence contracts/development/testing.md#behavioral-verification Tests a crossing, side and short misses, starts inside, degenerate point segments and invalid radii through segmentSphere.
 * @evidence contracts/development/testing.md#independent-expectations The segment ends at x = 10 and a unit sphere starts at x = 4, giving 0.4. A start inside returns 0 and the disjoint segments return null.
 */
export function test_engine_physics_segment_sphere(): void {
  verify();
}
