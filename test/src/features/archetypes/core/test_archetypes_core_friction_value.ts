import { test_archetypes_core_friction_value as verify } from "../../../../../packages/archetypes/src/core/test_archetypes_core_friction_value.test";

/**
 * `AutoMovieArchetypeFriction.value` gives a coefficient's single value: a bare
 * number as it is, a measured range as its middle.
 *
 * Scenarios:
 *
 * 1. A bare 0.4 is 0.4.
 * 2. The range 0.2 to 0.4 is 0.3.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies the literal and measured-interval friction selectors.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public value reader with a scalar and a range and checks each numerical result.
 * @evidence contracts/development/testing.md#independent-expectations The authored scalar is 0.4, and the arithmetic midpoint of 0.2 and 0.4 is 0.3.
 */
export function test_archetypes_core_friction_value(): void {
  verify();
}
