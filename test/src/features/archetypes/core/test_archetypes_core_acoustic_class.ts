import { test_archetypes_core_acoustic_class as verify } from "../../../../../packages/archetypes/src/core/test_archetypes_core_acoustic_class.test";

/**
 * Stock archetypes declare the class they sound as, so a production that stages
 * them gets material foley without declaring anything.
 *
 * Scenarios:
 *
 * 1. Every member of the capture catalogue, which holds every kind of its
 *    producers, declares an acoustic class.
 * 2. A composite producer declares the class of what a contact strikes: a dining
 *    chair is `wood` and a sofa `soft`.
 * 3. A homogeneous material gives the class itself: a plastic wheelie bin sounds
 *    as `plastic` and a steel dumpster as `metal`.
 * 4. An assembly sounds as its heaviest member.
 */
export function test_archetypes_core_acoustic_class(): void {
  verify();
}
