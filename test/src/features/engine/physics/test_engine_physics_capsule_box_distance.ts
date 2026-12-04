import { test_engine_physics_capsule_box_distance as verify } from "../../../../../packages/engine/src/physics/test_engine_physics_capsule_box_distance.test";

/**
 * Read capsule–box distance and box witnesses across feature changes.
 *
 * Scenarios:
 *
 * 1. A face gap crosses zero at the capsule radius. Moving its axis across
 *    the face boundary adds an independent perpendicular component.
 * 2. Endpoint edge and corner projections give 3-4-5 and 1-2-2 lengths.
 *    Parallel face, parallel edge and rounded distance ties keep the first end.
 * 3. A crossing, a surface axis and a collapsed capsule retain their signed
 *    depths, surface witnesses and normals.
 * 4. Oblique axes have their closest point to an edge or corner at their
 *    midpoint. A through-axis reaches its unique deepest point at the centre.
 *    A tapered face query selects the end with greater widening.
 * 5. Both pair orders agree at 1e-9 m across reused, reordered placements.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the sign, feature, tie, degeneracy and taper cases.
 * @evidence contracts/development/testing.md#behavioral-verification Reads both prepared pair orders and the public scalar and nearest segment queries on translated and rotated fixtures.
 * @evidence contracts/development/testing.md#independent-expectations Face distance is a coordinate difference. Edge and corner offsets give Euclidean lengths. Symmetry locates the oblique midpoint.
 */
export function test_engine_physics_capsule_box_distance(): void {
  verify();
}
