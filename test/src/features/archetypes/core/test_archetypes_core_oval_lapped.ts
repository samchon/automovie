import { test_archetypes_core_oval_lapped as verify } from "../../../../../packages/archetypes/src/core/test_archetypes_core_oval_lapped.test";

/**
 * `AutoMovieArchetypeOval` lays a running track of two straights and two
 * semicircles: `lapped` fixes the straight from the lap and the radius, `length`
 * is 2 straight + 2 pi radius, and `point` gives the position at a distance and
 * lane offset, wrapping by the length.
 *
 * Scenarios:
 *
 * 1. A 400 m lap of radius 36.5 has straight (400 - 73 pi) / 2 and length 400.
 * 2. At distance 0 on the rail the point is (x = -36.5, z = -straight / 2); at
 *    one straight it is (x = -36.5, z = +straight / 2); after the first turn,
 *    at straight + 36.5 pi, it is (x = +36.5, z = +straight / 2).
 * 3. A lane offset of 1.5 widens the radius: (x = -38) at distance 0.
 * 4. A distance of one whole length returns to the start.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines the 400 metre track, its straight and two semicircles, lane offset and full-lap wrapping.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public oval constructors and position readers at the start, turn entries and a complete lap. Measures the lane offset and total length.
 * @evidence contracts/development/testing.md#independent-expectations The turns use `73*pi` metres for radius 36.5, so each straight uses half of `400-73*pi`. Radius and straight vertices determine the stated sample coordinates.
 */
export function test_archetypes_core_oval_lapped(): void {
  verify();
}
