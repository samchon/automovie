import { test_engine_geometry_surface_registry as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_surface_registry.test";

/**
 * `registerSurfaceVertices` binds each sweep dependent once, at finalization,
 * to the final geometric cell of its key, and writes the same point the emitted
 * vertex writes.
 *
 * Fixture: a straight unit tube of one superellipse station (half widths 1 and
 * 2); samples at (u, v) = (0.25, 0.071) whose cells report reaches (right, up,
 * left, down), Infinity meaning unreached.
 *
 * Scenarios:
 *
 * 1. Reaches (Inf, 0.25, 0.25, Inf) and (0.125, Inf, Inf, 0.0625) admitted in
 *    either order: the binding waits for finalization, runs once, sees the per
 *    side minimum (0.125, 0.25, 0.25, 0.0625), and writes exactly the emitted
 *    vertex once the rig is sealed; a later binding, reservation or second
 *    finalization is refused.
 * 2. One reach 0.25 mirrors to its missing partner, (0.25, 0.25, 0, 0); none
 *    reached is all zero; a key never admitted binds null and adds no vertex.
 * 3. A failing binding escapes finalization, runs once and is not retried.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names finalization, per-side minima, missing or one-sided supports and callback failure lifetime.
 * @evidence contracts/development/testing.md#behavioral-verification Admits the same sample reaches in different orders, binds writers and observes final vertices, missing callbacks and failed finalization.
 * @evidence contracts/development/testing.md#independent-expectations Taking the minimum finite reach on each side gives the four written supports independent of admission order. An unadmitted key has no vertex and a missing opposite side follows the explicit mirror rule.
 */
export function test_engine_geometry_surface_registry(): void {
  verify();
}
