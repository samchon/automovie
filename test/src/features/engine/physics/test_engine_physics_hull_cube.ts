import { test_engine_physics_hull_cube as verify } from "../../../../../packages/engine/src/physics/test_engine_physics_hull_cube.test";

/**
 * `hullMass` and the reader from `preparePhysicalHullSegment` query the unit
 * cube [0, 1]^3 given by its eight corners.
 *
 * Scenarios:
 *
 * 1. Volume 1, centroid (1/2, 1/2, 1/2) and principal moments 1/6 each (a cube of
 *    side a has I / m = a^2 / 6).
 * 2. The segment from (-1, 1/2, 1/2) to (2, 1/2, 1/2) is deepest at its middle,
 *    parameter 1/2.
 * 3. Four coplanar points span no volume and are refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies the unit cube mass and segment-read contracts and includes the refusal for a coplanar hull.
 * @evidence contracts/development/testing.md#behavioral-verification Supplies cube corners directly to hullMass and preparePhysicalHullSegment, queries the prepared reader with segment endpoints, and checks a flat four-corner set through hullMass.
 * @evidence contracts/development/testing.md#independent-expectations The unit cube has volume 1, center (1/2, 1/2, 1/2) and moments 1/6. Its centered crossing gives segment parameter 1/2.
 */
export function test_engine_physics_hull_cube(): void {
  verify();
}
