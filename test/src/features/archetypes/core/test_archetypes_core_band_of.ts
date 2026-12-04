import { test_archetypes_core_band_of as verify } from "../../../../../packages/archetypes/src/core/test_archetypes_core_band_of.test";

/**
 * `AutoMovieArchetypeBand.of` records a dimension's ends with their unit and
 * source, `provisional` only when it is true; `metres` is the same in metres.
 *
 * Scenarios:
 *
 * 1. Of("kg", 1, 2, "s") has no provisional field; with true it has one.
 * 2. Metres(0.5, 0.5, "s") is a fixed metre band.
 * 3. Ends out of order, 2 to 1, refuse.
 * 4. An unbounded band keeps its infinite end.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines the authored units, length endpoints, optional provisional mark and unbounded ends.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public band factories on ordinary, provisional, fixed and malformed endpoint pairs. Checks the complete records, the range-order refusal and an unbounded end.
 * @evidence contracts/development/testing.md#independent-expectations Literal endpoints and unit labels determine each complete band. An equal bound is a fixed dimension. IEEE infinity is an unbounded end.
 */
export function test_archetypes_core_band_of(): void {
  verify();
}
