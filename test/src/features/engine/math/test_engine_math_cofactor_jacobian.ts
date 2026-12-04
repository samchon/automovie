import { test_engine_math_cofactor_jacobian as verify } from "../../../../../packages/engine/src/math/test_engine_math_cofactor_jacobian.test";

/**
 * `cofactorJacobian` returns det(J) and the cofactor matrix det(J) *
 * inverse(J)^T of a positive-determinant Jacobian.
 *
 * Scenarios:
 *
 * 1. The identity has determinant 1 and cofactor identity.
 * 2. Diag(2, 3, 4) has determinant 24 and cofactor diag(12, 8, 6).
 * 3. A reflection (determinant -1) and a matrix of eight entries are refused.
 * 4. A quarter turn about z [0,-1,0, 1,0,0, 0,0,1] and the shear [1,2,0, 0,1,0,
 *    0,0,1] have determinant 1 and cofactors [0,-1,0, 1,0,0, 0,0,1] and [1,0,0,
 *    -2,1,0, 0,0,1]; the sheared tangent (2,1,0) is orthogonal to the
 *    transported x normal (1,-2,0). Singular, determinant-underflow (1e-200)
 *    and determinant-overflow (1e308) matrices and a nine-entry-less input are
 *    refused, and the returned matrix is separate storage from the input.
 *    Cofactor overflow with a finite determinant stays raw: [1e308,0,0,
 *    0,1e-308,0, 0,0,1e308] has matrix[4] = Infinity.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers cofactor and determinant values, reflected or unrepresentable cases, raw cofactor overflow and result ownership.
 * @evidence contracts/development/testing.md#behavioral-verification Calls cofactorJacobian on explicit row-major arrays. The test mutates one output to check storage ownership and exercises malformed arrays and determinant refusals.
 * @evidence contracts/development/testing.md#independent-expectations Diagonal cofactors are pairwise scale products. The quarter turn and shear give explicit cofactors and a zero tangent dot product. Positive representable determinants distinguish rejected orientation or arithmetic from the admitted raw overflow of one cofactor.
 */
export function test_engine_math_cofactor_jacobian(): void {
  verify();
}
