import { test_engine_geometry_mesh_deformer_influence as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_mesh_deformer_influence.test";

/**
 * A deformer's per-vertex influence (weight and its gradient per metre) scales
 * the displacement and enters the differential by the product rule.
 *
 * Fixture: the unit right triangle with +z normals; unit z displacement within
 * radius 2. The mask f(x) = 0.25 + 0.5 x samples weights 0.25, 0.75, 0.25 with
 * gradient (0.5, 0, 0); the masked height f(x) (1 - x^2 / 4)^3.
 *
 * Scenarios:
 *
 * 1. At x = 0 the height is 0.25 and the slope 0.5 (normal (-0.5, 0, 1)
 *    normalized); at x = 1 the height is 0.75 x 27/64 and the slope -0.75 x
 *    27/32 + 0.5 x 27/64; the samples are unchanged.
 * 2. A zero mask is the identity and a constant unit mask the unmasked result.
 * 3. A local x stretch -2 is refused unmasked ("local surface orientation"); a
 *    constant 0.25 mask admits it, moving x = 1 to 1 - 0.5 x 27/64.
 * 4. No samples, weight -0.01 and weight 1.01 are refused ("Mesh influence").
 * 5. A translation by 2 over radius 1000 at the origin: unmasked and under weight
 *    0.5 with gradient -0.25 it is admitted; with gradient -1 the map reverses
 *    and is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the differentiated mask, zero and unit controls, rescued and reversed orientation, and invalid samples.
 * @evidence contracts/development/testing.md#behavioral-verification Submits explicit per-vertex weights and gradients to the compiled field and checks positions, normals, refusals and preserved input.
 * @evidence contracts/development/testing.md#independent-expectations The product rule differentiates f(x)(1−x²/4)³. A constant zero or unit mask fixes its extreme behavior. Large negative mask gradient reverses the local map.
 */
export function test_engine_geometry_mesh_deformer_influence(): void {
  verify();
}
