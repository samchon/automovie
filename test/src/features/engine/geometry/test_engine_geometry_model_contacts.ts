import { test_engine_geometry_model_contacts as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_model_contacts.test";

/**
 * `measureModelContacts` reports every part pair of a model as crossing,
 * contained, touching or apart, with its least gap and the share of each part
 * inside the other.
 *
 * Fixture: part A the unit cube [0, 1]^3 as a mesh; contact distance 1e-6 m.
 * Every gap is the distance between the stated faces.
 *
 * Scenarios:
 *
 * 1. B the cube moved +1.5 m in x: apart, gap 0.5, both shares 0.
 * 2. Moved +1.0000005 m: touching, gap 5e-7.
 * 3. Moved +0.5 m: crossing, gap 0, both shares strictly between 0 and 1.
 * 4. B the cube [0.25, 0.75]^3: contained, B wholly inside A, A's share 0, gap
 *    0.25.
 * 5. B a unit box primitive centred at (2, 0.5, 0.5), its near face at x = 1.5:
 *    apart, gap 0.5.
 * 6. Three parts give the pairs a-b, a-c, b-c in part order.
 * 7. A negative contact distance throws.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names all contact classes, actual metre gaps, containment shares, primitive conversion and pair order.
 * @evidence contracts/development/testing.md#behavioral-verification Measures actual model part pairs with mesh and primitive geometries, translating one cube across separation and contact thresholds.
 * @evidence contracts/development/testing.md#independent-expectations The authored interval endpoints give gaps 0.5 and 5e−7. The [0.25,0.75] cube is enclosed by a 0.25 margin. Overlapping cubes cross with gap zero.
 */
export function test_engine_geometry_model_contacts(): void {
  verify();
}
