import { test_archetype_period_scenery as verify } from "../../../../../packages/archetypes/src/architecture/test_archetype_period_scenery.test";

/**
 * Fixed period scenery exposes unobstructed contact geometry at its visible surfaces.
 *
 * Scenarios:
 * 1. A loading tower's rear boarding area, upper floor and gangway describe the
 * corresponding slab faces, the gangway meets the upper floor, and the door
 * fits the gap between the jambs and lintel.
 * 2. The civic bell frame rests on its plinth, clears the front step, and the
 * canopy contains the highest point over a flared hanging bell.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the stepped stage front, separate support surfaces, tower opening and hanging bell geometry.
 * @evidence contracts/development/testing.md#behavioral-verification Measures both generated props' colliders and contact frames. Checks doorway fit against jambs and lintel and measures the stepped surfaces and hanging silhouette independently.
 * @evidence contracts/development/testing.md#independent-expectations Uses the authored fixed prop dimensions and measured adjacent solid boundaries. Each opening and support contact must agree with its own physical faces.
 */
export function test_archetype_period_scenery(): void {
  verify();
}
