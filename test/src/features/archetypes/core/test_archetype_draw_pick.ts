import { test_archetype_draw_pick as verify } from "../../../../../packages/archetypes/src/core/test_archetype_draw_pick.test";

/**
 * A session's seeded pick is one of a producer's closed alternatives, given or
 * drawn whole.
 *
 * Scenarios:
 *
 * 1. A value given is returned as given for any seed.
 * 2. With no seed and no value, the pick is the first alternative.
 * 3. The same seed gives the same pick on every call, and over 300 seeds each of
 *    three alternatives is drawn at least 60 times.
 * 4. The pick is keyed by producer and axis: over 300 seeds, two axes of one
 *    producer, and one axis of two producers, do not always agree.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines the explicit, empty and seeded selector cases and the separate producer and axis streams.
 * @evidence contracts/development/testing.md#behavioral-verification Picks from a three-model fixture through a fresh session. It checks the explicit choice, the no-seed default, repeatability, reachability and disagreements across producer and axis.
 * @evidence contracts/development/testing.md#independent-expectations The fixture's literal order gives the unseeded answer. Three equiprobable choices over 300 draws give an expected count of 100 per choice and a standard deviation just over 8. The test requires 60 per choice and at least one disagreement for each independent stream comparison.
 */
export function test_archetype_draw_pick(): void {
  verify();
}
