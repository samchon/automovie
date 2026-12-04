import { test_engine_geometry_solid_shared_curve as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_solid_shared_curve.test";

/**
 * The shared curve keeps one loop's analytic contact and the owner's refusal
 * when the host chart cannot evaluate a requested clock.
 *
 * Scenarios:
 *
 * 1. A planar host and cylindrical part share one turn of a unit circle. Keep its
 *    eight stored points and evaluate the half-step between two of them.
 * 2. A host point outside its chart during preparation retains its clock and
 *    reason in the diagnostic. The corresponding failure in a later read
 *    returns null.
 */
export function test_engine_geometry_solid_shared_curve(): void {
  verify();
}
