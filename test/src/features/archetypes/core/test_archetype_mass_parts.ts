import { test_archetype_mass_parts as verify } from "../../../../../packages/archetypes/src/core/test_archetype_mass_parts.test";

/**
 * `AutoMovieArchetypeMass.parts` shares a total mass over the parts by the
 * weights `AutoMovieArchetypeMass.of` uses, so a broken piece weighs what its
 * parts weighed in the whole.
 *
 * Scenarios:
 *
 * 1. Two boxes of 1 and 2 cubic metres under 3 kg weigh 1 kg and 2 kg.
 * 2. With the larger box's density halved they weigh 1.5 kg each.
 * 3. Shares of 3 and 1 replace the volumes: 2.25 kg and 0.75 kg.
 * 4. A plane, which has no volume, weighs 0 kg and leaves the boxes' masses as
 *    they were; a model of planes only weighs 0 kg throughout.
 * 5. The centre the parts' masses place, each at its box's centre, is `of`'s
 *    centre of mass, under each of the weightings above.
 * 6. No-solid part inventory is distinct from positive-mass body construction: of
 *    still refuses planes alone, and parts still refuses solid-bearing all-zero
 *    shares or an invalid total mass.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Distinguishes the part inventory's zero-mass entries from the positive-mass body requirement and states the six allocation and centre cases.
 * @evidence contracts/development/testing.md#behavioral-verification Uses `parts` and `of` on boxes, planes and authored share values. It checks complete part inventories, finite part masses, the resulting centre and refusals for invalid totals, zero solid shares and bodies without solids.
 * @evidence contracts/development/testing.md#independent-expectations Two boxes of 1 and 2 cubic metres split 3 kg as 1 and 2 kg. Halving the second density makes equal masses. Authored shares 3 to 1 give 2.25 and 0.75 kg. Those allocations and the authored box centres give independent weighted centres.
 */
export function test_archetype_mass_parts(): void {
  verify();
}
