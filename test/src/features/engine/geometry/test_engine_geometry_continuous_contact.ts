import { test_engine_geometry_continuous_contact as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_continuous_contact.test";

/**
 * Locates sphere contact from its world path and certifies occurrence.
 *
 * Scenarios:
 * 1. An affine crossing finds 0.6 s within 1 ns and roundoff-scale witnesses.
 * 2. A brief passage falls between 30 Hz observations. Its tangent counterpart
 *    encloses a root that cannot be represented in binary64 seconds.
 * 3. Initial overlap, initial touch while departing and reserved terminal
 *    touch have separate classifications.
 * 4. A rigid path proves clearance when travel suffices. A loose continuous
 *    bound exhausts its declared 64 samples and retains the possible window.
 * 5. Bounded rigid subdivision encloses a brief passage between observations,
 *    proves clearance before it and retains the uncovered tail of a query.
 * 6. A closing touch is still terminal. A later inside sample leaves the result
 *    unresolved when a loose bound cannot rule out an earlier contact.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Gives the clock, tolerance, geometry and uncertainty cases.
 * @evidence contracts/development/testing.md#behavioral-verification Observes only public prepared, sampled, first and terminal results.
 * @evidence contracts/development/testing.md#independent-expectations The sphere cast reduces to radius-sum separation. The affine and rigid passages each have an independent quadratic for entry. The loose default bound advances exactly 2^-10 seconds per evaluation.
 */
export function test_engine_geometry_continuous_contact(): void {
  verify();
}
