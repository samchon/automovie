import { test_archetype_mass_numeric as verify } from "../../../../../packages/archetypes/src/core/test_archetype_mass_numeric.test";

/**
 * Finite mass allocation and centres survive intermediate overflow/underflow;
 * malformed or truly unrepresentable physical records are refused.
 *
 * Scenarios:
 *
 * 1. Two equal unit boxes whose relative weights are MAX_VALUE still divide 8 kg
 *    equally, balance at x=1 and obey the parallel-axis theorem.
 * 2. A large finite mass with a large explicit share keeps finite textbook box
 *    moments. A real builder-to-fracture path preserves those mass records.
 * 3. Equal bodies at x=1e200 and mass 1e200 combine at that same centre, without
 *    forming the overflowing m*x intermediate.
 * 4. Moment direction normalization works at MIN_VALUE and MAX_VALUE scale; a
 *    distant point on the moment axis does not create an inf-inf distance.
 * 5. Proportional allocations and line moments preserve subnormal inputs; a tiny
 *    body's coordinate scale restores its mean contribution, and complete
 *    aggregate sums reject the true overflow rounding boundary.
 * 6. Nonpositive mass, density or dimensions, a negative or zero total share,
 *    impossible volume/tensor, zero direction and overflowing body total
 *    refuse.
 * 7. A positive-volume thin box with sides 1e-200,1e-200,1e100 has local Izz=(x
 *    squared+y squared)/12 below representability. Although mass1e100 could
 *    restore a finite final moment, this API admits local properties first and
 *    must refuse instead of fabricating zero local/final inertia.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines authored shape references, SI axes, extreme but representable observations and invalid mass data.
 * @evidence contracts/development/testing.md#behavioral-verification Calls public building, part allocation, fracture, mass combination and directional moment entries. It checks normal, extreme and invalid data, including fracture reconstruction, coincident placements, distant axes and direction magnitudes.
 * @evidence contracts/development/testing.md#independent-expectations A unit cube's central moment is `m/6`. Equal 4 kg cubes separated by 2 metres add 8 kg square metres to each perpendicular axis. A least-positive point mass at 1.5 metres has a moment that rounds to `2*Number.MIN_VALUE`. Three positive `2^969` contributions exceed the maximum finite mass's rounding midpoint.
 */
export function test_archetype_mass_numeric(): void {
  verify();
}
