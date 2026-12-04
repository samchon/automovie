import { test_engine_geometry_native_coordinate as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_native_coordinate.test";

/**
 * `AutoMovieEngineNativeCoordinate.locate(values, component, half, target)`
 * finds the point of a section whose coordinate `component` is `target`, on the
 * half of the other coordinate's sign `half`.
 *
 * Fixture: the exact ellipse x^2 / a^2 + z^2 / b^2 = 1, a = 3 scale and b = 2
 * scale (shoulders sqrt 2 - 1), for scales 0.001, 1 and 1000. Its roots are x =
 * half a sqrt(1 - z^2 / b^2) and z = half b sqrt(1 - x^2 / a^2). Limit: 1e-10
 * max(1, scale), binary64 root and native inversion.
 *
 * Scenarios:
 *
 * 1. For both coordinates and halves and targets of shares -1, -0.93, -0.5, 0,
 *    0.31, 0.87 and 1 of the extent: the point is the root, the residual is its
 *    coordinate minus the target, the phase is the point's polar angle, the
 *    iterations lie in [0, 64], and none at the supports (shares -1 and 1).
 * 2. Targets 1e-6 of the extent past either support are refused with an Error, as
 *    is a collapsed section of zero extents.
 * 3. A throwing extent getter's own exception passes through unchanged.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names both ellipse components and halves, endpoints and iterations, numerical refusals and callback failure.
 * @evidence contracts/development/testing.md#behavioral-verification Locates coordinates on scaled explicit ellipses before comparing actual point, phase, residual and iteration budget.
 * @evidence contracts/development/testing.md#independent-expectations Solving the ellipse equation for the other coordinate and selecting its stated sign determines each root. Extreme supports are direct, and targets past them have no candidate.
 */
export function test_engine_geometry_native_coordinate(): void {
  verify();
}
