import { test_engine_math_transformed_box_bounds as verify } from "../../../../../packages/engine/src/math/test_engine_math_transformed_box_bounds.test";

/**
 * `prepareTransformedBoxBounds` bounds a local box carried through a column-major
 * affine matrix.
 *
 * Scenarios:
 *
 * Box (0,0,0)-(1,2,3):
 *
 * 1. A translation by (10, 0, 0) gives (10,0,0)-(11,2,3).
 * 2. A quarter turn about z maps (x, y, z) to (-y, x, z): the bound is
 *    (-2,0,0)-(0,1,3).
 * 3. A scale of -1 on x still gives an ordered box (-1,0,0)-(0,2,3).
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers ordering of transformed bounds under translation, a quarter turn and a mirror.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares the local box once and reads its bounds under three explicit column-major matrices.
 * @evidence contracts/development/testing.md#independent-expectations Adding ten moves only the x interval. The quarter turn maps (x, y) to (-y, x). Mirroring x reverses its transformed corner order, giving the ordered interval [-1, 0].
 */
export function test_engine_math_transformed_box_bounds(): void {
  verify();
}
