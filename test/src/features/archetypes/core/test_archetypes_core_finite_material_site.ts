import { test_archetypes_core_finite_material_site as verify } from "../../../../../packages/archetypes/src/core/test_archetypes_core_finite_material_site.test";

/**
 * Keep a finite stirrup contact on its moving material owner.
 *
 * Scenarios:
 *
 * 1. Equine tread ends are 50 mm apart.
 * 2. A duplicate position on another part cannot carry the tread.
 * 3. A depthless stirrup stays on its centreline.
 * 4. Site coordinates and opacity outside zero through one refuse.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the named material owner, measured extent, depthless contact and out-of-range ratio refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Queries horse and fixture equipment, compares articulated and independently posed sites, and supplies out-of-range ratios through the builder and site entry points.
 * @evidence contracts/development/testing.md#independent-expectations A 50 mm tread extends 25 mm from centre in each direction. Its part transform carries those endpoints. A coincident decoy and a depthless contact distinguish extent and identity. Ratios 1.5 and -0.5 lie outside the unit interval.
 */
export function test_archetypes_core_finite_material_site(): void {
  verify();
}
