import { test_archetype_fracture_mass_sum as verify } from "../../../../../packages/archetypes/src/core/test_archetype_fracture_mass_sum.test";

/**
 * Complete fracture masses reject a true overflow that individual additions
 * round away, before velocity or mass-property reconstruction uses that total.
 *
 * Scenarios:
 * 1. Four authored coincident unit boxes carry deliberately malformed external
 *    part masses [MAX_VALUE,2^969,2^969,2^969]. Their exact positive total exceeds
 *    MAX_VALUE's overflow midpoint: its ULP is 2^971, while the three small
 *    terms add 3/4 ULP. A finite-looking MAX_VALUE is therefore unsupported.
 * 2. One four-box fragment exercises the per-piece reduction; four one-box
 *    fragments exercise the departing-total reduction. Both report fractureMass.
 * 3. Each grouping with four genuine 1 kg parts still breaks at the authored
 *    1 J threshold, carries total mass 4 kg and has zero velocity at zero momentum.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Derives the positive binary64 overflow midpoint and describes the one-fragment, four-fragment and exact-threshold controls.
 * @evidence contracts/development/testing.md#behavioral-verification Calls `broken` with actual colliders and deliberately malformed mass records. It checks overflow for both within-piece and across-fragment aggregation and verifies the total mass and final velocities of the valid controls.
 * @evidence contracts/development/testing.md#independent-expectations `Number.MAX_VALUE` has adjacent spacing `2^971`. Three positive `2^969` terms exceed its half-ULP overflow midpoint although each isolated addition rounds to the original value. Four unit masses sum to 4 and zero momentum gives zero velocity.
 */
export function test_archetype_fracture_mass_sum(): void {
  verify();
}
