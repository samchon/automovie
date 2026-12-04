import { test_engine_geometry_evaluate_subdivision_level as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_evaluate_subdivision_level.test";

/**
 * Direct subdivision evaluation publishes only packed quad surfaces at the
 * given generating level.
 *
 * A level-zero quad is evaluated at its existing level and keeps its generating
 * buffers. A level-zero triangle or pentagon needs one refinement first. Both
 * polygonal cages remain supported by the public subdivision call.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names level-zero quad compatibility, polygon refusal and continued support after refinement.
 * @evidence contracts/development/testing.md#behavioral-verification Admits three polygon cages, passes their levels directly to the public evaluator, and reads the results from explicit and automatic refinement.
 * @evidence contracts/development/testing.md#independent-expectations Direct quad evaluation keeps four face corners and their original buffer. One refinement makes one quad per input corner, giving 12 and 20 packed indices for a triangle and a pentagon.
 */
export function test_engine_geometry_evaluate_subdivision_level(): void {
  verify();
}
