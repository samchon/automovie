import { test_engine_geometry_bernstein_algebra as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_bernstein_algebra.test";

/**
 * `AutoMovieEngineBernsteinAlgebra64` is Bernstein coefficient algebra:
 * evaluation, differentiation, degree elevation, product, sum and scaling, each
 * equal to the algebraic polynomial it stands for.
 *
 * Scenarios:
 *
 * 1. `choose`: C(5,2) = 10, C(6,3) = 20, C(4,0) = C(4,4) = 1.
 * 2. `scalar`: [7] is 7 everywhere; [1,3] is 1 + 2t, 1.5 at 0.25; [0,1,0] is
 *    2t(1-t), 0.5 at 0.5; [0,0,0,1] is t^3, 0.125 at 0.5; [0,0,0,0,1] is t^4,
 *    0.0625 at 0.5; the ends return the end coefficients.
 * 3. `value`: from (0,0,0) to (2,4,6) the midpoint is (1,2,3); the ends are copies
 *    of the end points, not the same objects.
 * 4. `tangent` of the quadratic (0,0,0), (2,0,0), (2,2,0) is 2 x differences,
 *    (4,0,0) and (0,4,0), and with chart scale 0.5 it is (2,0,0), (0,2,0).
 *    `dScalar` of [1,3,2] is [4,-2]; of a constant it is [0].
 * 5. `elevateScalar` of [1,3] to degree 2 is [1,2,3]; a lower degree is refused;
 *    `elevate` of (0,0,0)-(2,4,6) to degree 2 adds the midpoint (1,2,3).
 * 6. `product` of [1,3] (1 + 2t) and [2,2] (2) is [2,4,6]; `productV` of [1,3] and
 *    the constant vector (1,0,0) twice is (1,0,0), (2,0,0), (3,0,0).
 * 7. `add` of (0,0,0)-(2,0,0) and 2 x [(0,0,0), (1,0,0), (0,0,0)] is (0,0,0),
 *    (3,0,0), (2,0,0); `addS` of [0,2] and [0,1,0] is [0,2,2]; `scale` of
 *    (1,2,3) by 2 is (2,4,6).
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies scalar and vector operations along with endpoint ownership, invalid elevation and explicit polynomial fixtures.
 * @evidence contracts/development/testing.md#behavioral-verification Exercises the coefficient algebra for binomial counts, values, derivatives, elevation, products, sums and scaling in memory.
 * @evidence contracts/development/testing.md#independent-expectations The standard Bernstein basis gives the constant through quartic values. Multiplying a degree-one polynomial by 2 and taking adjacent derivative differences give expected coefficients without invoking the implementation.
 */
export function test_engine_geometry_bernstein_algebra(): void {
  verify();
}
