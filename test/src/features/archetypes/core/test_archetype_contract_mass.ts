import { test_archetype_contract_mass as verify } from "../../../../../packages/archetypes/src/core/test_archetype_contract_mass.test";

/**
 * An archetype's mass properties follow from its parts, and a bat's come out where measured bats' do.
 *
 * Scenarios:
 * 1. One box of 0.2 by 0.4 by 0.6 m and 12 kg has its centre of mass at its centre and the textbook moments m (b squared + c squared) / 12 about each axis: 0.52, 0.40 and 0.20 kg m squared.
 * 2. Two equal balls a metre apart on X have their centre of mass midway and, about Y, twice the ball's own 2/5 m r squared plus twice m times a quarter: the parallel-axis theorem.
 * 3. A rod of length 1 m and 3 kg along Y has m l squared / 3 = 1 kg m squared about a perpendicular line through its end, read through `moment`, to within the 3 r squared term of a thin rod.
 * 4. A denser part pulls the centre of mass toward itself: two equal boxes side by side, one three times as dense, balance three quarters of the way to the dense one's centre.
 * 5. Each of the four maple bats of Nathan, Smith and Russell 2026, built as that bat, has a moment of inertia about a line across it 6 in (0.1524 m) from the knob within a tenth of its own measured moment.
 * 6. The S154 bat balances, to a nanometre, at the volume-weighted mean height of the bars it is built of, on its axis: one wood throughout, so its balance follows from its shape alone.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Lists the box, separated sphere, rod, uneven density and bat cases, including their units and axes.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public builder's mass properties and measures bat moments and balance through the resulting archetypes. The assertions distinguish primitive inertia, translation of inertia, mass weighting and geometry-dependent bat balance.
 * @evidence contracts/development/testing.md#independent-expectations Uses closed-form moments for the box, spheres and rod, as well as the volume-weighted centroid of coaxial cylinders. The bat comparison uses each measured result of Nathan, Smith and Russell 2026 with a 10 percent allowance for the stepped model profile.
 */
export function test_archetype_contract_mass(): void {
  verify();
}
