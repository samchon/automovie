import { test_archetype_fracture_sets as verify } from "../../../../../packages/archetypes/src/core/test_archetype_fracture_sets.test";

/**
 * A breakable archetype breaks into its declared fragments at its threshold and
 * not below it, its pieces together keeping its mass and parts.
 *
 * Scenarios:
 *
 * 1. An empty and a full beer bottle break at their read energies, 40 J and 30 J
 *    (Bolliger et al. 2009), and not 1 J below: the `shards` fragment is the
 *    body, the remainder the neck holding the `neck` grip, the `mouth` and the
 *    `lip`, and no longer the `body` grip, which the shards carry away.
 * 2. The fragment's and the remainder's masses sum to the bottle's within 1e-9 kg,
 *    and every part is in exactly one of them.
 * 3. The fragment leaves with the hit's momentum over its mass, the perfectly
 *    inelastic share.
 * 4. A part-filled bottle, whose threshold is unread, and a mug, which declares no
 *    fracture, never break. 4b. A hinged door's leaf leaves its frame whole at
 *    the 80 J that breaks an unreinforced softwood frame under ASTM F476's ram
 *    (US 11280110 B1), and not at 79 J, the pieces weighing the door; the frame
 *    keeps only its `aperture`, the hinge, the latch and the handles riding
 *    them leaving with the leaf.
 * 5. A fracture set naming an unrecorded part, a part another set carries or a
 *    part twice, a set id declared twice, a set of no part, a contact not
 *    declared, and a contact two sets carry are each refused by the builder.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Calls the actual model break operations and the builder in memory. Reads emitted parts, contacts, masses and separation velocity, and checks the builder's invalid fragment cases.
 * @evidence contracts/development/testing.md#independent-expectations Uses the cited bottle and door energies at and below the thresholds, momentum divided by fragment mass, and conservation of mass and part identity. Part-filled and mug controls distinguish unavailable break behavior.
 * @evidence contracts/development/common.md#meaningful-documentation Lists the six scenarios and what each pins.
 */
export function test_archetype_fracture_sets(): void {
  verify();
}
