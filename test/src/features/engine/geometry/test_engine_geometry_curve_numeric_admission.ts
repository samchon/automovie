import { test_engine_geometry_curve_numeric_admission as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_curve_numeric_admission.test";

/**
 * Curve owners distinguish finite represented outputs, recoverable arithmetic
 * range and unrepresentable derivatives or cache quotients.
 *
 * A line keeps both endpoint values and its derivative. Scaled polynomial and
 * rational controls recover representable midpoint values. Interior seams
 * select the following span, and the final endpoint retains the last. Oval
 * positions and tangents use turns. Out-of-range parameters, unsupported
 * arithmetic and independently malformed cache fields are refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names endpoints and seams, scaled polynomial and rational arithmetic, oval units and explicit refusal classes.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public piece and phase evaluators and whole-curve admission, with authored polynomial, rational and analytic inputs and malformed or unrepresentable variations.
 * @evidence contracts/development/testing.md#independent-expectations At t = 1/2 the relative quadratic controls 1,-1,1 give exact zero point and derivative. The rational field 2t/(1+t) gives 2/3 and 8/9 regardless of common homogeneous scale. The second straight span's phase width is 3/4, and an oval's quarter turn has tangent (-2*pi,0,0).
 */
export function test_engine_geometry_curve_numeric_admission(): void {
  verify();
}
