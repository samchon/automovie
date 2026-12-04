import { test_engine_geometry_hermite_sphere_contact as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_hermite_sphere_contact.test";

/**
 * Pins exact continuous sphere contact over fixed-orientation Hermite cells.
 *
 * Scenarios:
 * 1. A cubic gives two entries, initial overlap and a closing touch.
 * 2. A repeated root at one third lies between adjacent seconds.
 * 3. A right-hand rate change at a shared knot gives a tangent or a hold.
 * 4. Two roots in one open seconds gap give a resolution issue.
 * 5. Invalid Hermite data and an opaque rigid counterpart are refused.
 * 6. Equal spheres on opposite ends of a 6-8-10 diagonal touch at the origin.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the entry, knot, representability and admission cases.
 * @evidence contracts/development/testing.md#behavioral-verification Binds typed sphere and path data and observes public first, terminal and sample queries.
 * @evidence contracts/development/testing.md#independent-expectations Uses factored cubic, linear and quadratic centre coordinates with a unit radius sum. Their roots and one-sided signs follow directly from the factors.
 */
export function test_engine_geometry_hermite_sphere_contact(): void {
  verify();
}
