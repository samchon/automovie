import { test_archetypes_core_fixed_dimension_admission as verify } from "../../../../../packages/archetypes/src/core/test_archetypes_core_fixed_dimension_admission.test";

/**
 * A seat admits an authored height inside its band through its shared draw
 * session.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the valid height and the refusal of out-of-band values, alongside saved seed replay.
 * @evidence contracts/development/testing.md#behavioral-verification Builds a real dining seat and checks its exact fixed height. Exercises the same producer with out-of-band values and confirms the structured refusal, original value and cited dimension range.
 * @evidence contracts/development/testing.md#independent-expectations The dining range runs from 0.43 to 0.457 metres. Height 0.44 belongs to that interval, while 0.5 and an unbounded infinity lie above it. Both seed forms have the same historically supported text representation.
 */
export function test_archetypes_core_fixed_dimension_admission(): void {
  verify();
}
