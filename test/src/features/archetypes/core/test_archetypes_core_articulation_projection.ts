import { test_archetypes_core_articulation_projection as verify } from "../../../../../packages/archetypes/src/core/test_archetypes_core_articulation_projection.test";

/**
 * Resolves coupled travel, carries a level pedal and isolates motion reads.
 *
 * Scenarios:
 *
 * 1. A reversible follower drives a quarter-turn crank. The carried pedal
 *    moves around it, lowers by its own travel and retains its orientation.
 * 2. A later empty state restores the normal pedal and two equivalent inputs
 *    for one degree of freedom refuse.
 * 3. A caller can modify a direct stationary motion, a slider's rotation and
 *    a prepared motion without changing a later read.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the coupled drive, pedal frame, repeated-query, refusal and result-ownership cases.
 * @evidence contracts/development/testing.md#behavioral-verification Uses the public prepare and motion APIs with real in-memory contacts. Reads their motion and frame results before and after editing a returned record.
 * @evidence contracts/development/testing.md#independent-expectations The crank's quarter turn takes the pedal's positive X offset to negative Z. The vertical slide subtracts 0.25 metres. A fresh identity and the same admitted pose establish the caller-mutation controls.
 */
export function test_archetypes_core_articulation_projection(): void {
  verify();
}
