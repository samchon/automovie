import { test_engine_geometry_planar_crossing as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_planar_crossing.test";

/**
 * Planar ray crossings classify finite points across the binary64 range.
 *
 * Scenarios:
 *
 * 1. An oblique edge crosses the query row at the origin even though the
 *    horizontal difference of its endpoint coordinates overflows.
 * 2. The same two probes are classified when the winding is reversed.
 * 3. Architecture still includes a square's edge and excludes an outside point.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the finite extreme edge, reverse winding and architecture boundary control.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public ring classifier on both sides of the crossing in both winding orders, then observes architecture's separate public boundary policy.
 * @evidence contracts/development/testing.md#independent-expectations The oblique edge has antipodal endpoints, so its intersection with the query row is their exact midpoint at the origin. Only the negative X query at that row is inside. The square has a vertical edge at X = 1 and encloses no point at X = 2.
 */
export function test_engine_geometry_planar_crossing(): void {
  verify();
}
