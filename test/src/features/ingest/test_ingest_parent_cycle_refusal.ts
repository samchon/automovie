import { test_ingest_parent_cycle_refusal as verify } from "../../../../packages/ingest/src/model/test_ingest_parent_cycle_refusal.test";

/**
 * A walk to a bone's nearest mapped ancestor ends at a parent cycle: a glTF
 * node hierarchy is a set of disjoint strict trees (glTF 2.0, section 3.5), so
 * a walk that meets an ancestor twice has left that contract, and both mappers
 * refuse it where they used to circle it without end.
 *
 * Scenarios:
 *
 * 1. A glTF-transform document whose unmapped helpers parent each other, `Hips`
 *    under `HelperA` under `HelperB` under `HelperA`, both helpers outside the
 *    skin: `AutoMovieIngestDocument.humanoidSkeleton` throws naming the cycle.
 *    Before the walk refused a revisit, it circled the two helpers forever.
 * 2. The same document without the loop, `HelperB` a root, still maps `Hips` to
 *    the parentless hips with its own rest.
 * 3. The motion fixture's inspection with its unmapped helper `node_1` edited to
 *    be its own parent: native adoption throws naming the cycle, where the walk
 *    from the mapped chest circled `node_1` forever.
 * 4. The unedited inspection still adopts, the chest's parent the hips.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public naming mapper and motion adoption on in-memory hierarchies and observes their refusals and results; a walk that loops on the cycle never returns, and one that refuses an acyclic hierarchy fails scenarios 2 and 4.
 * @evidence contracts/development/testing.md#independent-expectations The refusal follows from glTF's strict-tree hierarchy rule, and the acyclic results from the fixtures' own authored parents, not from a run of the mappers.
 * @evidence contracts/development/common.md#meaningful-documentation States the rule, its source and the four scenarios.
 */
export function test_ingest_parent_cycle_refusal(): void {
  verify();
}
