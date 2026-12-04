import { test_engine_math_vector3_components as verify } from "../../../../../packages/engine/src/math/test_engine_math_vector3_components.test";

/**
 * The vector, quaternion and matrix component readers that other engine code
 * shares.
 *
 * Scenarios:
 *
 * 1. A vector's copy, tuple and components hold (1, 2, 3), and the copy is
 *    another record.
 * 2. `equals` compares exactly: 3 and 3 + 2^-51 differ.
 * 3. The mean of (0, 0, 0), (3, 0, 0) and (0, 6, 9) is (1, 2, 3).
 * 4. (3, 7, 4) lies (3, 0, 4) in plan, and 5 from the origin in plan.
 * 5. A box from 0 to (1, 2, 3) has eight corners, Z fastest.
 * 6. A quaternion's parts are stored as given; a copy is another record; the
 *    identity and a 60 degree turn have the dot product cos 30.
 * 7. A matrix that doubles X, turns nothing and moves by (5, 5, 5) maps the
 *    direction (1, 1, 1) to (2, 1, 1).
 */
export function test_engine_math_vector3_components(): void {
  verify();
}
